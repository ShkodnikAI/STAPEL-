import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { MarkdownMemory } from '../memory/markdown.ts';
import { BudgetLedger } from '../budget/ledger.ts';
import { WaveRunner, type RunnerEvent, type StepSpec } from './runner.ts';
import type { WaveTicket } from './planner.ts';

const T = (id: string, over: Partial<WaveTicket> = {}): WaveTicket => ({
  id, wave_id: 'W06_M5', status: 'PENDING', requires: [], ...over,
});
const setup = () => {
  const memory = new MarkdownMemory(mkdtempSync(join(tmpdir(), 'stapel-wave-')));
  const ledger = new BudgetLedger();
  const events: RunnerEvent[] = [];
  const runner = new WaveRunner({ memory, ledger, onEvent: (e) => events.push(e) });
  return { memory, ledger, events, runner };
};
const ok = (evidence: string): StepSpec => ({ run: async () => ({ evidence }) });

test('успех: DONE, журнал и CONTEXT обновлены после шага, событие step_done', async () => {
  const { memory, events, runner } = setup();
  const r = await runner.runWave('W06_M5', [T('W06-001')], new Map([['W06-001', ok('hash-1')]]));
  assert.equal(r.entries[0].status, 'DONE');
  assert.equal(r.entries[0].attempts, 1);
  assert.equal(r.entries[0].evidence, 'hash-1');
  assert.ok(memory.readJournal().includes('step W06-001 attempt 1: DONE'));
  assert.ok(memory.readContext().includes('наряд W06-001 завершён'));
  assert.ok(events.some((e) => e.type === 'step_done'));
});

test('отказ затем успех: attempts 2, события step_failed → step_done', async () => {
  const { events, runner } = setup();
  let calls = 0;
  const step: StepSpec = {
    run: async () => {
      calls += 1;
      if (calls === 1) throw new Error('временный отказ');
      return { evidence: 'hash-2' };
    },
  };
  const r = await runner.runWave('W06_M5', [T('W06-001')], new Map([['W06-001', step]]));
  assert.equal(r.entries[0].status, 'DONE');
  assert.equal(r.entries[0].attempts, 2);
  assert.equal(events.filter((e) => e.type === 'step_failed').length, 1);
});

test('анти-героизм: потолок попыток → PAUSED_ESCALATION + событие, без бесконечности', async () => {
  const { events, runner } = setup();
  const step: StepSpec = { run: async () => { throw new Error('всегда падает'); } };
  const r = await runner.runWave('W06_M5', [T('W06-001', { budget: { max_attempts: 2 } })], new Map([['W06-001', step]]));
  assert.equal(r.entries[0].status, 'PAUSED_ESCALATION');
  assert.equal(r.entries[0].attempts, 2);
  assert.ok(r.entries[0].reason!.startsWith('MAX_ATTEMPTS'));
  assert.ok(events.some((e) => e.type === 'paused_escalation'));
});

test('budget precheck: превышение токенов собственными попытками → пауза до следующей попытки', async () => {
  const { runner } = setup();
  const big: StepSpec = {
    run: async () => ({ evidence: 'e', model: { provider: 'openai', model: 'gpt-4o' }, inputTokens: 5000, outputTokens: 5000 }),
  };
  // бюджет в схеме наряда — per-ticket: лимит считается по попыткам самого наряда
  const order = [T('W06-001', { budget: { max_attempts: 3 } }), T('W06-002', { budget: { max_tokens: 100, max_attempts: 3 } })];
  const r = await runner.runWave('W06_M5', order, new Map([['W06-001', ok('e1')], ['W06-002', big]]));
  assert.equal(r.entries[0].status, 'DONE');
  assert.equal(r.entries[1].status, 'PAUSED_ESCALATION');
  assert.equal(r.entries[1].reason, 'BUDGET_max_tokens_POST_STEP');
  assert.equal(r.entries[1].attempts, 1);
  assert.equal(r.entries[1].evidence, 'e');
});

test('NO_STEP_SPEC → пауза+эскалация, не тихий пропуск', async () => {
  const { events, runner } = setup();
  const r = await runner.runWave('W06_M5', [T('W06-001')], new Map());
  assert.equal(r.entries[0].reason, 'NO_STEP_SPEC');
  assert.ok(events.some((e) => e.type === 'paused_escalation'));
});

test('totals волны накапливаются; порядок сохраняется', async () => {
  const { runner } = setup();
  const m = { provider: 'ollama', model: 'qwen2.5-coder:7b' };
  const step: StepSpec = { run: async () => ({ evidence: 'e', model: m, inputTokens: 100, outputTokens: 50 }) };
  const order = [T('W06-001'), T('W06-002', { requires: ['W06-001'] })];
  const r = await runner.runWave('W06_M5', order, new Map([['W06-001', step], ['W06-002', step]]));
  assert.deepEqual(r.entries.map((e) => e.ticketId), ['W06-001', 'W06-002']);
  assert.equal(r.totals.inputTokens, 200);
  assert.equal(r.totals.outputTokens, 100);
  assert.equal(r.totals.attempts, 2);
  assert.equal(r.totals.costUsd, 0);
});

