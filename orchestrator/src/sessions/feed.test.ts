import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  SessionFeed, FeedInputError, SessionNotFoundError, ReadNotUnreadError,
  routerFeedBridge, SESSION_STATES, ROUTER_EVENT_TYPES, FEED_EVENT_KINDS,
} from './feed.ts';
import { ModelRouter } from '../router/router.ts';
import { ProviderError, type Provider, type ChatResponse } from '../router/types.ts';

function clock(start = 1000): { now: () => number; advance: (ms: number) => void } {
  let t = start;
  return { now: () => t, advance: (ms) => { t += ms; } };
}

test('upsert + snapshot: детерминированная сортировка по id, копии записей', () => {
  const c = clock();
  const feed = new SessionFeed({ now: c.now });
  feed.upsert({ id: 'b-session', title: 'Б' });
  feed.upsert({ id: 'a-session', title: 'А', state: 'needs-input' });
  const snap = feed.snapshot();
  assert.deepEqual(snap.map((s) => s.id), ['a-session', 'b-session']);
  assert.equal(snap[0].state, 'needs-input');
  assert.equal(snap[1].state, 'running'); // state по умолчанию
  assert.equal(snap[1].updatedAt, 1000);
  snap[1].title = 'МУСОР';
  assert.equal(feed.snapshot()[1].title, 'Б'); // snapshot — копия
});

test('upsert fail-closed: пустой id/title, неизвестное состояние → FeedInputError с причинами', () => {
  const feed = new SessionFeed();
  assert.throws(() => feed.upsert({ id: '', title: 'x' }), (e: unknown) => e instanceof FeedInputError && e.reasons.length === 1);
  assert.throws(() => feed.upsert({ id: 's', title: '  ' }), (e: unknown) => e instanceof FeedInputError);
  assert.throws(
    () => feed.upsert({ id: 's', title: 'x', state: 'взломано' }),
    (e: unknown) => e instanceof FeedInputError && e.code === 'FEED_INVALID_INPUT',
  );
  assert.equal(feed.size, 0); // ничего не зарегистрировано
});

test('transition: запись события from→to, updatedAt по инъектированным часам', () => {
  const c = clock();
  const feed = new SessionFeed({ now: c.now });
  feed.upsert({ id: 's1', title: 'Сессия' });
  c.advance(500);
  const next = feed.transition('s1', 'unread');
  assert.equal(next.state, 'unread');
  assert.equal(next.updatedAt, 1500);
  const ev = feed.eventsSince(0);
  assert.equal(ev.length, 2); // upsert + transition
  assert.deepEqual(ev[1].detail, { from: 'running', to: 'unread' });
  assert.equal(ev[1].kind, 'transition');
});

test('transition в read: только из unread (семантика markRead); иначе ReadNotUnreadError', () => {
  const feed = new SessionFeed();
  feed.upsert({ id: 's1', title: 'Сессия' });
  assert.throws(() => feed.transition('s1', 'read'), (e: unknown) => e instanceof ReadNotUnreadError && e.code === 'FEED_READ_NOT_UNREAD');
  feed.transition('s1', 'unread');
  const read = feed.transition('s1', 'read');
  assert.equal(read.state, 'read');
  const ev = feed.eventsSince(0).at(-1)!;
  assert.equal(ev.kind, 'read');
});

test('неизвестная сессия → SessionNotFoundError (transition/markFailed/applyRouterEvent)', () => {
  const feed = new SessionFeed();
  assert.throws(() => feed.transition('нет', 'failed'), (e: unknown) => e instanceof SessionNotFoundError && e.code === 'FEED_SESSION_NOT_FOUND');
  assert.throws(() => feed.markFailed('нет'), SessionNotFoundError);
  assert.throws(() => feed.applyRouterEvent('нет', { type: 'provider_recovered', provider: 'p' }), SessionNotFoundError);
});

