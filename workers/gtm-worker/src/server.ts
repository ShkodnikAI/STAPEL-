/**
 * HTTP-сервис gtm-worker (L3, W15-003): тонкая обёртка node:http над
 * buildGtm/checkHonesty. Колбэк exists инъектируется — изоляция воркера от
 * прямой ФС сохраняется (ФС-проводка только в main.ts). Запись файлов сервис
 * НЕ делает: возвращает контент вызывающему. Коды детерминированы: OK → 200,
 * REJECTED → 422, NEEDS_INFO → 400; невалидный JSON → 400, тело > 1 MiB → 413,
 * неизвестный путь → 404, неверный метод → 405.
 */
import { createServer, type IncomingMessage, type ServerResponse } from 'node:http';
import type { AddressInfo } from 'node:net';
import { buildGtm, checkHonesty, type GtmClaim } from './gtm.ts';

export interface GtmServerOpts {
  /** Существование evidence проверяет вызывающая сторона (контракт gtm.ts). */
  exists: (path: string) => boolean;
  port?: number;
  /** Конвенция preview.ts: 0.0.0.0; для тестов — 127.0.0.1. */
  host?: string;
}

export interface GtmServerHandle {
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

/** Форма входа /check: { markdown: string, claims: GtmClaim[] } fail-closed. */
function checkInputQuestions(input: unknown): string[] {
  if (typeof input !== 'object' || input === null || Array.isArray(input)) {
    return ['Вход не объект: нужен { markdown, claims }'];
  }
  const obj = input as Record<string, unknown>;
  const questions: string[] = [];
  if (typeof obj.markdown !== 'string') questions.push('markdown: ожидается строка');
  if (!Array.isArray(obj.claims)) questions.push('claims: ожидается массив GtmClaim');
  else {
    obj.claims.forEach((c, i) => {
      if (typeof c !== 'object' || c === null) {
        questions.push(`claim ${i}: запись не объект`);
        return;
      }
      const claim = c as Record<string, unknown>;
      for (const field of ['claim', 'evidence', 'verified_by']) {
        if (typeof claim[field] !== 'string' || (claim[field] as string).trim() === '') {
          questions.push(`claim ${i}: поле ${field} пусто или не строка`);
        }
      }
    });
  }
  return questions;
}

export async function startGtmServer(opts: GtmServerOpts): Promise<GtmServerHandle> {
  const server = createServer(async (req, res) => {
    try {
      const path = (req.url ?? '/').split('?')[0];
      if (path === '/health') {
        if (req.method !== 'GET') return send(res, 405, { error: 'METHOD_NOT_ALLOWED' });
        return send(res, 200, { status: 'ok', worker: 'gtm' });
      }
      if (path === '/build' || path === '/check') {
        if (req.method !== 'POST') return send(res, 405, { error: 'METHOD_NOT_ALLOWED' });
        const { body, tooLarge } = await readBody(req);
        if (tooLarge) return send(res, 413, { error: 'BODY_TOO_LARGE' });
        let input: unknown;
        try {
          input = JSON.parse(body);
        } catch {
          return send(res, 400, { error: 'INVALID_JSON' });
        }
        if (path === '/build') {
          // buildGtm валидирует форму, но null-элемент claims бросает TypeError:
          // проверка элементов заранее — fail-closed NEEDS_INFO вместо 500.
          if (typeof input === 'object' && input !== null && Array.isArray((input as Record<string, unknown>).claims)) {
            const claims = (input as Record<string, unknown>).claims as unknown[];
            const bad = claims.findIndex((c) => typeof c !== 'object' || c === null || Array.isArray(c));
            if (bad >= 0) return send(res, 400, { status: 'NEEDS_INFO', questions: [`claim ${bad}: запись не объект`] });
          }
          const result = buildGtm(input as Parameters<typeof buildGtm>[0], { exists: opts.exists });
          const code = result.status === 'OK' ? 200 : result.status === 'REJECTED' ? 422 : 400;
          return send(res, code, result);
        }
        const questions = checkInputQuestions(input);
        if (questions.length > 0) return send(res, 400, { error: 'INVALID_INPUT', questions });
        const obj = input as { markdown: string; claims: GtmClaim[] };
        const violations = checkHonesty(obj.markdown, obj.claims, { exists: opts.exists });
        return send(res, 200, { violations });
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