// --- W19-005: opt-in verifiedSwap в WaveRunner --------------------------------

import { FactorySession } from '../memory/hot-swap.ts';
import { ModelRouter } from '../router/router.ts';
import { EchoProvider } from '../router/providers.ts';

const swapSetup = () => {
  const memory = new MarkdownMemory(mkdtempSync(join(tmpdir(), 'stapel-wave-swap-')));
  const ledger = new BudgetLedger();
  const events: RunnerEvent[] = [];
  const routerA = new ModelRouter(new Map([['a', new EchoProvider('a')]]), { mode: 'priority', chain: [{ provider: 'a', model: 'm1' }] });
  const routerB = new ModelRouter(new Map([['b', new EchoProvider('b')]]), { mode: 'priority', chain: [{ provider: 'b', model: 'm2' }] });
  const session = new FactorySession(memory, ledger, routerA, { step: 0, ticketId: 'W06-001', waveId: 'W06_M5', project: 'stapel' });
  const runner = new WaveRunner({ memory, ledger, onEvent: (e) => events.push(e), swap: { session, nextRouter: (t) => (t.id === 'W06-002' ? routerB : null) } });
  return { memory, ledger, events, runner, session, routerA, routerB };
};

test('W19-005 opt-in: смена провайдера на наряде → verifiedSwap до шага, swap_done', async () => {
  const { events, runner, session, routerB } = swapSetup();
  const r = await runner.runWave('W06_M5', [T('W06-001'), T('W06-002')], new Map([['W06-001', ok('h1')], ['W06-002', ok('h2')]]));
  assert.deepEqual(r.entries.map((e) => e.status), ['DONE', 'DONE']);
  assert.equal(session.currentRouter(), routerB);
  assert.ok(events.some((e) => e.type === 'swap_done' && e.ticketId === 'W06-002'));
});

test('W19-005: провал verify → волна остановлена честно, старый роутер цел, шаг не исполнен', async () => {
  const memory = new MarkdownMemory(mkdtempSync(join(tmpdir(), 'stapel-wave-swap-')));
  const ledger = new BudgetLedger();
  const events: RunnerEvent[] = [];
  const routerA = new ModelRouter(new Map([['a', new EchoProvider('a')]]), { mode: 'priority', chain: [{ provider: 'a', model: 'm1' }] });
  const routerB = new ModelRouter(new Map([['b', new EchoProvider('b')]]), { mode: 'priority', chain: [{ provider: 'b', model: 'm2' }] });
  const session = new FactorySession(memory, ledger, routerA, { step: 0, ticketId: 'W06-002', waveId: 'W06_M5', project: 'stapel' });
  let ranB = 0;
  const runner = new WaveRunner({
    memory, ledger, onEvent: (e) => events.push(e),
    swap: { session, nextRouter: (t) => (t.id === 'W06-002' ? routerB : null), verify: () => ({ ok: false, failures: ['CONTEXT.md:sha256'] }) },
  });
  const r = await runner.runWave('W06_M5', [T('W06-001'), T('W06-002'), T('W06-003')], new Map([
    ['W06-001', ok('h1')],
    ['W06-002', { run: async () => { ranB++; return { evidence: 'never' }; } }],
    ['W06-003', ok('h3')],
  ]));
  assert.equal(ranB, 0); // шаг нарядa после провала verify не исполняется
  assert.equal(session.currentRouter(), routerA); // старый роутер нетронут
  assert.equal(r.entries[0].status, 'DONE');
  assert.equal(r.entries[1].status, 'PAUSED_ESCALATION');
  assert.match(r.entries[1].reason ?? '', /CHECKPOINT_VERIFY_FAILED/);
  assert.equal(r.entries[2].status, 'PAUSED_ESCALATION');
  assert.match(r.entries[2].reason ?? '', /WAVE_STOPPED/);
  assert.ok(events.some((e) => e.type === 'swap_verify_failed'));
});

test('W19-005: без swap-конфига поведение прежнее (смены роутера нет)', async () => {
  const { memory, events, runner } = setup();
  const r = await runner.runWave('W06_M5', [T('W06-001'), T('W06-002')], new Map([['W06-001', ok('h1')], ['W06-002', ok('h2')]]));
  assert.deepEqual(r.entries.map((e) => e.status), ['DONE', 'DONE']);
  assert.equal(events.filter((e) => e.type === 'swap_done' || e.type === 'swap_verify_failed').length, 0);
  assert.ok(memory.readJournal().includes('step W06-002 attempt 1: DONE'));
});
