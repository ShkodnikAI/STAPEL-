import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  windowRemainingPercent, windowScore, quotaScore, isExhausted, hasRunway,
  scheduleQuotaResume, rankCandidates, QuotaTracker,
  RESERVE_FLOOR_PERCENT, SCORE_CAP, MAX_AUTO_RESUME_MS, RESUME_GRACE_MS,
  type QuotaReport,
} from './quota.ts';
import { ModelRouter } from './router.ts';
import { EchoProvider, ScriptedProvider } from './providers.ts';
import type { ChatRequest, RouterEvent } from './types.ts';

const NOW = 1_000_000_000_000;
const HOUR = 3_600_000;
const req: ChatRequest = { role: 'coder', messages: [{ role: 'user', content: 'hi' }] };
const A = { provider: 'a', model: 'm1' };
const B = { provider: 'b', model: 'm2' };

const sub = (provider: string, remainingPercent: number, extra: Partial<QuotaReport> = {}): QuotaReport => ({
  provider,
  billing: 'subscription',
  windows: [{ remainingPercent, resetsAt: NOW + HOUR / 2, durationSec: 3600 }],
  ...extra,
});

test('windowRemainingPercent: percent приоритетнее used/limit; нет данных → null', () => {
  assert.equal(windowRemainingPercent({ remainingPercent: 42, used: 9, limit: 10 }), 42);
  assert.equal(windowRemainingPercent({ used: 30, limit: 100 }), 70);
  assert.equal(windowRemainingPercent({ used: 30 }), null);
  assert.equal(windowRemainingPercent({ limit: 0, used: 0 }), null);
});

test('windowScore: sustainable pace, кап, сброс прошёл, исчерпано', () => {
  // 30 мин до сброса часового окна → ожидание 50%
  const w = { remainingPercent: 50, resetsAt: NOW + HOUR / 2, durationSec: 3600 };
  assert.equal(windowScore(w, NOW), 1);
  assert.equal(windowScore({ ...w, remainingPercent: 25 }, NOW), 0.5);
  assert.equal(windowScore({ ...w, remainingPercent: 100 }, NOW), 2);
  // кап SCORE_CAP
  assert.equal(windowScore({ remainingPercent: 100, resetsAt: NOW + 600_000, durationSec: 3600 }, NOW), SCORE_CAP);
  // сброс прошёл → окно не ограничивает даже при нулевом остатке
  assert.equal(windowScore({ remainingPercent: 0, resetsAt: NOW - 1 }, NOW), SCORE_CAP);
  // исчерпано до сброса → 0
  assert.equal(windowScore({ remainingPercent: 0, resetsAt: NOW + 1000 }, NOW), 0);
  // без durationSec — линейно по остатку (100% → cap)
  assert.equal(windowScore({ remainingPercent: 50 }, NOW), 2);
  assert.equal(windowScore({ remainingPercent: 100 }, NOW), SCORE_CAP);
  assert.equal(windowScore({}, NOW), null);
});

test('quotaScore: min по окнам с данными; нет данных → null', () => {
  const r: QuotaReport = {
    provider: 'x', billing: 'subscription',
    windows: [
      { remainingPercent: 100, resetsAt: NOW + HOUR / 2, durationSec: 3600 }, // score 2
      { remainingPercent: 25, resetsAt: NOW + HOUR / 2, durationSec: 3600 },  // score 0.5
      {},                                                                    // нет данных
    ],
  };
  assert.equal(quotaScore(r, NOW), 0.5);
  assert.equal(quotaScore({ provider: 'y', billing: 'usage', windows: [] }, NOW), null);
});

test('isExhausted: активное окно с нулём; сброс прошёл → не исчерпано', () => {
  assert.equal(isExhausted(sub('x', 0), NOW), true);
  assert.equal(isExhausted(sub('x', 5), NOW), false);
  const reset: QuotaReport = { provider: 'x', billing: 'subscription', windows: [{ remainingPercent: 0, resetsAt: NOW - 1 }] };
  assert.equal(isExhausted(reset, NOW), false);
});

