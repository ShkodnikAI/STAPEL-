import { test } from 'node:test';
import assert from 'node:assert/strict';
import { QuotaTracker, MAX_AUTO_RESUME_MS } from './quota.ts';
import {
  QuotaPoller, QuotaResumeScheduler, parseQuotaReportJson,
  type QuotaPollEvent, type ResumeSchedulerEvent,
} from './quota-scheduler.ts';

const T0 = 1_700_000_000_000;

interface FakeClock {
  now: () => number;
  setTimer: (fn: () => void, ms: number) => unknown;
  clearTimer: (h: unknown) => void;
  advance: (ms: number) => void;
  size: () => number;
}

function fakeClock(start = T0): FakeClock {
  let now = start;
  let seq = 1;
  const timers = new Map<number, { fn: () => void; at: number }>();
  return {
    now: () => now,
    setTimer: (fn, ms) => {
      const id = seq++;
      timers.set(id, { fn, at: now + ms });
      return id;
    },
    clearTimer: (h) => {
      timers.delete(h as number);
    },
    advance: (ms) => {
      now += ms;
      const due = [...timers.entries()].filter(([, t]) => t.at <= now).sort((a, b) => a[1].at - b[1].at);
      for (const [id, t] of due) {
        timers.delete(id);
        t.fn();
      }
    },
    size: () => timers.size,
  };
}

const flush = () => new Promise<void>((r) => setImmediate(r));

function jsonResponse(status: number, body: unknown): Response {
  return new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });
}

// --- parse --------------------------------------------------------------------

test('parse: валидный subscription-отчёт с remainingPercent', () => {
  const r = parseQuotaReportJson('p1', { billing: 'subscription', windows: [{ remainingPercent: 40, resetsAt: T0 + 3600_000, durationSec: 3600 }] }, T0);
  assert.ok(r);
  assert.equal(r.provider, 'p1');
  assert.equal(r.billing, 'subscription');
  assert.equal(r.windows[0].remainingPercent, 40);
});

test('parse: used/limit превращаются в остатокwindowRemainingPercent-ом', () => {
  const r = parseQuotaReportJson('p1', { billing: 'usage', windows: [{ used: 25, limit: 100 }] }, T0);
  assert.ok(r);
  assert.equal(r.windows[0].used, 25);
  assert.equal(r.windows[0].limit, 100);
});

test('parse: мусор отклоняется (billing/windows/типы полей)', () => {
  assert.equal(parseQuotaReportJson('p', null, T0), null);
  assert.equal(parseQuotaReportJson('p', { billing: 'free' }, T0), null);
  assert.equal(parseQuotaReportJson('p', { billing: 'usage', windows: {} }, T0), null);
  assert.equal(parseQuotaReportJson('p', { billing: 'usage', windows: [{ remainingPercent: 'много' }] }, T0), null);
});

// --- QuotaPoller ---------------------------------------------------------------

test('поллинг: 200 с валидным отчётом → QuotaTracker.set из реального ответа', async () => {
  const tracker = new QuotaTracker();
  const events: QuotaPollEvent[] = [];
  let calls = 0;
  const poller = new QuotaPoller({
    tracker,
    targets: [{ provider: 'p1', url: 'https://q.example/p1' }],
    intervalMs: 1000,
    fetchImpl: (async () => {
      calls++;
      return jsonResponse(200, { billing: 'subscription', windows: [{ remainingPercent: 77 }] });
    }) as typeof fetch,
    onEvent: (e) => events.push(e),
  });
  const s = await poller.pollOnce();
  assert.deepEqual(s.ok, ['p1']);
  assert.equal(calls, 1);
  assert.equal(tracker.get('p1')?.windows[0].remainingPercent, 77);
  assert.deepEqual(events, [{ type: 'quota_poll_ok', provider: 'p1' }]);
});

