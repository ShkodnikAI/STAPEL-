/**
 * E2E «логин → свой фид» (W19-008, limitations #28): полная цепочка по HTTP —
 * auth-сервис (register/login/logout) и сервис фида сессий с общим SessionStore:
 * без cookie фид даёт 401; после register/login cookie stapel_sid открывает
 * ПЕРСОНАЛЬНЫЙ фид; фиды пользователей изолированы; logout убивает сессию
 * серверно и фид снова 401. Браузер не участвует: контракт проверяется тем же
 * путём, каким идёт браузер (same-origin через dev-proxy в preview).
 */
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { startAuthServer, type AuthServerHandle } from '../auth/server.ts';
import { openPersistentUserStore, openPersistentSessionStore } from '../auth/persist.ts';
import { sessionStoreAuth, persistentUserFeeds, startSessionServer, type SessionServerHandle } from './server.ts';

let authHandle: AuthServerHandle;
let feedHandle: SessionServerHandle;
let authBase = '';
let feedBase = '';

before(async () => {
  const dir = mkdtempSync(join(tmpdir(), 'stapel-e2e-login-feed-'));
  const sessions = openPersistentSessionStore(join(dir, 'sessions.json'));
  const users = openPersistentUserStore(join(dir, 'users.json'));
  authHandle = await startAuthServer({ users, sessions, port: 0, host: '127.0.0.1' });
  feedHandle = await startSessionServer({
    auth: sessionStoreAuth(sessions),
    users: persistentUserFeeds(join(dir, 'feeds')),
    port: 0,
    host: '127.0.0.1',
  });
  authBase = `http://127.0.0.1:${String(authHandle.port)}`;
  feedBase = `http://127.0.0.1:${String(feedHandle.port)}`;
});

after(async () => {
  await feedHandle.close();
  await authHandle.close();
});

function cookieOf(res: Response): string {
  const raw = res.headers.getSetCookie()[0] ?? '';
  return raw.split(';')[0] ?? '';
}

async function register(email: string, password: string): Promise<Response> {
  return fetch(authBase + '/auth/register', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password }),
  });
}

test('e2e: без cookie-сессии фид закрыт — 401 UNAUTHENTICATED', async () => {
  const res = await fetch(feedBase + '/sessions');
  assert.equal(res.status, 401);
  assert.deepEqual(await res.json(), { error: 'UNAUTHENTICATED' });
  const health = await fetch(feedBase + '/health');
  assert.equal(health.status, 200); // health открыт сознательно
});

test('e2e: register → cookie stapel_sid → свой фид 200 (пустой)', async () => {
  const res = await register('alice@stapel.local', 'password-alice-1');
  assert.equal(res.status, 201);
  const cookie = cookieOf(res);
  assert.match(cookie, /^stapel_sid=/);
  const feed = await fetch(feedBase + '/sessions', { headers: { Cookie: cookie } });
  assert.equal(feed.status, 200);
  const snap = (await feed.json()) as { sessions: unknown[]; seq: number };
  assert.deepEqual(snap.sessions, []);
  assert.equal(snap.seq, 0);
});

test('e2e: своя сессия появляется в своём фиде после POST /sessions', async () => {
  const reg = await register('bob@stapel.local', 'password-bob-22');
  assert.equal(reg.status, 201);
  const cookie = cookieOf(reg);
  const post = await fetch(feedBase + '/sessions', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Cookie: cookie },
    body: JSON.stringify({ id: 'bob-s1', title: 'Сессия Боба', state: 'running' }),
  });
  assert.equal(post.status, 200);
  const feed = await fetch(feedBase + '/sessions', { headers: { Cookie: cookie } });
  const snap = (await feed.json()) as { sessions: { id: string }[]; seq: number };
  assert.deepEqual(snap.sessions.map((s) => s.id), ['bob-s1']);
  assert.ok(snap.seq >= 1);
});

test('e2e: фиды изолированы — новый пользователь не видит чужих сессий', async () => {
  const reg = await register('carol@stapel.local', 'password-carol-3');
  assert.equal(reg.status, 201);
  const cookie = cookieOf(reg);
  const feed = await fetch(feedBase + '/sessions', { headers: { Cookie: cookie } });
  assert.equal(feed.status, 200);
  const snap = (await feed.json()) as { sessions: { id: string }[] };
  assert.deepEqual(snap.sessions, []); // сессия Боба не протекает
});

test('e2e: login после register восстанавливает доступ к своему фиду', async () => {
  const reg = await register('dave@stapel.local', 'password-dave-44');
  const regCookie = cookieOf(reg);
  await fetch(feedBase + '/sessions', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Cookie: regCookie },
    body: JSON.stringify({ id: 'dave-s1', title: 'Сессия Дэйва', state: 'done' }),
  });
  const login = await fetch(authBase + '/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: 'dave@stapel.local', password: 'password-dave-44' }),
  });
  assert.equal(login.status, 200);
  const cookie = cookieOf(login);
  const feed = await fetch(feedBase + '/sessions', { headers: { Cookie: cookie } });
  assert.equal(feed.status, 200);
  const snap = (await feed.json()) as { sessions: { id: string }[] };
  assert.deepEqual(snap.sessions.map((s) => s.id), ['dave-s1']);
});

test('e2e: logout убивает сессию серверно — фид снова 401', async () => {
  const reg = await register('eve@stapel.local', 'password-eve-555');
  const cookie = cookieOf(reg);
  assert.equal((await fetch(feedBase + '/sessions', { headers: { Cookie: cookie } })).status, 200);
  const logout = await fetch(authBase + '/auth/logout', { method: 'POST', headers: { Cookie: cookie } });
  assert.equal(logout.status, 200);
  const feed = await fetch(feedBase + '/sessions', { headers: { Cookie: cookie } });
  assert.equal(feed.status, 401);
});