test('applyRouterEvent: все 5 типов RouterEvent пишутся, состояние НЕ меняется', () => {
  const feed = new SessionFeed();
  feed.upsert({ id: 's1', title: 'Сессия' });
  feed.applyRouterEvent('s1', { type: 'fallback_used', from: { provider: 'a', model: 'm1' }, to: { provider: 'b', model: 'm2' }, reason: '429' });
  feed.applyRouterEvent('s1', { type: 'provider_unavailable', provider: 'a', reason: '503' });
  feed.applyRouterEvent('s1', { type: 'provider_recovered', provider: 'a' });
  feed.applyRouterEvent('s1', { type: 'attempt_skipped', provider: 'a', reason: 'circuit_open' });
  feed.applyRouterEvent('s1', { type: 'quota_deferred', provider: 'a', resumeAt: 42 });
  assert.equal(feed.snapshot()[0].state, 'running');
  const routers = feed.eventsSince(0).filter((e) => e.kind === 'router');
  assert.equal(routers.length, 5);
  assert.deepEqual(routers.map((e) => e.detail?.type), [...ROUTER_EVENT_TYPES]);
  assert.equal(routers[4].detail?.resumeAt, 42);
});

test('applyRouterEvent fail-closed: неизвестный тип → FeedInputError', () => {
  const feed = new SessionFeed();
  feed.upsert({ id: 's1', title: 'Сессия' });
  assert.throws(
    () => feed.applyRouterEvent('s1', { type: 'взломано' } as never),
    (e: unknown) => e instanceof FeedInputError && /неизвестный тип RouterEvent/.test(e.message),
  );
  assert.equal(feed.currentSeq, 1); // событие не записано
});

test('markFailed/markNeedsInput: состояние + событие с detail', () => {
  const feed = new SessionFeed();
  feed.upsert({ id: 's1', title: 'Сессия' });
  const failed = feed.markFailed('s1', 'ROUTER_EXHAUSTED');
  assert.equal(failed.state, 'failed');
  const input = feed.markNeedsInput('s1', 'Какая схема?');
  assert.equal(input.state, 'needs-input');
  const kinds = feed.eventsSince(0).map((e) => e.kind);
  assert.deepEqual(kinds, ['upsert', 'failed', 'needs-input']);
  assert.deepEqual(feed.eventsSince(1).at(-1)!.detail, { from: 'failed', question: 'Какая схема?' });
});

test('журнал: монотонный seq, cap вытесняет старые, seq не сбрасывается, eventsSince фильтрует', () => {
  const feed = new SessionFeed({ cap: 3 });
  feed.upsert({ id: 's1', title: 'Сессия' }); // seq 1
  feed.transition('s1', 'unread');            // seq 2
  feed.transition('s1', 'read');              // seq 3
  feed.markFailed('s1', 'x');                 // seq 4 → seq 1 вытеснен
  assert.equal(feed.currentSeq, 4);
  const all = feed.eventsSince(0);
  assert.deepEqual(all.map((e) => e.seq), [2, 3, 4]);
  assert.deepEqual(feed.eventsSince(3).map((e) => e.seq), [4]);
  assert.deepEqual(feed.eventsSince(99), []);
  const copy = feed.eventsSince(0);
  copy[0].sessionId = 'МУСОР';
  assert.equal(feed.eventsSince(0)[0].sessionId, 's1'); // копии
});

test('routerFeedBridge: onEvent игнорирует NOT_FOUND, onExhausted → failed', () => {
  const feed = new SessionFeed();
  const orphan = routerFeedBridge(feed, 'нет-такой');
  orphan.onEvent({ type: 'provider_recovered', provider: 'p' }); // не бросает
  orphan.onExhausted(new Error('ROUTER_EXHAUSTED'));             // не бросает
  assert.equal(feed.size, 0);

  feed.upsert({ id: 's1', title: 'Сессия' });
  const bridge = routerFeedBridge(feed, 's1');
  bridge.onEvent({ type: 'provider_unavailable', provider: 'a', reason: '503' });
  assert.equal(feed.snapshot()[0].state, 'running');
  bridge.onExhausted(new Error('ROUTER_EXHAUSTED: all providers failed'));
  assert.equal(feed.snapshot()[0].state, 'failed');
  assert.match(String(feed.eventsSince(0).at(-1)!.detail?.reason), /ROUTER_EXHAUSTED/);
});

