import { test, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { SessionFeed } from './feed.ts';
import { startSessionServer, parseSince, type SessionServerHandle } from './server.ts';

let feed: SessionFeed;
let handle: SessionServerHandle;
let base: string;

beforeEach(async () => {
  feed = new SessionFeed({ now: () => 42 });
  handle = await startSessionServer({ feed, port: 0, host: '127.0.0.1' });
  base = `http://127.0.0.1:${handle.port}`;
});

afterEach(async () => {
  await handle.close();
});

// res.json() в DOM-типах — unknown; форма ответа проверяется ассертами ниже.
const json = (res: Response): Promise<any> => res.json() as Promise<any>;

const post = (path: string, body: unknown) =>
  fetch(base + path, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: typeof body === 'string' ? body : JSON.stringify(body),
  });

test('GET /health → 200 {status, service}', async () => {
  const res = await fetch(base + '/health');
  assert.equal(res.status, 200);
  assert.deepEqual(await json(res), { status: 'ok', service: 'sessions' });
});

test('GET /sessions: пустой фид → {sessions:[], seq:0}', async () => {
  const res = await fetch(base + '/sessions');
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
  const list = await json(await fetch(base + '/sessions'));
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
  const list = await json(await fetch(base + '/sessions'));
  assert.equal(list.sessions[0].state, 'running');
  const events = await json(await fetch(base + '/events?since=0'));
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
  const tail = await json(await fetch(base + '/events?since=1'));
  assert.deepEqual(tail.events.map((e: any) => e.seq), [2]);
  assert.equal(tail.seq, 2);
  const bad = await fetch(base + '/events?since=abc');
  assert.equal(bad.status, 400);
  assert.equal((await json(bad)).error, 'INVALID_SINCE');
  const neg = await fetch(base + '/events?since=-1');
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
  const nf = await fetch(base + '/нет');
  assert.equal(nf.status, 404);
  assert.equal((await json(nf)).error, 'NOT_FOUND');
  const m = await fetch(base + '/sessions/transition');
  assert.equal(m.status, 405);
});

test('тело-массив → 400 INVALID_INPUT (не объект)', async () => {
  const res = await post('/sessions', [1, 2, 3]);
  assert.equal(res.status, 400);
  assert.equal((await json(res)).error, 'INVALID_INPUT');
});