test('поллинг: HTTP 500 и сетевая авария квоту НЕ меняют (семантика W13-002)', async () => {
  const tracker = new QuotaTracker();
  tracker.set({ provider: 'p1', billing: 'subscription', windows: [{ remainingPercent: 50 }] });
  const events: QuotaPollEvent[] = [];
  const poller = new QuotaPoller({
    tracker,
    targets: [
      { provider: 'p1', url: 'https://q.example/500' },
      { provider: 'p2', url: 'https://q.example/net' },
    ],
    intervalMs: 1000,
    fetchImpl: (async (url: string | URL | Request) => {
      if (String(url).includes('/500')) return jsonResponse(500, {});
      throw new Error('ECONNREFUSED');
    }) as typeof fetch,
    onEvent: (e) => events.push(e),
  });
  const s = await poller.pollOnce();
  assert.equal(s.ok.length, 0);
  assert.equal(s.errors.length, 2);
  assert.equal(tracker.get('p1')?.windows[0].remainingPercent, 50); // прежний отчёт цел
  assert.equal(tracker.get('p2'), undefined);
  assert.deepEqual(events.map((e) => e.type), ['quota_poll_error', 'quota_poll_error']);
});

test('поллинг: секрет по имени переменной; нет ключа → SECRET_MISSING без запроса', async () => {
  const tracker = new QuotaTracker();
  let calls = 0;
  const events: QuotaPollEvent[] = [];
  const poller = new QuotaPoller({
    tracker,
    targets: [{ provider: 'p1', url: 'https://q.example/p1', apiKeyEnv: 'P1_QUOTA_KEY' }],
    intervalMs: 1000,
    env: {},
    fetchImpl: (async () => {
      calls++;
      return jsonResponse(200, {});
    }) as typeof fetch,
    onEvent: (e) => events.push(e),
  });
  const s = await poller.pollOnce();
  assert.equal(calls, 0);
  assert.match(s.errors[0].reason, /SECRET_MISSING/);
  assert.equal(tracker.get('p1'), undefined);
});

test('поллинг: неparsable payload → quota_poll_rejected, tracker цел', async () => {
  const tracker = new QuotaTracker();
  const events: QuotaPollEvent[] = [];
  const poller = new QuotaPoller({
    tracker,
    targets: [{ provider: 'p1', url: 'https://q.example/p1' }],
    intervalMs: 1000,
    fetchImpl: (async () => jsonResponse(200, { billing: 'unknown', windows: [] })) as typeof fetch,
    onEvent: (e) => events.push(e),
  });
  await poller.pollOnce();
  assert.deepEqual(events, [{ type: 'quota_poll_rejected', provider: 'p1', reason: 'unparsable quota payload (квота не меняется)' }]);
  assert.equal(tracker.get('p1'), undefined);
});

test('поллинг: opt-in старт/стоп периода на инъектированных таймерах', async () => {
  const clock = fakeClock();
  const tracker = new QuotaTracker();
  let calls = 0;
  const poller = new QuotaPoller({
    tracker,
    targets: [{ provider: 'p1', url: 'https://q.example/p1' }],
    intervalMs: 5000,
    now: clock.now,
    setTimer: clock.setTimer,
    clearTimer: clock.clearTimer,
    fetchImpl: (async () => {
      calls++;
      return jsonResponse(200, { billing: 'usage', windows: [{ used: 1, limit: 10 }] });
    }) as typeof fetch,
  });
  assert.equal(poller.running(), false);
  clock.advance(60_000); // без start таймеров нет — опросов нет
  await flush();
  assert.equal(calls, 0);
  poller.start();
  poller.start(); // повторный start — no-op
  assert.equal(clock.size(), 1);
  clock.advance(5000);
  await flush();
  assert.equal(calls, 1);
  clock.advance(5000);
  await flush();
  assert.equal(calls, 2);
  poller.stop();
  clock.advance(60_000);
  await flush();
  assert.equal(calls, 2);
  assert.equal(poller.running(), false);
});

// --- QuotaResumeScheduler ------------------------------------------------------

function exhaustedSubscription(resetsAt: number) {
  return { provider: 'p1', billing: 'subscription' as const, windows: [{ remainingPercent: 0, resetsAt }] };
}

