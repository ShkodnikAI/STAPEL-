/**
 * HTTP-сервис auth (L2, W17-001): тонкая обёртка node:http над UserStore/SessionStore.
 * Runtime-зависимостей нет. Cookie-контракт session.ts: HttpOnly + SameSite=Lax +
 * Path=/ + Max-Age (+Secure опционально); logout — серверная инвалидация.
 * Коды детерминированы: register 201/400/409, login 200/401, logout 200
 * (идемпотентный), me 200/401; невалидный JSON → 400, тело > 1 MiB → 413,
 * неизвестный путь → 404, неверный метод → 405 (семантика design/gtm-сервисов).
 * Клиент — не граница безопасности: сессия перепроверяется сервером на каждый запрос.
 */
import { createServer, type IncomingMessage, type ServerResponse } from 'node:http';
import type { AddressInfo } from 'node:net';
import { UserStore, DuplicateRegistrationError } from './users.ts';
import { SessionStore, serializeSessionCookie, clearSessionCookie, parseSessionCookie } from './session.ts';

export interface AuthServerOpts {
  users: UserStore;
  sessions: SessionStore;
  port?: number;
  /** Конвенция preview.ts: 0.0.0.0; для тестов — 127.0.0.1. */
  host?: string;
  /** Флаг Secure у cookie (https-терминация). */
  secureCookies?: boolean;
  /** TTL сессии; Max-Age cookie = ttlMs/1000. */
  ttlMs?: number;
}

export interface AuthServerHandle {
  port: number;
  close(): Promise<void>;
}

const MAX_BODY = 1_048_576; // 1 MiB
const DEFAULT_TTL_MS = 3_600_000;

function send(res: ServerResponse, code: number, body: unknown, headers: Record<string, string> = {}): void {
  res.writeHead(code, { 'content-type': 'application/json; charset=utf-8', ...headers });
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

/** Серверная валидация входа (правила AuthGate.tsx повторяются на границе безопасности). */
export function validateCredentialsInput(email: unknown, password: unknown): string[] {
  const errors: string[] = [];
  if (typeof email !== 'string' || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) errors.push('email: неверный формат');
  if (typeof password !== 'string' || password.length < 8) errors.push('password: минимум 8 символов');
  return errors;
}

export async function startAuthServer(opts: AuthServerOpts): Promise<AuthServerHandle> {
  const { users, sessions } = opts;
  const ttlMs = opts.ttlMs ?? DEFAULT_TTL_MS;
  const maxAgeSec = Math.floor(ttlMs / 1000);

  const cookieFor = (sid: string): string =>
    serializeSessionCookie(sid, { maxAgeSec, secure: opts.secureCookies });

  /** Пользователь по cookie-сессии; невалидная/просроченная сессия → null. */
  const userByCookie = (req: IncomingMessage) => {
    const sid = parseSessionCookie(req.headers.cookie);
    if (!sid) return null;
    const session = sessions.get(sid);
    if (!session) return null;
    return users.byId(session.userId);
  };

  const server = createServer(async (req, res) => {
    try {
      const path = (req.url ?? '/').split('?')[0];
      if (path === '/health') {
        if (req.method !== 'GET') return send(res, 405, { error: 'METHOD_NOT_ALLOWED' });
        return send(res, 200, { status: 'ok', service: 'auth' });
      }
      if (path === '/auth/register') {
        if (req.method !== 'POST') return send(res, 405, { error: 'METHOD_NOT_ALLOWED' });
        const { body, tooLarge } = await readBody(req);
        if (tooLarge) return send(res, 413, { error: 'BODY_TOO_LARGE' });
        let input: unknown;
        try {
          input = JSON.parse(body);
        } catch {
          return send(res, 400, { error: 'INVALID_JSON' });
        }
        const email = (input as Record<string, unknown>)?.email;
        const password = (input as Record<string, unknown>)?.password;
        const errors = validateCredentialsInput(email, password);
        if (errors.length > 0) return send(res, 400, { error: 'INVALID_INPUT', fields: errors });
        try {
          const user = users.register(email as string, password as string);
          const session = sessions.create(user.id, ttlMs);
          return send(res, 201, { id: user.id, email: user.email }, { 'set-cookie': cookieFor(session.id) });
        } catch (e) {
          if (e instanceof DuplicateRegistrationError) return send(res, 409, { error: 'DUPLICATE_REGISTRATION' });
          throw e;
        }
      }
      if (path === '/auth/login') {
        if (req.method !== 'POST') return send(res, 405, { error: 'METHOD_NOT_ALLOWED' });
        const { body, tooLarge } = await readBody(req);
        if (tooLarge) return send(res, 413, { error: 'BODY_TOO_LARGE' });
        let input: unknown;
        try {
          input = JSON.parse(body);
        } catch {
          return send(res, 400, { error: 'INVALID_JSON' });
        }
        const email = (input as Record<string, unknown>)?.email;
        const password = (input as Record<string, unknown>)?.password;
        if (typeof email !== 'string' || typeof password !== 'string') {
          return send(res, 400, { error: 'INVALID_INPUT', fields: ['email: неверный формат', 'password: минимум 8 символов'] });
        }
        const user = users.verify(email, password);
        if (!user) return send(res, 401, { error: 'INVALID_CREDENTIALS' });
        const session = sessions.create(user.id, ttlMs);
        return send(res, 200, { id: user.id, email: user.email }, { 'set-cookie': cookieFor(session.id) });
      }
      if (path === '/auth/logout') {
        if (req.method !== 'POST') return send(res, 405, { error: 'METHOD_NOT_ALLOWED' });
        const sid = parseSessionCookie(req.headers.cookie);
        if (sid) sessions.invalidate(sid);
        return send(res, 200, { ok: true }, { 'set-cookie': clearSessionCookie() });
      }
      if (path === '/auth/me') {
        if (req.method !== 'GET') return send(res, 405, { error: 'METHOD_NOT_ALLOWED' });
        const user = userByCookie(req);
        if (!user) return send(res, 401, { error: 'UNAUTHENTICATED' });
        return send(res, 200, { id: user.id, email: user.email });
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
