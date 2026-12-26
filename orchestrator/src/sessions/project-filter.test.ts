/**
 * Фильтр фида по проекту (W22-003, серверная часть): upsert несёт опциональный
 * projectId (аддитивно, без него поведение W17/W18 прежнее); GET /sessions?projectId=X
 * возвращает только сессии проекта; пустой параметр → 400; персистентность
 * сохраняет projectId (fail-closed разбор). Транспорт — node:test + fetch.
 */
import { test, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { SessionStore } from '../auth/session.ts';
import { SessionFeed, FeedInputError } from './feed.ts';
import { parseFeedState, FEED_PERSIST_VERSION } from './persist.ts';
import { startSessionServer, sessionStoreAuth, inMemoryUserFeeds, persistentUserFeeds, type SessionServerHandle } from './server.ts';

const dirs: string[] = [];
function tmp(): string {
  const d = mkdtempSync(join(tmpdir(), 'stapel-feed-pid-'));
  dirs.push(d);
  return d;
}
process.on('exit', () => { for (const d of dirs) rmSync(d, { recursive: true, force: true }); });

let sessions: SessionStore;
let handle: SessionServerHandle | undefined;
let base: string;
let cookie: string;

async function start(users = inMemoryUserFeeds({ now: () => 42 })): Promise<void> {
  if (handle) await handle.close();
  handle = await startSessionServer({ auth: sessionStoreAuth(sessions), users, port: 0, host: '127.0.0.1' });
  base = `http://127.0.0.1:${handle.port}`;
}

beforeEach(async () => {
  sessions = new SessionStore();
  cookie = `stapel_sid=${sessions.create('owner-1').id}`;
  await start();
});

afterEach(async () => {
  await handle?.close();
  handle = undefined;
});

const json = (res: Response): Promise<any> => res.json() as Promise<any>;
const post = (path: string, body: unknown) =>
  fetch(base + path, { method: 'POST', headers: { 'content-type': 'application/json', cookie }, body: JSON.stringify(body) });
const get = (path: string) => fetch(base + path, { headers: { cookie } });

test('upsert: projectId сохраняется в сессии; без него — прежнее поведение', () => {
  const feed = new SessionFeed({ now: () => 1 });
  const withPid = feed.upsert({ id: 's1', title: 'T', projectId: 'proj-a' });
  assert.equal(withPid.projectId, 'proj-a');
  const noPid = feed.upsert({ id: 's2', title: 'T' });
  assert.equal('projectId' in noPid, false);
});

test('upsert: projectId-мусор → FEED_INVALID_INPUT (fail-closed)', () => {
  const feed = new SessionFeed();
  for (const bad of ['', '  ', 42, null, {}]) {
    assert.throws(() => feed.upsert({ id: 's', title: 'T', projectId: bad }), FeedInputError);
  }
});

test('GET /sessions?projectId фильтрует; без параметра — все (совместимость)', async () => {
  await post('/sessions', { id: 'a1', title: 'A1', projectId: 'proj-a' });
  await post('/sessions', { id: 'b1', title: 'B1', projectId: 'proj-b' });
  await post('/sessions', { id: 'n1', title: 'N1' });
  const all = await json(await get('/sessions'));
  assert.deepEqual(all.sessions.map((s: any) => s.id).sort(), ['a1', 'b1', 'n1']);
  const onlyA = await json(await get('/sessions?projectId=proj-a'));
  assert.deepEqual(onlyA.sessions.map((s: any) => s.id), ['a1']);
  const empty = await json(await get('/sessions?projectId=proj-x'));
  assert.deepEqual(empty.sessions, []);
  assert.equal(typeof empty.seq, 'number');
});

test('GET /sessions?projectId= (пустой) → 400 FEED_INVALID_INPUT', async () => {
  const res = await get('/sessions?projectId=');
  assert.equal(res.status, 400);
  assert.equal((await json(res)).error, 'FEED_INVALID_INPUT');
});

test('POST /sessions с projectId-мусором → 400', async () => {
  const res = await post('/sessions', { id: 's', title: 'T', projectId: 123 });
  assert.equal(res.status, 400);
  assert.equal((await json(res)).error, 'FEED_INVALID_INPUT');
});

test('персистентность: projectId переживает перезапуск; мусорный projectId в файле → fail-closed', async () => {
  const dir = tmp();
  await start(persistentUserFeeds(dir, { now: () => 7 }));
  await post('/sessions', { id: 'p1', title: 'P1', projectId: 'proj-a' });
  await start(persistentUserFeeds(dir, { now: () => 7 })); // «перезапуск»
  const restored = await json(await get('/sessions?projectId=proj-a'));
  assert.deepEqual(restored.sessions.map((s: any) => s.id), ['p1']);
  assert.equal(restored.sessions[0].projectId, 'proj-a');
  // fail-closed разбор: повреждённый projectId отклоняется загрузкой
  assert.throws(() => parseFeedState({
    version: FEED_PERSIST_VERSION, userId: 'owner-1', seq: 0, events: [],
    sessions: [{ id: 'x', title: 'X', state: 'running', updatedAt: 1, projectId: '' }],
  }, 'owner-1'), /projectId/);
});