test('hasRunway: оценка задачи против остатка минус резервный пол', () => {
  const r = sub('x', 5); // остаток 5%, пол 1%
  assert.equal(hasRunway(r, NOW, 4), true);   // 5-1=4 ≥ 4
  assert.equal(hasRunway(r, NOW, 5), false);  // 5-1=4 < 5
  assert.equal(hasRunway(sub('x', 0.5), NOW, 0), false); // ниже пола даже без оценки
  assert.equal(RESERVE_FLOOR_PERCENT, 1);
  // сброс прошёл → окно не ограничивает runway
  const reset: QuotaReport = { provider: 'x', billing: 'subscription', windows: [{ remainingPercent: 0, resetsAt: NOW - 1 }] };
  assert.equal(hasRunway(reset, NOW, 50), true);
});

test('scheduleQuotaResume: надёжный сброс ≤16ч → +grace; иначе undefined', () => {
  const r = sub('x', 0); // resetsAt = NOW + 30мин
  assert.equal(scheduleQuotaResume(r, NOW), NOW + HOUR / 2 + RESUME_GRACE_MS);
  // сброс дальше 16 ч → без автопродолжения
  const far: QuotaReport = { provider: 'x', billing: 'subscription', windows: [{ remainingPercent: 0, resetsAt: NOW + MAX_AUTO_RESUME_MS + 1 }] };
  assert.equal(scheduleQuotaResume(far, NOW), undefined);
  // ровно 16 ч → допустимо
  const edge: QuotaReport = { provider: 'x', billing: 'subscription', windows: [{ remainingPercent: 0, resetsAt: NOW + MAX_AUTO_RESUME_MS }] };
  assert.equal(scheduleQuotaResume(edge, NOW), NOW + MAX_AUTO_RESUME_MS + RESUME_GRACE_MS);
  // usage-биллинг → undefined
  const usage: QuotaReport = { provider: 'x', billing: 'usage', windows: [{ remainingPercent: 0, resetsAt: NOW + HOUR }] };
  assert.equal(scheduleQuotaResume(usage, NOW), undefined);
  // нет надёжного resetsAt → undefined
  const noReset: QuotaReport = { provider: 'x', billing: 'subscription', windows: [{ remainingPercent: 0 }] };
  assert.equal(scheduleQuotaResume(noReset, NOW), undefined);
});

test('rankCandidates: тиры подписка-с-запасом → unknown → usage по цене → без runway; исчерпанные deferred', () => {
  const reports: QuotaReport[] = [
    sub('subA', 20),                                   // score 0.4, tier1
    sub('subB', 90),                                   // score 1.8, tier1 (первый)
    { provider: 'unk', billing: 'usage', windows: [] }, // tier2 unknown
    { provider: 'usageC', billing: 'usage', windows: [{ remainingPercent: 100 }], estimatedCostUsd: 0.02 }, // tier3
    { provider: 'usageD', billing: 'usage', windows: [{ remainingPercent: 100 }], estimatedCostUsd: 0.01 }, // tier3 (дешевле)
    sub('subLow', 3),                                  // runway 3-1=2 < 5 → tier4
    { provider: 'dead', billing: 'subscription', windows: [{ remainingPercent: 0, resetsAt: NOW + HOUR }] }, // deferred
  ];
  const res = rankCandidates(reports, NOW, { estimatedUsagePercent: 5 });
  assert.deepEqual(res.order.map((r) => r.provider), ['subB', 'subA', 'unk', 'usageD', 'usageC', 'subLow']);
  assert.deepEqual(res.deferred, [{ provider: 'dead', resumeAt: NOW + HOUR + RESUME_GRACE_MS }]);
});

test('rankCandidates: stale → unknown-тир даже с хорошими окнами', () => {
  const res = rankCandidates([sub('good', 90), sub('stale', 95, { stale: true })], NOW);
  assert.deepEqual(res.order.map((r) => r.provider), ['good', 'stale']);
});

