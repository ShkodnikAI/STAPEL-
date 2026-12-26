/**
 * HTTP-сервис design-worker (L3, W15-002; W18-005: POST /adapt — адаптеры
 * движков): тонкая обёртка node:http над normalizeDesign/adaptDesign.
 * Runtime-зависимостей нет; изоляция воркера сохраняется (чужие уровни не
 * импортируются). Коды детерминированы: OK → 200, REJECTED → 422,
 * NEEDS_INFO → 400 (и у /normalize, и у /adapt; неизвестный движок →
 * NEEDS_INFO 400); невалидный JSON → 400, тело > 1 MiB → 413,
 * неизвестный путь → 404, неверный метод → 405.
 */
import { createServer, type IncomingMessage, type ServerResponse } from 'node:http';
import type { AddressInfo } from 'node:net';
import { normalizeDesign } from './design.ts';
import { adaptDesign, createAdapterRegistry, REFERENCE_ADAPTER, type AdapterRegistry } from './adapters.ts';
import { MLOG_INTERNAL_ADAPTER } from './mlog-engine.ts';

export interface DesignServerOpts {
  port?: number;
  /** Конвенция preview.ts: 0.0.0.0; для тестов — 127.0.0.1. */
  host?: string;
  /** Реестр адаптеров для POST /adapt; по умолчанию — референсный + mlog-internal (W21-001). */
  adapters?: AdapterRegistry;
}

export interface DesignServerHandle {
  port: number;
  close(): Promise<void>;
}

const MAX_BODY = 1_048_576; // 1 MiB

function send(res: ServerResponse, code: number, body: unknown): void {
  res.writeHead(code, { 'content-type': 'application/json; charset=utf-8' });
  res.end(JSON.stringify(body));
}

/** Тело читается до конца (drain), но свыше лимита не накапливается → 413. */
function readBody(req: IncomingMessage): Promise<{ body: string; tooLarge: boolean }> {
  return new Promise((resolve, reject) => {
    let size = 0;
    let tooLarge = false;
    const chunks: Buffer[] = [];
    req.on('data', (d: Buffer) => {
      size += d.length;
      if (size > MAX_BODY) {
        tooLarge = true;
        chunks.length = 0;
      } else if (!tooLarge) {
        chunks.push(d);
      }
    });
    req.on('end', () => resolve({ body: Buffer.concat(chunks).toString('utf8'), tooLarge }));
    req.on('error', reject);
  });
}

export async function startDesignServer(opts: DesignServerOpts = {}): Promise<DesignServerHandle> {
  const adapters = opts.adapters ?? createAdapterRegistry([REFERENCE_ADAPTER, MLOG_INTERNAL_ADAPTER]);
  const server = createServer(async (req, res) => {
    try {
      const path = (req.url ?? '/').split('?')[0];
      if (path === '/health') {
        if (req.method !== 'GET') return send(res, 405, { error: 'METHOD_NOT_ALLOWED' });
        return send(res, 200, { status: 'ok', worker: 'design' });
      }
      if (path === '/normalize') {
        if (req.method !== 'POST') return send(res, 405, { error: 'METHOD_NOT_ALLOWED' });
        const { body, tooLarge } = await readBody(req);
        if (tooLarge) return send(res, 413, { error: 'BODY_TOO_LARGE' });
        let input: unknown;
        try {
          input = JSON.parse(body);
        } catch {
          return send(res, 400, { error: 'INVALID_JSON' });
        }
        const result = normalizeDesign(input);
        const code = result.status === 'OK' ? 200 : result.status === 'REJECTED' ? 422 : 400;
        return send(res, code, result);
      }
      if (path === '/adapt') {
        if (req.method !== 'POST') return send(res, 405, { error: 'METHOD_NOT_ALLOWED' });
        const { body, tooLarge } = await readBody(req);
        if (tooLarge) return send(res, 413, { error: 'BODY_TOO_LARGE' });
        let input: unknown;
        try {
          input = JSON.parse(body);
        } catch {
          return send(res, 400, { error: 'INVALID_JSON' });
        }
        // Тело {engine, payload}; не-объект → engine undefined → NEEDS_INFO 400 (детерминированно).
        const obj = typeof input === 'object' && input !== null && !Array.isArray(input)
          ? (input as Record<string, unknown>)
          : {};
        const result = adaptDesign(adapters, obj.engine, obj.payload);
        const code = result.status === 'OK' ? 200 : result.status === 'REJECTED' ? 422 : 400;
        return send(res, code, result);
      }
      return send(res, 404, { error: 'NOT_FOUND' });
    } catch {
      return send(res, 500, { error: 'INTERNAL' });
    }
  });
  await new Promise<void>((r) => server.listen(opts.port ?? 0, opts.host ?? '0.0.0.0', r));
  const actual = (server.address() as AddressInfo).port;
  return {
    port: actual,
    close: () => new Promise<void>((r) => server.close(() => r())),
  };
}