test('планировщик: исчерпанная подписка со сбросом через час → реальный таймер и resume', () => {
  const clock = fakeClock();
  const fired: string[] = [];
  const events: ResumeSchedulerEvent[] = [];
  const sched = new QuotaResumeScheduler({
    now: clock.now,
    setTimer: clock.setTimer,
    clearTimer: clock.clearTimer,
    onResume: (p) => fired.push(p),
    onEvent: (e) => events.push(e),
  });
  const resumeAt = sched.schedule(exhaustedSubscription(T0 + 3_600_000));
  assert.equal(resumeAt, T0 + 3_600_000 + 60_000); // + grace W13-002
  assert.deepEqual(sched.pendingResumes(), [{ provider: 'p1', resumeAt }]);
  clock.advance(3_600_000 + 59_000);
  assert.deepEqual(fired, []);
  clock.advance(2_000);
  assert.deepEqual(fired, ['p1']);
  assert.deepEqual(sched.pendingResumes(), []);
  assert.deepEqual(events.map((e) => e.type), ['quota_resume_scheduled', 'quota_resume_fired']);
});

test('планировщик: отмена до срабатывания — resume не происходит', () => {
  const clock = fakeClock();
  const fired: string[] = [];
  const events: ResumeSchedulerEvent[] = [];
  const sched = new QuotaResumeScheduler({
    now: clock.now, setTimer: clock.setTimer, clearTimer: clock.clearTimer,
    onResume: (p) => fired.push(p), onEvent: (e) => events.push(e),
  });
  sched.schedule(exhaustedSubscription(T0 + 3_600_000));
  assert.equal(sched.cancel('p1'), true);
  assert.equal(sched.cancel('p1'), false);
  clock.advance(MAX_AUTO_RESUME_MS);
  assert.deepEqual(fired, []);
  assert.ok(events.some((e) => e.type === 'quota_resume_cancelled'));
});

test('планировщик: сброс дальше 16 ч и usage-биллинг → отказ без таймера', () => {
  const clock = fakeClock();
  const events: ResumeSchedulerEvent[] = [];
  const sched = new QuotaResumeScheduler({
    now: clock.now, setTimer: clock.setTimer, clearTimer: clock.clearTimer,
    onEvent: (e) => events.push(e),
  });
  assert.equal(sched.schedule(exhaustedSubscription(T0 + 17 * 3_600_000)), undefined);
  assert.equal(sched.schedule({ provider: 'p2', billing: 'usage', windows: [{ remainingPercent: 0, resetsAt: T0 + 3_600_000 }] }), undefined);
  assert.equal(clock.size(), 0);
  assert.equal(events.filter((e) => e.type === 'quota_resume_rejected').length, 2);
});

test('планировщик: повторный schedule заменяет прежний таймер (resume один раз)', () => {
  const clock = fakeClock();
  const fired: string[] = [];
  const sched = new QuotaResumeScheduler({
    now: clock.now, setTimer: clock.setTimer, clearTimer: clock.clearTimer,
    onResume: (p) => fired.push(p),
  });
  sched.schedule(exhaustedSubscription(T0 + 3_600_000));
  sched.schedule(exhaustedSubscription(T0 + 7_200_000));
  assert.equal(sched.pendingResumes().length, 1);
  clock.advance(7_200_000 + 60_000);
  assert.deepEqual(fired, ['p1']);
  clock.advance(7_200_000);
  assert.deepEqual(fired, ['p1']);
});

test('планировщик: cancelAll снимает всё', () => {
  const clock = fakeClock();
  const sched = new QuotaResumeScheduler({ now: clock.now, setTimer: clock.setTimer, clearTimer: clock.clearTimer });
  sched.schedule(exhaustedSubscription(T0 + 3_600_000));
  sched.schedule({ provider: 'p2', billing: 'subscription', windows: [{ remainingPercent: 0, resetsAt: T0 + 1_800_000 }] });
  assert.equal(sched.pendingResumes().length, 2);
  sched.cancelAll();
  assert.equal(sched.pendingResumes().length, 0);
  assert.equal(clock.size(), 0);
});