test('интеграция: реальный ModelRouter через мост пишет fallback_used в фид', async () => {
  const feed = new SessionFeed();
  feed.upsert({ id: 'build', title: 'Сборка сайта' });
  const bridge = routerFeedBridge(feed, 'build');
  const failing: Provider = {
    name: 'failing',
    chat: async () => { throw new ProviderError('rate limited', 429, 'failing'); },
  };
  const ok: Provider = {
    name: 'ok',
    chat: async (): Promise<ChatResponse> => ({ text: 'готово', inputTokens: 1, outputTokens: 2 }),
  };
  const router = new ModelRouter(
    new Map([['failing', failing], ['ok', ok]]),
    { mode: 'priority', chain: [{ provider: 'failing', model: 'm1' }, { provider: 'ok', model: 'm2' }] },
    { onEvent: bridge.onEvent },
  );
  const res = await router.execute({ role: 'coder', messages: [] });
  assert.equal(res.modelUsed.provider, 'ok');
  const routers = feed.eventsSince(0).filter((e) => e.kind === 'router');
  assert.deepEqual(routers.map((e) => e.detail?.type), ['fallback_used']);
  assert.equal(feed.snapshot()[0].state, 'running'); // failover не роняет сессию
});

test('интеграция: exhausted-цепочка → onExhausted → failed в фиде', async () => {
  const feed = new SessionFeed();
  feed.upsert({ id: 'build', title: 'Сборка сайта' });
  const bridge = routerFeedBridge(feed, 'build');
  const failing: Provider = {
    name: 'failing',
    chat: async () => { throw new ProviderError('boom', 500, 'failing'); },
  };
  const router = new ModelRouter(
    new Map([['failing', failing]]),
    { mode: 'priority', chain: [{ provider: 'failing', model: 'm1' }] },
    { onEvent: bridge.onEvent },
  );
  try {
    await router.execute({ role: 'coder', messages: [] });
    assert.fail('ожидался RouterExhaustedError');
  } catch (e) {
    bridge.onExhausted(e);
  }
  assert.equal(feed.snapshot()[0].state, 'failed');
});

test('контракт состояний совпадает с L1 attention.ts', () => {
  assert.deepEqual([...SESSION_STATES], ['running', 'failed', 'unreachable', 'needs-input', 'unread', 'read', 'done']);
});

// ---- W18-004: restore/exportState (аддитивно; in-memory дефолт не меняется) ----

test('restore: засев сессий и событий; snapshot детерминирован; eventsSince работает', () => {
  const feed = new SessionFeed({
    now: () => 100,
    restore: {
      sessions: [
        { id: 'b', title: 'Б', state: 'unread', updatedAt: 1 },
        { id: 'a', title: 'А', state: 'running', updatedAt: 2 },
      ],
      events: [
        { seq: 1, at: 1, sessionId: 'b', kind: 'upsert' },
        { seq: 2, at: 2, sessionId: 'a', kind: 'upsert' },
      ],
      seq: 2,
    },
  });
  assert.deepEqual(feed.snapshot().map((s) => s.id), ['a', 'b']);
  assert.equal(feed.currentSeq, 2);
  assert.equal(feed.size, 2);
  assert.deepEqual(feed.eventsSince(1).map((e) => e.seq), [2]);
  const next = feed.upsert({ id: 'c', title: 'В' });
  assert.equal(next.updatedAt, 100);
  assert.equal(feed.currentSeq, 3); // seq продолжается, не сбрасывается
});

test('restore: вход копируется — мутация переданных массивов не влияет на фид', () => {
  const sessions = [{ id: 's1', title: 'Первая', state: 'running' as const, updatedAt: 1 }];
  const events = [{ seq: 1, at: 1, sessionId: 's1', kind: 'upsert' as const, detail: { title: 'Первая' } }];
  const feed = new SessionFeed({ restore: { sessions, events, seq: 1 } });
  sessions[0].title = 'МУСОР';
  events[0].sessionId = 'МУСОР';
  (events[0].detail as Record<string, unknown>).title = 'МУСОР';
  assert.equal(feed.snapshot()[0].title, 'Первая');
  assert.equal(feed.eventsSince(0)[0].sessionId, 's1');
  assert.equal((feed.eventsSince(0)[0].detail as Record<string, unknown>).title, 'Первая');
});

test('FEED_EVENT_KINDS: закрытый набор из 6 видов (контракт FeedEventKind)', () => {
  assert.deepEqual([...FEED_EVENT_KINDS], ['upsert', 'transition', 'read', 'router', 'failed', 'needs-input']);
});