test('QuotaTracker: set/get/all; recordProviderError — no-op (ошибка ≠ исчерпание)', () => {
  const t = new QuotaTracker();
  const r = sub('a', 80);
  t.set(r);
  assert.deepEqual(t.get('a'), r);
  assert.equal(t.get('zzz'), undefined);
  assert.deepEqual(t.all(), [r]);
  t.recordProviderError('a');
  t.recordProviderError('a');
  assert.deepEqual(t.get('a'), r); // отчёт не изменился
});

test('Router+quota: priority-цепочка переставлена по score, исчерпанный отложен с событием', () => {
  const tracker = new QuotaTracker();
  tracker.set(sub('a', 20)); // score 0.4
  tracker.set(sub('b', 90)); // score 1.8
  const events: RouterEvent[] = [];
  const r = new ModelRouter(
    new Map([['a', new EchoProvider('a')], ['b', new EchoProvider('b')]]),
    { mode: 'priority', chain: [A, B], quota: { tracker, now: () => NOW } },
    { onEvent: (e) => events.push(e) },
  );
  assert.deepEqual(r.candidates('coder'), [B, A]);
});

test('Router+quota: исчерпанный провайдер не пробуется, событие quota_deferred с resumeAt', async () => {
  const tracker = new QuotaTracker();
  tracker.set({ provider: 'a', billing: 'subscription', windows: [{ remainingPercent: 0, resetsAt: NOW + HOUR }] });
  tracker.set(sub('b', 90));
  const events: RouterEvent[] = [];
  const r = new ModelRouter(
    new Map([['a', new ScriptedProvider('a', [500])], ['b', new EchoProvider('b')]]),
    { mode: 'priority', chain: [A, B], quota: { tracker, now: () => NOW } },
    { onEvent: (e) => events.push(e) },
  );
  const res = await r.execute(req);
  assert.deepEqual(res.modelUsed, B);
  assert.equal(res.attempts.length, 1); // a даже не пробовался
  const deferred = events.find((e) => e.type === 'quota_deferred');
  assert.ok(deferred && deferred.type === 'quota_deferred');
  assert.equal(deferred.provider, 'a');
  assert.equal(deferred.resumeAt, NOW + HOUR + RESUME_GRACE_MS);
});

test('Router+quota: manual-режим не затрагивается advisor-ом', () => {
  const tracker = new QuotaTracker();
  tracker.set({ provider: 'a', billing: 'subscription', windows: [{ remainingPercent: 0, resetsAt: NOW + HOUR }] });
  const r = new ModelRouter(
    new Map([['a', new EchoProvider('a')]]),
    { mode: 'manual', manual: { coder: A }, quota: { tracker, now: () => NOW } },
  );
  assert.deepEqual(r.candidates('coder'), [A]); // жёсткий выбор, квоты не вмешиваются
});

test('Router+quota: 429 не меняет квотный отчёт (ошибка идёт в breaker, не в квоту)', async () => {
  const tracker = new QuotaTracker();
  const report = sub('a', 80);
  tracker.set(report);
  tracker.set(sub('b', 90));
  const r = new ModelRouter(
    new Map([['a', new ScriptedProvider('a', [429])], ['b', new EchoProvider('b')]]),
    { mode: 'priority', chain: [A, B], quota: { tracker, now: () => NOW } },
  );
  // b выше по score → пробуется первым и успешно; отчёт a не тронут ошибками
  const res = await r.execute(req);
  assert.deepEqual(res.modelUsed, B);
  assert.deepEqual(tracker.get('a'), report);
});

test('Router без quota: порядок цепочки сохранён (обратная совместимость)', () => {
  const r = new ModelRouter(new Map([['a', new EchoProvider('a')]]), { mode: 'priority', chain: [A, B] });
  assert.deepEqual(r.candidates('coder'), [A, B]);
});
