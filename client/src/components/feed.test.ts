import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseFeedSnapshot, pollFeed, mergeFeedSessions, type FeedFetcher, type FeedResponse } from './feed.ts';
import type { SessionInfo } from './attention.ts';

const s = (id: string, state: SessionInfo['state'], title = `Сессия ${id}`): SessionInfo => ({ id, title, state });

function fetcherOf(result: { ok?: boolean; status?: number; body?: unknown; throws?: boolean; badJson?: boolean }): FeedFetcher {
  return async () => {
    if (result.throws) throw new Error('network down');
    const res: FeedResponse = {
      ok: result.ok ?? true,
      status: result.status ?? 200,
      json: async () => {
        if (result.badJson) throw new SyntaxError('unexpected token');
        return result.body;
      },
    };
    return res;
  };
}

test('parseFeedSnapshot: валидный снимок { sessions, seq }', () => {
  const r = parseFeedSnapshot({ sessions: [{ id: 'a', title: 'А', state: 'unread' }], seq: 7 });
  assert.deepEqual(r.errors, []);
  assert.deepEqual(r.snapshot, { sessions: [{ id: 'a', title: 'А', state: 'unread' }], seq: 7 });
});

test('parseFeedSnapshot fail-closed: не объект, мусор в sessions, неверный seq', () => {
  assert.ok(parseFeedSnapshot(null).snapshot === null);
  assert.ok(parseFeedSnapshot([1, 2]).snapshot === null);
  const bad = parseFeedSnapshot({ sessions: [{ id: '', title: 'x', state: 'unread' }], seq: 1 });
  assert.ok(bad.snapshot === null);
  assert.ok(bad.errors.some((e) => e.includes('пустой id')));
  const badSeq = parseFeedSnapshot({ sessions: [], seq: -1 });
  assert.ok(badSeq.snapshot === null);
  assert.ok(badSeq.errors.some((e) => e.includes('seq')));
  const badSeq2 = parseFeedSnapshot({ sessions: [], seq: 'много' });
  assert.ok(badSeq2.snapshot === null);
});

test('pollFeed: ok → snapshot; сеть/не-200 → unreachable; мусор → invalid', async () => {
  const ok = await pollFeed('/api/sessions', fetcherOf({ body: { sessions: [{ id: 'a', title: 'А', state: 'running' }], seq: 3 } }));
  assert.deepEqual(ok, { ok: true, snapshot: { sessions: [{ id: 'a', title: 'А', state: 'running' }], seq: 3 } });

  const down = await pollFeed('/api/sessions', fetcherOf({ throws: true }));
  assert.deepEqual(down, { ok: false, reason: 'unreachable' });

  const e500 = await pollFeed('/api/sessions', fetcherOf({ ok: false, status: 500, body: {} }));
  assert.deepEqual(e500, { ok: false, reason: 'unreachable' });

  const badJson = await pollFeed('/api/sessions', fetcherOf({ badJson: true }));
  assert.deepEqual(badJson, { ok: false, reason: 'invalid' });

  const garbage = await pollFeed('/api/sessions', fetcherOf({ body: { sessions: 'не массив', seq: 1 } }));
  assert.deepEqual(garbage, { ok: false, reason: 'invalid' });
});

test('merge: фид авторитетен для state', () => {
  const local = [s('a', 'running'), s('b', 'unread')];
  const feed = [s('a', 'failed'), s('b', 'done')];
  assert.deepEqual(mergeFeedSessions(local, feed), [s('a', 'failed'), s('b', 'done')]);
});

test('merge: локальный read не перезаписывается фидовым unread (overlay прочтения)', () => {
  const local = [s('a', 'read')];
  const feed = [s('a', 'unread')];
  assert.deepEqual(mergeFeedSessions(local, feed), [s('a', 'read')]);
  // прочие локальные состояния фид перезаписывает
  assert.deepEqual(mergeFeedSessions([s('a', 'running')], [s('a', 'unread')]), [s('a', 'unread')]);
});

test('merge: локальные-only сохраняются (импорт), порядок детерминирован', () => {
  const local = [s('z', 'unread'), s('m', 'failed')];
  const feed = [s('a', 'running')];
  const merged = mergeFeedSessions(local, feed);
  assert.deepEqual(merged.map((x) => x.id), ['a', 'm', 'z']);
  assert.deepEqual(mergeFeedSessions(local, feed), merged); // идемпотентно
});

test('merge: вход не мутируется, дубликаты в фиде схлопываются', () => {
  const local = [s('a', 'running')];
  const feed = [s('a', 'failed'), s('a', 'unread')];
  const merged = mergeFeedSessions(local, feed);
  assert.deepEqual(merged, [s('a', 'failed')]);
  assert.deepEqual(local, [s('a', 'running')]);
  assert.deepEqual(feed.map((x) => x.state), ['failed', 'unread']);
});

test('merge: пустые входы', () => {
  assert.deepEqual(mergeFeedSessions([], []), []);
  assert.deepEqual(mergeFeedSessions([s('a', 'unread')], []), [s('a', 'unread')]);
  assert.deepEqual(mergeFeedSessions([], [s('a', 'unread')]), [s('a', 'unread')]);
});

test('W19-008: pollFeed с дефолтным транспортом шлёт credentials include (cookie-сессия доходит до фида)', async () => {
  const orig = globalThis.fetch;
  let captured: RequestInit | undefined;
  globalThis.fetch = (async (_u: string, init?: RequestInit) => {
    captured = init;
    return { ok: true, status: 200, json: async () => ({ sessions: [], seq: 0 }) } as unknown as Response;
  }) as typeof fetch;
  try {
    const r = await pollFeed('/api/sessions');
    assert.deepEqual(r, { ok: true, snapshot: { sessions: [], seq: 0 } });
  } finally {
    globalThis.fetch = orig;
  }
  assert.equal(captured?.credentials, 'include');
});
