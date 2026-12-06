import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ModelRouter } from './router.ts';
import { EchoProvider, ScriptedProvider } from './providers.ts';
import { ProviderError, RouterExhaustedError, ManualMappingMissingError, type RouterEvent, type ChatRequest } from './types.ts';

const req: ChatRequest = { role: 'coder', messages: [{ role: 'user', content: 'hello world' }] };
const A = { provider: 'a', model: 'm1' };
const B = { provider: 'b', model: 'm2' };
const C = { provider: 'c', model: 'm3' };

test('manual: жёсткий выбор модели на роль', async () => {
  const r = new ModelRouter(new Map([['a', new EchoProvider('a')]]), { mode: 'manual', manual: { coder: A } });
  const res = await r.execute(req);
  assert.deepEqual(res.modelUsed, A);
});

test('manual: отсутствие маппинга → MANUAL_MAPPING_MISSING', async () => {
  const r = new ModelRouter(new Map(), { mode: 'manual', manual: {} });
  await assert.rejects(() => r.execute(req), (e: unknown) => e instanceof ManualMappingMissingError && e.code === 'MANUAL_MAPPING_MISSING');
});

test('priority: 429 → fallback на следующего, событие fallback_used', async () => {
  const events: RouterEvent[] = [];
  const r = new ModelRouter(
    new Map([['a', new ScriptedProvider('a', [429])], ['b', new EchoProvider('b')]]),
    { mode: 'priority', chain: [A, B] },
    { onEvent: (e) => events.push(e) },
  );
  const res = await r.execute(req);
  assert.deepEqual(res.modelUsed, B);
  assert.equal(res.attempts.length, 2);
  assert.equal(res.attempts[0].status, 429);
  assert.ok(res.attempts[1].inputTokens! > 0);
  assert.ok(events.some((e) => e.type === 'fallback_used'));
});

test('priority: 403, 503, timeout retryable; 400 — стоп immediately', async () => {
  for (const status of [403, 503, 'timeout'] as const) {
    const r = new ModelRouter(
      new Map([['a', new ScriptedProvider('a', [status])], ['b', new EchoProvider('b')]]),
      { mode: 'priority', chain: [A, B] },
    );
    const res = await r.execute(req);
    assert.deepEqual(res.modelUsed, B, `status ${status} must fallback`);
  }
  const r400 = new ModelRouter(
    new Map([['a', new ScriptedProvider('a', [400])], ['b', new EchoProvider('b')]]),
    { mode: 'priority', chain: [A, B] },
  );
  await assert.rejects(() => r400.execute(req), (e: unknown) => e instanceof ProviderError && e.status === 400);
});

test('circuit breaker: порог провалов открывает провайдера, попытки пропускаются', async () => {
  const events: RouterEvent[] = [];
  const providers = new Map([['a', new ScriptedProvider('a', [500, 500, 500, 500])], ['b', new EchoProvider('b')]]);
  const r = new ModelRouter(providers, { mode: 'priority', chain: [A, B], breaker: { failureThreshold: 2, cooldownMs: 1000 } }, { onEvent: (e) => events.push(e) });
  await r.execute(req); // a fail#1 -> b
  await r.execute(req); // a fail#2 -> open -> b
  const res3 = await r.execute(req); // a skipped (circuit_open) -> b
  assert.ok(res3.attempts.some((at) => at.skipped && at.model.provider === 'a'));
  assert.ok(events.some((e) => e.type === 'provider_unavailable'));
  assert.ok(events.some((e) => e.type === 'attempt_skipped'));
});

test('circuit breaker: cooldown → half-open → успех → provider_recovered', async () => {
  let now = 0;
  const events: RouterEvent[] = [];
  const providers = new Map([['a', new ScriptedProvider('a', [500, 500])], ['b', new EchoProvider('b')]]);
  const r = new ModelRouter(providers, { mode: 'priority', chain: [A, B], breaker: { failureThreshold: 2, cooldownMs: 1000, now: () => now } }, { onEvent: (e) => events.push(e) });
  await r.execute(req);
  await r.execute(req); // open
  now = 1500; // cooldown прошёл
  const res = await r.execute(req); // a half-open probe succeeds (script exhausted)
  assert.deepEqual(res.modelUsed, A);
  assert.ok(events.some((e) => e.type === 'provider_recovered'));
});

test('исчерпание цепочки → ROUTER_EXHAUSTED с журналом попыток', async () => {
  const r = new ModelRouter(
    new Map([['a', new ScriptedProvider('a', [500])], ['b', new ScriptedProvider('b', [500])], ['c', new ScriptedProvider('c', [500])]]),
    { mode: 'priority', chain: [A, B, C] },
  );
  await assert.rejects(() => r.execute(req), (e: unknown) => e instanceof RouterExhaustedError && e.code === 'ROUTER_EXHAUSTED' && e.attempts.length === 3);
});
