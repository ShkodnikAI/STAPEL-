/**
 * auth-api.test.ts (W18-003): mock-транспорт (контракт feed.test.ts).
 * Проверяются: детерминированное отображение кодов W17-001, credentials
 * 'include' (cookie HttpOnly), UNREACHABLE при сетевом отказе,
 * INVALID_RESPONSE при мусоре, пароль не попадает в результат.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { register, login, fetchMe, logout, DEFAULT_AUTH_BASE, type AuthFetcher, type AuthRequestInit } from './auth-api.ts';

interface Call {
  url: string;
  init: AuthRequestInit;
}

function fake(status: number, body: unknown, opts: { jsonThrows?: boolean } = {}): { fetcher: AuthFetcher; calls: Call[] } {
  const calls: Call[] = [];
  const fetcher: AuthFetcher = async (url, init) => {
    calls.push({ url, init });
    return {
      ok: status >= 200 && status < 300,
      status,
      json: async () => {
        if (opts.jsonThrows) throw new Error('not json');
        return body;
      },
    };
  };
  return { fetcher, calls };
}

function throwing(): AuthFetcher {
  return async () => {
    throw new Error('network down');
  };
}

test('register: 201 + {id,email} → ok; запрос POST c credentials include и JSON-телом', async () => {
  const { fetcher, calls } = fake(201, { id: 'u1', email: 'a@b.co' });
  const res = await register('a@b.co', 'longpassword', fetcher);
  assert.deepEqual(res, { ok: true, user: { id: 'u1', email: 'a@b.co' } });
  assert.equal(calls.length, 1);
  assert.equal(calls[0].url, DEFAULT_AUTH_BASE + '/register');
  assert.equal(calls[0].init.method, 'POST');
  assert.equal(calls[0].init.credentials, 'include');
  assert.deepEqual(JSON.parse(calls[0].init.body ?? ''), { email: 'a@b.co', password: 'longpassword' });
  assert.equal(calls[0].init.headers?.['content-type'], 'application/json');
});

test('register: 409 DUPLICATE_REGISTRATION → детерминированный код', async () => {
  const { fetcher } = fake(409, { error: 'DUPLICATE_REGISTRATION' });
  const res = await register('a@b.co', 'longpassword', fetcher);
  assert.deepEqual(res, { ok: false, code: 'DUPLICATE_REGISTRATION' });
});

test('register: 400 INVALID_INPUT → код + список полей сервера', async () => {
  const { fetcher } = fake(400, { error: 'INVALID_INPUT', fields: ['email: неверный формат', 'password: минимум 8 символов'] });
  const res = await register('bad', 'short', fetcher);
  assert.deepEqual(res, {
    ok: false,
    code: 'INVALID_INPUT',
    fields: ['email: неверный формат', 'password: минимум 8 символов'],
  });
});

test('login: 200 + user → ok; 401 INVALID_CREDENTIALS → код', async () => {
  const ok = fake(200, { id: 'u1', email: 'a@b.co' });
  assert.deepEqual(await login('a@b.co', 'longpassword', ok.fetcher), { ok: true, user: { id: 'u1', email: 'a@b.co' } });
  const bad = fake(401, { error: 'INVALID_CREDENTIALS' });
  assert.deepEqual(await login('a@b.co', 'wrongpass1', bad.fetcher), { ok: false, code: 'INVALID_CREDENTIALS' });
});

test('login: 401 без читаемого тела → INVALID_CREDENTIALS (fallback по статусу)', async () => {
  const { fetcher } = fake(401, null, { jsonThrows: true });
  assert.deepEqual(await login('a@b.co', 'longpassword', fetcher), { ok: false, code: 'INVALID_CREDENTIALS' });
});

test('me: 200 → ok; 401 → UNAUTHENTICATED (в т.ч. без тела)', async () => {
  const ok = fake(200, { id: 'u1', email: 'a@b.co' });
  assert.deepEqual(await fetchMe(ok.fetcher), { ok: true, user: { id: 'u1', email: 'a@b.co' } });
  assert.equal(ok.calls[0].init.method, 'GET');
  assert.equal(ok.calls[0].init.credentials, 'include');
  const un = fake(401, { error: 'UNAUTHENTICATED' });
  assert.deepEqual(await fetchMe(un.fetcher), { ok: false, code: 'UNAUTHENTICATED' });
  const noBody = fake(401, null, { jsonThrows: true });
  assert.deepEqual(await fetchMe(noBody.fetcher), { ok: false, code: 'UNAUTHENTICATED' });
});

test('200 с несовпадением формы (нет email) → INVALID_RESPONSE (fail-closed)', async () => {
  const { fetcher } = fake(200, { id: 'u1' });
  assert.deepEqual(await fetchMe(fetcher), { ok: false, code: 'INVALID_RESPONSE' });
});

test('сеть недоступна → UNREACHABLE (register/login/me/logout)', async () => {
  assert.deepEqual(await register('a@b.co', 'longpassword', throwing()), { ok: false, code: 'UNREACHABLE' });
  assert.deepEqual(await login('a@b.co', 'longpassword', throwing()), { ok: false, code: 'UNREACHABLE' });
  assert.deepEqual(await fetchMe(throwing()), { ok: false, code: 'UNREACHABLE' });
  assert.deepEqual(await logout(throwing()), { ok: false, code: 'UNREACHABLE' });
});

test('мусор в теле 400 (не JSON) → INVALID_RESPONSE', async () => {
  const { fetcher } = fake(400, null, { jsonThrows: true });
  assert.deepEqual(await register('a@b.co', 'longpassword', fetcher), { ok: false, code: 'INVALID_RESPONSE' });
});

test('logout: 200 {ok:true} → ok; 200 с мусором → INVALID_RESPONSE; 500 → INVALID_RESPONSE', async () => {
  const ok = fake(200, { ok: true });
  assert.deepEqual(await logout(ok.fetcher), { ok: true });
  assert.equal(ok.calls[0].url, DEFAULT_AUTH_BASE + '/logout');
  assert.equal(ok.calls[0].init.method, 'POST');
  const junk = fake(200, { unexpected: true });
  assert.deepEqual(await logout(junk.fetcher), { ok: false, code: 'INVALID_RESPONSE' });
  const err = fake(500, { error: 'INTERNAL' });
  assert.deepEqual(await logout(err.fetcher), { ok: false, code: 'INVALID_RESPONSE' });
});

test('произвольный base уважается (VITE_AUTH_URL / тесты)', async () => {
  const { fetcher, calls } = fake(200, { id: 'u1', email: 'a@b.co' });
  await login('a@b.co', 'longpassword', fetcher, 'http://127.0.0.1:8783/auth');
  assert.equal(calls[0].url, 'http://127.0.0.1:8783/auth/login');
});

test('пароль не попадает в результат (только коды/поля/user)', async () => {
  const { fetcher } = fake(401, { error: 'INVALID_CREDENTIALS' });
  const res = await login('a@b.co', 'secret-password-123', fetcher);
  assert.ok(!JSON.stringify(res).includes('secret-password-123'));
  const okRes = fake(200, { id: 'u1', email: 'a@b.co' });
  const res2 = await login('a@b.co', 'secret-password-123', okRes.fetcher);
  assert.ok(!JSON.stringify(res2).includes('secret-password-123'));
});

test('неожиданный статус (404/405/413) с телом ошибки → INVALID_RESPONSE', async () => {
  const { fetcher } = fake(413, { error: 'BODY_TOO_LARGE' });
  assert.deepEqual(await register('a@b.co', 'longpassword', fetcher), { ok: false, code: 'INVALID_RESPONSE' });
});
