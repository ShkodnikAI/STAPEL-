/**
 * HTTP-сервис фида сессий (L2, W17-002): тонкая обёртка node:http над SessionFeed.
 * Runtime-зависимостей нет. GET /health; GET /sessions → {sessions, seq};
 * GET /events?since=N → {events, seq} (невалидный since → 400);
 * POST /sessions → upsert; POST /sessions/transition; POST /sessions/router-event.
 * Коды: FEED_INVALID_INPUT → 400, FEED_SESSION_NOT_FOUND → 404,
 * FEED_READ_NOT_UNREAD → 409; невалидный JSON → 400, тело > 1 MiB → 413,
 * неизвестный путь → 404, неверный метод → 405 (семантика design/gtm-сервисов).
 */
import { createServer, type IncomingMessage, type ServerResponse } from 'node:http';
import type { AddressInfo } from 'node:net';
import {
  SessionFeed, FeedInputError, SessionNotFoundError, ReadNotUnreadError,
  SESSION_STATES, type SessionState,
} from './feed.ts';

export interface SessionServerOpts {
  feed: SessionFeed;
  port?: number;
  /** Конвенция preview.ts: 0.0.0.0; для тестов — 127.0.0.1. */
  host?: string;
}

export interface SessionServerHandle {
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

/** since: целое ≥ 0; отсутствует → 0; иначе null (→ 400 INVALID_SINCE). */
export function parseSince(search: string): number | null {
  const params = new URLSearchParams(search);
  const raw = params.get('since');
  if (raw === null) return 0;
  if (!/^[0-9]+$/.test(raw)) return null;
  return Number(raw);
}

export async function startSessionServer(opts: SessionServerOpts): Promise<SessionServerHandle> {
  const { feed } = opts;

  const readJson = async (req: IncomingMessage, res: ServerResponse): Promise<Record<string, unknown> | null> => {
    const { body, tooLarge } = await readBody(req);
    if (tooLarge) {
      send(res, 413, { error: 'BODY_TOO_LARGE' });
      return null;
    }
    let input: unknown;
    try {
      input = JSON.parse(body);
    } catch {
      send(res, 400, { error: 'INVALID_JSON' });
      return null;
    }
    if (typeof input !== 'object' || input === null || Array.isArray(input)) {
      send(res, 400, { error: 'INVALID_INPUT', reasons: ['тело: объект'] });
      return null;
    }
    return input as Record<string, unknown>;
  };

  const server = createServer(async (req, res) => {
    try {
      const url = new URL(req.url ?? '/', 'http://localhost');
      const path = url.pathname;
      if (path === '/health') {
        if (req.method !== 'GET') return send(res, 405, { error: 'METHOD_NOT_ALLOWED' });
        return send(res, 200, { status: 'ok', service: 'sessions' });
      }
      if (path === '/sessions') {
        if (req.method === 'GET') {
          return send(res, 200, { sessions: feed.snapshot(), seq: feed.currentSeq });
        }
        if (req.method === 'POST') {
          const input = await readJson(req, res);
          if (!input) return;
          try {
            const session = feed.upsert(input);
            return send(res, 200, { ok: true, session });
          } catch (e) {
            if (e instanceof FeedInputError) return send(res, 400, { error: e.code, reasons: e.reasons });
            throw e;
          }
        }
        return send(res, 405, { error: 'METHOD_NOT_ALLOWED' });
      }
      if (path === '/events') {
        if (req.method !== 'GET') return send(res, 405, { error: 'METHOD_NOT_ALLOWED' });
        const since = parseSince(url.search);
        if (since === null) return send(res, 400, { error: 'INVALID_SINCE' });
        return send(res, 200, { events: feed.eventsSince(since), seq: feed.currentSeq });
      }
      if (path === '/sessions/transition') {
        if (req.method !== 'POST') return send(res, 405, { error: 'METHOD_NOT_ALLOWED' });
        const input = await readJson(req, res);
        if (!input) return;
        const sessionId = input.sessionId;
        const state = input.state;
        if (typeof sessionId !== 'string' || sessionId.trim() === '' ||
            typeof state !== 'string' || !(SESSION_STATES as readonly string[]).includes(state)) {
          return send(res, 400, { error: 'FEED_INVALID_INPUT', reasons: ['sessionId: непустая строка', 'state: известное состояние'] });
        }
        try {
          const session = feed.transition(sessionId, state as SessionState);
          return send(res, 200, { ok: true, session });
        } catch (e) {
          if (e instanceof SessionNotFoundError) return send(res, 404, { error: e.code, sessionId: e.sessionId });
          if (e instanceof ReadNotUnreadError) return send(res, 409, { error: e.code, sessionId: e.sessionId, state: e.state });
          if (e instanceof FeedInputError) return send(res, 400, { error: e.code, reasons: e.reasons });
          throw e;
        }
      }
      if (path === '/sessions/router-event') {
        if (req.method !== 'POST') return send(res, 405, { error: 'METHOD_NOT_ALLOWED' });
        const input = await readJson(req, res);
        if (!input) return;
        const sessionId = input.sessionId;
        if (typeof sessionId !== 'string' || sessionId.trim() === '') {
          return send(res, 400, { error: 'FEED_INVALID_INPUT', reasons: ['sessionId: непустая строка'] });
        }
        try {
          const event = feed.applyRouterEvent(sessionId, input.event as never);
          return send(res, 200, { ok: true, event });
        } catch (e) {
          if (e instanceof SessionNotFoundError) return send(res, 404, { error: e.code, sessionId: e.sessionId });
          if (e instanceof FeedInputError) return send(res, 400, { error: e.code, reasons: e.reasons });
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
