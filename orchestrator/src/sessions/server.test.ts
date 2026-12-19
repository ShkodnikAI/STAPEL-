import { test, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { SessionStore } from '../auth/session.ts';
import {
  startSessionServer, parseSince, sessionStoreAuth, inMemoryUserFeeds, persistentUserFeeds,
  type SessionServerHandle, type FeedUserStore,
} from './server.ts';

const dirs: string[] = [];
function tmp(): string {
  const d = mkdtempSync(join(tmpdir(), 'feed-server-'));
  dirs.push(d);
  return d;
}
process.on('exit', () => { for (const d of dirs) rmSync(d, { recursive: true, force: true }); });

let sessions: SessionStore; // настоящий SessionStore (W17-001), in-memory
let handle: SessionServerHandle | undefined;
let base: string;
let cookie1: string; // user-1
let cookie2: string; // user-2

async function start(users: FeedUserStore = inMemoryUserFeeds({ now: () => 42 })): Promise<void> {
  if (handle) await handle.close();
  handle = await startSessionServer({ auth: sessionStoreAuth(sessions), users, port: 0, host: '127.0.0.1' });
  base = `http://127.0.0.1:${handle.port}`;
}

beforeEach(async () => {
  sessions = new SessionStore();
  cookie1 = `stapel_sid=${sessions.create('user-1').id}`;
  cookie2 = `stapel_sid=${sessions.create('user-2').id}`;
  await start();
});

afterEach(async () => {
  await handle?.close();
  handle = undefined;
});

// res.json() в DOM-типах — unknown; форма ответа проверяется ассертами ниже.
const json = (res: Response): Promise<any> => res.json() as Promise<any>;

const get = (path: string, cookie: string | null = cookie1) =>
  fetch(base + path, cookie ? { headers: { cookie } } : {});

const post = (path: string, body: unknown, cookie: string | null = cookie1) =>
  fetch(base + path, {
    method: 'POST',
    headers: { 'content-type': 'application/json', ...(cookie ? { cookie } : {}) },
    body: typeof body === 'string' ? body : JSON.stringify(body),
  });

// ---- W18-004: авторизация ----

test('GET /health открыт: 200 {status, service} без cookie', async () => {
  const res = await get('/health', null);
  assert.equal(res.status, 200);
  assert.deepEqual(await json(res), { status: 'ok', service: 'sessions' });
});

test('без сессии → 401 UNAUTHENTICATED на всех роутах фида', async () => {
  const routes: Array<[string, unknown | undefined]> = [
    ['/sessions', undefined],
    ['/events?since=0', undefined],
    ['/sessions', { id: 's1', title: 'x' }],
    ['/sessions/transition', { sessionId: 's1', state: 'unread' }],
    ['/sessions/router-event', { sessionId: 's1', event: { type: 'provider_recovered', provider: 'p' } }],
  ];
  for (const [path, body] of routes) {
    const res = body === undefined ? await get(path, null) : await post(path, body, null);
    assert.equal(res.status, 401, `${path} без cookie`);
    assert.equal((await json(res)).error, 'UNAUTHENTICATED');
  }
});

test('мусорный и просроченный sid → 401 (fail-closed)', async () => {
  const junk = await get('/sessions', 'stapel_sid=not-a-session');
  assert.equal(junk.status, 401);
  const expiredCookie = `stapel_sid=${sessions.create('user-3', -1).id}`;
  const expired = await get('/sessions', expiredCookie);
  assert.equal(expired.status, 401);
  assert.equal((await json(expired)).error, 'UNAUTHENTICATED');
});

// ---- Покрытие W17-002 (теперь под cookie user-1) ----

test('GET /sessions: пустой фид → {sessions:[], seq:0}', async () => {
  const res = await get('/sessions');
  assert.equal(res.status, 200);
  assert.deepEqual(await json(res), { sessions: [], seq: 0 });
});

test('POST /sessions → upsert; GET /sessions показывает сессию', async () => {
  const up = await post('/sessions', { id: 's1', title: 'Сборка', state: 'unread' });
  assert.equal(up.status, 200);
  const upBody = await json(up);
  assert.equal(upBody.ok, true);
  assert.equal(upBody.session.state, 'unread');
  assert.equal(upBody.session.updatedAt, 42);
  const list = await json(await get('/sessions'));
  assert.equal(list.sessions.length, 1);
  assert.equal(list.sessions[0].id, 's1');
  assert.equal(list.seq, 1);
});

test('POST /sessions fail-closed: пустой id / неизвестное state → 400 FEED_INVALID_INPUT с reasons', async () => {
  const bad1 = await post('/sessions', { id: '', title: 'x' });
  assert.equal(bad1.status, 400);
  const body1 = await json(bad1);
  assert.equal(body1.error, 'FEED_INVALID_INPUT');
  assert.ok(Array.isArray(body1.reasons) && body1.reasons.length > 0);
  const bad2 = await post('/sessions', { id: 's', title: 'x', state: 'взломано' });
  assert.equal(bad2.status, 400);
});

test('POST /sessions/transition: 200; неизвестная сессия → 404; read из failed → 409', async () => {
  await post('/sessions', { id: 's1', title: 'Сборка' });
  const ok = await post('/sessions/transition', { sessionId: 's1', state: 'unread' });
  assert.equal(ok.status, 200);
  assert.equal((await json(ok)).session.state, 'unread');
  const nf = await post('/sessions/transition', { sessionId: 'нет', state: 'unread' });
  assert.equal(nf.status, 404);
  assert.equal((await json(nf)).error, 'FEED_SESSION_NOT_FOUND');
  await post('/sessions/transition', { sessionId: 's1', state: 'failed' });
  const conflict = await post('/sessions/transition', { sessionId: 's1', state: 'read' });
  assert.equal(conflict.status, 409);
  assert.equal((await json(conflict)).error, 'FEED_READ_NOT_UNREAD');
});

test('POST /sessions/router-event: fallback_used виден в /events, состояние не меняется', async () => {
  await post('/sessions', { id: 's1', title: 'Сборка' });
  const ev = await post('/sessions/router-event', {
    sessionId: 's1',
    event: { type: 'fallback_used', from: { provider: 'a', model: 'm1' }, to: { provider: 'b', model: 'm2' }, reason: '429' },
  });
  assert.equal(ev.status, 200);
  assert.equal((await json(ev)).event.kind, 'router');
  const list = await json(await get('/sessions'));
  assert.equal(list.sessions[0].state, 'running');
  const events = await json(await get('/events?since=0'));
  const routers = events.events.filter((e: any) => e.kind === 'router');
  assert.equal(routers.length, 1);
  assert.equal(routers[0].detail.reason, '429');
});

test('POST /sessions/router-event: неизвестный тип → 400; неизвестная сессия → 404', async () => {
  await post('/sessions', { id: 's1', title: 'Сборка' });
  const bad = await post('/sessions/router-event', { sessionId: 's1', event: { type: 'взломано' } });
  assert.equal(bad.status, 400);
  assert.equal((await json(bad)).error, 'FEED_INVALID_INPUT');
  const nf = await post('/sessions/router-event', { sessionId: 'нет', event: { type: 'provider_recovered', provider: 'p' } });
  assert.equal(nf.status, 404);
});

test('GET /events?since: фильтр по seq, невалидный since → 400', async () => {
  await post('/sessions', { id: 's1', title: 'Сборка' }); // seq 1
  await post('/sessions', { id: 's2', title: 'Вторая' }); // seq 2
  const tail = await json(await get('/events?since=1'));
  assert.deepEqual(tail.events.map((e: any) => e.seq), [2]);
  assert.equal(tail.seq, 2);
  const bad = await get('/events?since=abc');
  assert.equal(bad.status, 400);
  assert.equal((await json(bad)).error, 'INVALID_SINCE');
  const neg = await get('/events?since=-1');
  assert.equal(neg.status, 400);
});

test('parseSince: отсутствует → 0, целое → число, мусор → null', () => {
  assert.equal(parseSince(''), 0);
  assert.equal(parseSince('?since=7'), 7);
  assert.equal(parseSince('?since=0'), 0);
  assert.equal(parseSince('?since=x'), null);
  assert.equal(parseSince('?since=1.5'), null);
  assert.equal(parseSince('?since=-3'), null);
});

test('невалидный JSON → 400; тело > 1 MiB → 413; 404; 405', async () => {
  const bad = await post('/sessions', '{ не json');
  assert.equal(bad.status, 400);
  assert.equal((await json(bad)).error, 'INVALID_JSON');
  const huge = await post('/sessions', { id: 'x'.repeat(1_048_577), title: 'x' });
  assert.equal(huge.status, 413);
  assert.equal((await json(huge)).error, 'BODY_TOO_LARGE');
  const nf = await get('/нет');
  assert.equal(nf.status, 404);
  assert.equal((await json(nf)).error, 'NOT_FOUND');
  const m = await fetch(base + '/sessions/transition', { headers: { cookie: cookie1 } });
  assert.equal(m.status, 405);
});

test('тело-массив → 400 INVALID_INPUT (не объект)', async () => {
  const res = await post('/sessions', [1, 2, 3]);
  assert.equal(res.status, 400);
  assert.equal((await json(res)).error, 'INVALID_INPUT');
});

// ---- W18-004: разделение по пользователям ----

test('изоляция: пользователи видят и меняют ТОЛЬКО свои сессии; чужая → 404', async () => {
  await post('/sessions', { id: 's1', title: 'Сессия первого' }, cookie1);
  const u2list = await json(await get('/sessions', cookie2));
  assert.deepEqual(u2list.sessions, []); // у user-2 пусто
  // Чужой sessionId → 404 FEED_SESSION_NOT_FOUND — тот же код, что для несуществующего (без утечки).
  const t = await post('/sessions/transition', { sessionId: 's1', state: 'unread' }, cookie2);
  assert.equal(t.status, 404);
  assert.equal((await json(t)).error, 'FEED_SESSION_NOT_FOUND');
  const r = await post('/sessions/router-event', { sessionId: 's1', event: { type: 'provider_recovered', provider: 'p' } }, cookie2);
  assert.equal(r.status, 404);
  const e = await json(await get('/events?since=0', cookie2));
  assert.deepEqual(e.events, []); // события user-1 не видны
  await post('/sessions', { id: 's2', title: 'Сессия второго' }, cookie2);
  const l1 = await json(await get('/sessions', cookie1));
  const l2 = await json(await get('/sessions', cookie2));
  assert.deepEqual(l1.sessions.map((s: any) => s.id), ['s1']);
  assert.deepEqual(l2.sessions.map((s: any) => s.id), ['s2']);
});

// ---- W18-004: персистентность ----

test('персистентный перезапуск: состояние и seq переживают процесс (интеграционный smoke)', async () => {
  const dir = tmp();
  await start(persistentUserFeeds(dir, { now: () => 42 }));
  await post('/sessions', { id: 's1', title: 'Сборка', state: 'unread' }, cookie1);
  await post('/sessions/transition', { sessionId: 's1', state: 'read' }, cookie1);
  const before = await json(await get('/sessions', cookie1));
  assert.equal(before.seq, 2);
  assert.equal(before.sessions[0].state, 'read');

  // «Перезапуск процесса»: тот же каталог, новое хранилище фидов; cookie-сессия жива.
  await start(persistentUserFeeds(dir, { now: () => 43 }));
  const after = await json(await get('/sessions', cookie1));
  assert.deepEqual(after.sessions, before.sessions); // состояние восстановлено
  assert.equal(after.seq, 2);
  await post('/sessions', { id: 's2', title: 'Вторая' }, cookie1);
  const next = await json(await get('/sessions', cookie1));
  assert.equal(next.seq, 3); // seq монотонен после перезапуска
  assert.equal(next.sessions[1].updatedAt, 43);
  const events = await json(await get('/events?since=0', cookie1));
  assert.deepEqual(events.events.map((e: any) => e.seq), [1, 2, 3]); // журнал пережил перезапуск
  // user-2 не затронут перезапуском user-1.
  const u2 = await json(await get('/sessions', cookie2));
  assert.deepEqual(u2.sessions, []);
});

test('повреждённый файл фида → 500 FEED_PERSIST_LOAD_FAILED с путём; другие пользователи не затронуты', async () => {
  const dir = tmp();
  writeFileSync(join(dir, 'user-1.json'), '{ не json');
  await start(persistentUserFeeds(dir, { now: () => 42 }));
  const res = await get('/sessions', cookie1);
  assert.equal(res.status, 500);
  const body = await json(res);
  assert.equal(body.error, 'FEED_PERSIST_LOAD_FAILED');
  assert.ok(typeof body.path === 'string' && body.path.endsWith('user-1.json'));
  const ok = await get('/sessions', cookie2); // fail-closed локален: user-2 работает
  assert.equal(ok.status, 200);
});

test('in-memory дефолт сохранён: перезапуск без каталога очищает реестр (семантика W17-002)', async () => {
  await post('/sessions', { id: 's1', title: 'Сборка' }, cookie1);
  await start(inMemoryUserFeeds({ now: () => 42 })); // новый процесс, тот же auth-store
  const list = await json(await get('/sessions', cookie1));
  assert.deepEqual(list.sessions, []);
  assert.equal(list.seq, 0);
});
