import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { UserStore } from './users.ts';
import { SessionStore } from './session.ts';
import { startAuthServer, type AuthServerHandle, validateCredentialsInput } from './server.ts';

let handle: AuthServerHandle;
let base: string;
let users: UserStore;
let sessions: SessionStore;

before(async () => {
  users = new UserStore();
  sessions = new SessionStore();
  handle = await startAuthServer({ users, sessions, port: 0, host: '127.0.0.1' });
  base = `http://127.0.0.1:${handle.port}`;
});

after(async () => {
  await handle.close();
});

// res.json() в DOM-типах — unknown; форма ответа проверяется ассертами ниже.
const json = (res: Response): Promise<any> => res.json() as Promise<any>;

const post = (path: string, body: string, cookie?: string) =>
  fetch(base + path, {
    method: 'POST',
    headers: { 'content-type': 'application/json', ...(cookie ? { cookie } : {}) },
    body,
  });

const sidCookie = (res: Response): string => {
  const raw = res.headers.getSetCookie?.() ?? [res.headers.get('set-cookie') ?? ''];
  return raw.find((c) => c.startsWith('stapel_sid=')) ?? '';
};

test('GET /health → 200 {status, service}', async () => {
  const res = await fetch(base + '/health');
  assert.equal(res.status, 200);
  assert.deepEqual(await json(res), { status: 'ok', service: 'auth' });
});

test('POST /auth/register → 201 + cookie HttpOnly SameSite=Lax', async () => {
  const res = await post('/auth/register', JSON.stringify({ email: 'user@example.com', password: 'super-secret-123' }));
  assert.equal(res.status, 201);
  const body = await json(res);
  assert.equal(body.email, 'user@example.com');
  assert.ok(typeof body.id === 'string' && body.id.length > 0);
  const cookie = sidCookie(res);
  assert.ok(cookie.includes('HttpOnly'), cookie);
  assert.ok(cookie.includes('SameSite=Lax'), cookie);
  assert.ok(cookie.includes('Path=/'), cookie);
  assert.ok(cookie.includes('Max-Age=3600'), cookie);
  assert.equal(sessions.size, 1);
});

test('негатив: повторная регистрация → 409 DUPLICATE_REGISTRATION', async () => {
  const res = await post('/auth/register', JSON.stringify({ email: 'user@example.com', password: 'another-secret-9' }));
  assert.equal(res.status, 409);
  assert.equal((await json(res)).error, 'DUPLICATE_REGISTRATION');
});

test('негатив: слабый ввод → 400 INVALID_INPUT с полями', async () => {
  const res = await post('/auth/register', JSON.stringify({ email: 'не-email', password: 'корот' }));
  assert.equal(res.status, 400);
  const body = await json(res);
  assert.equal(body.error, 'INVALID_INPUT');
  assert.equal(body.fields.length, 2);
});

test('POST /auth/login: верный пароль → 200 + cookie; неверный → 401', async () => {
  const ok = await post('/auth/login', JSON.stringify({ email: 'user@example.com', password: 'super-secret-123' }));
  assert.equal(ok.status, 200);
  assert.ok(sidCookie(ok).startsWith('stapel_sid='));
  const bad = await post('/auth/login', JSON.stringify({ email: 'user@example.com', password: 'wrong-password' }));
  assert.equal(bad.status, 401);
  assert.equal((await json(bad)).error, 'INVALID_CREDENTIALS');
});

test('GET /auth/me: с cookie → 200 {id,email}; без cookie → 401', async () => {
  const login = await post('/auth/login', JSON.stringify({ email: 'user@example.com', password: 'super-secret-123' }));
  const cookie = sidCookie(login).split(';')[0];
  const me = await fetch(base + '/auth/me', { headers: { cookie } });
  assert.equal(me.status, 200);
  const body = await json(me);
  assert.equal(body.email, 'user@example.com');
  assert.equal(body.passwordHash, undefined);
  const anon = await fetch(base + '/auth/me');
  assert.equal(anon.status, 401);
  assert.equal((await json(anon)).error, 'UNAUTHENTICATED');
});

test('logout: идемпотентный 200, серверная инвалидация, me → 401', async () => {
  const login = await post('/auth/login', JSON.stringify({ email: 'user@example.com', password: 'super-secret-123' }));
  const cookie = sidCookie(login).split(';')[0];
  const out = await post('/auth/logout', '{}', cookie);
  assert.equal(out.status, 200);
  assert.ok(sidCookie(out).includes('Max-Age=0'));
  const me = await fetch(base + '/auth/me', { headers: { cookie } });
  assert.equal(me.status, 401);
  const again = await post('/auth/logout', '{}');
  assert.equal(again.status, 200);
});

test('просроченная сессия: me → 401 (без клика cookie)', async () => {
  const shortServer = await startAuthServer({ users, sessions, port: 0, host: '127.0.0.1', ttlMs: -1000 });
  try {
    const login = await fetch(`http://127.0.0.1:${shortServer.port}/auth/login`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ email: 'user@example.com', password: 'super-secret-123' }),
    });
    assert.equal(login.status, 200);
    const cookie = sidCookie(login).split(';')[0];
    const me = await fetch(`http://127.0.0.1:${shortServer.port}/auth/me`, { headers: { cookie } });
    assert.equal(me.status, 401);
  } finally {
    await shortServer.close();
  }
});

test('невалидный JSON → 400 INVALID_JSON; тело > 1 MiB → 413', async () => {
  const bad = await post('/auth/login', '{ не json');
  assert.equal(bad.status, 400);
  assert.equal((await json(bad)).error, 'INVALID_JSON');
  const huge = await post('/auth/login', JSON.stringify({ email: 'a@b.co', password: 'x'.repeat(1_048_576) }));
  assert.equal(huge.status, 413);
  assert.equal((await json(huge)).error, 'BODY_TOO_LARGE');
});

test('404 неизвестный путь; 405 неверный метод', async () => {
  const nf = await fetch(base + '/auth/unknown');
  assert.equal(nf.status, 404);
  assert.equal((await json(nf)).error, 'NOT_FOUND');
  const m = await fetch(base + '/auth/register');
  assert.equal(m.status, 405);
  assert.equal((await json(m)).error, 'METHOD_NOT_ALLOWED');
});

test('secureCookies: флаг Secure в cookie', async () => {
  const sec = await startAuthServer({ users: new UserStore(), sessions: new SessionStore(), port: 0, host: '127.0.0.1', secureCookies: true });
  try {
    const res = await fetch(`http://127.0.0.1:${sec.port}/auth/register`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ email: 'sec@example.com', password: 'super-secret-123' }),
    });
    assert.equal(res.status, 201);
    assert.ok(sidCookie(res).includes('Secure'));
  } finally {
    await sec.close();
  }
});

test('validateCredentialsInput: правила совпадают с AuthGate (email + ≥8)', () => {
  assert.deepEqual(validateCredentialsInput('user@example.com', 'super-secret-123'), []);
  assert.equal(validateCredentialsInput('bad', 'short').length, 2);
  assert.deepEqual(validateCredentialsInput('user@example.com', '12345678'), []);
  assert.equal(validateCredentialsInput(undefined, undefined).length, 2);
});
