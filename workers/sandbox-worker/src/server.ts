/**
 * HTTP-сервис sandbox-worker (L3, W23-002): тонкая обёртка node:http над
 * runMlogSandbox. GET /health открыт; POST /run {source, command?} — прогон
 * .mlog-программы в изолированном каталоге на релизном бинаре Metalogos.
 * Семантика ответов (конвенция design-worker W15-002/W21-001):
 * - 200 {engine, verdict, ...} — ЛЮБОЙ вердикт песочницы, включая блокировки
 *   (sandbox_violation/sensitive_path/security_invariant/program_error/
 *   check_failed): песочница СРАБОТАЛА — это результат, не ошибка сервиса;
 * - 400 SANDBOX_INPUT_INVALID — невалидный вход или нет MLOG_BIN (fail-closed,
 *   NEEDS_INFO-семантика: без бинаря прогон невозможен, имитации нет);
 * - 500 SANDBOX_RUN_FAILED — провал spawn/timeout (fail-loud);
 * - не-JSON → 400 INVALID_JSON, тело > 1 MiB → 413, неизвестный путь → 404,
 *   неверный метод → 405.
 */
import { createServer, type IncomingMessage, type ServerResponse } from 'node:http';
import type { AddressInfo } from 'node:net';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { runMlogSandbox, SandboxInputError, SandboxRunError, SANDBOX_ENGINE_ID } from './runner.ts';

export interface SandboxServerOpts {
  /** Путь к релизному бинарю; по умолчанию — MLOG_BIN из окружения. */
  binPath?: string;
  /** Корень каталогов прогона; по умолчанию — mkdtemp (вне git). */
  rootDir?: string;
  port?: number;
  /** Конвенция preview.ts: 0.0.0.0; для тестов — 127.0.0.1. */
  host?: string;
}

export interface SandboxServerHandle {
  port: number;
  close(): Promise<void>;
}

const MAX_BODY = 1_048_576; // 1 MiB

function send(res: ServerResponse, code: number, body: unknown): void {
  res.writeHead(code, { 'content-type': 'application/json; charset=utf-8' });
  res.end(JSON.stringify(body));
}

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

export async function startSandboxServer(opts: SandboxServerOpts = {}): Promise<SandboxServerHandle> {
  const binPath = opts.binPath ?? process.env.MLOG_BIN ?? '';
  const rootDir = opts.rootDir ?? mkdtempSync(join(tmpdir(), 'stapel-sandbox-root-'));

  const server = createServer(async (req, res) => {
    try {
      const url = new URL(req.url ?? '/', 'http://localhost');
      const path = url.pathname;
      if (path === '/health') {
        if (req.method !== 'GET') return send(res, 405, { error: 'METHOD_NOT_ALLOWED' });
        return send(res, 200, { status: 'ok', worker: 'sandbox', engine: SANDBOX_ENGINE_ID });
      }
      if (path === '/run') {
        if (req.method !== 'POST') return send(res, 405, { error: 'METHOD_NOT_ALLOWED' });
        const { body, tooLarge } = await readBody(req);
        if (tooLarge) return send(res, 413, { error: 'BODY_TOO_LARGE' });
        let input: unknown;
        try {
          input = JSON.parse(body);
        } catch {
          return send(res, 400, { error: 'INVALID_JSON' });
        }
        if (typeof input !== 'object' || input === null || Array.isArray(input)) {
          return send(res, 400, { error: 'SANDBOX_INPUT_INVALID', reasons: ['тело: объект { source, command? }'] });
        }
        const obj = input as Record<string, unknown>;
        const command = obj.command === 'check' ? 'check' : 'run';
        try {
          const result = runMlogSandbox({
            binPath,
            source: typeof obj.source === 'string' ? obj.source : '',
            rootDir,
            command,
          });
          return send(res, 200, result);
        } catch (e) {
          if (e instanceof SandboxInputError) return send(res, 400, { error: e.code, reasons: e.reasons });
          if (e instanceof SandboxRunError) return send(res, 500, { error: e.code, message: e.message });
          throw e;
        }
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
