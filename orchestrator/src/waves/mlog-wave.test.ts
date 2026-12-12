/**
 * Тесты проекции ticket-v1 → документ ADR-0235 и клиента нативного runtime.
 * Юнит-часть не требует бинаря; интеграционная часть снимается без MLOG_BIN
 * (тот же контракт, что в mlog/client.test.ts).
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import {
  MLOG_WAVE_FIELDS,
  MlogWaveRuntime,
  parseWaveError,
  projectWaveTickets,
  unprojectStatus,
  type TicketSource,
} from './mlog-wave.ts';
import { MlogClient } from '../mlog/client.ts';

const BIN = process.env.MLOG_BIN ?? '';
const HAVE = BIN !== '' && existsSync(BIN);
const skip = HAVE ? false : 'MLOG_BIN не задан или бинарь отсутствует: bash scripts/fetch-mlog.sh';

const W15: TicketSource[] = [
  {
    id: 'W15-001',
    status: 'DONE',
    requires: [],
    priority: 'P1',
    budget: { max_tokens: 8000, max_cost_usd: 0.1, max_attempts: 3 },
    agent_report: { summary: 'attention в app.tsx', commands_run: ['npm --prefix client test', 'bash .gates/05_docs_links.sh'] },
  },
  { id: 'W15-005', status: 'DONE', requires: ['W15-001'], priority: 'P1', budget: { max_attempts: 3, max_cost_usd: 0.1 } },
  { id: 'W15-002', status: 'PENDING', requires: [], priority: 'P0', budget: { max_attempts: 2 } },
  { id: 'W15-003', status: 'IN_PROGRESS', requires: ['W15-002'], priority: 'P1', budget: { max_attempts: 3 } },
  { id: 'W15-004', status: 'NEEDS_INFO', requires: [], priority: 'P2', budget: { max_attempts: 1 } },
  { id: 'W15-006', status: 'FAILED', requires: [], priority: 'P2', budget: { max_attempts: 3, max_cost_usd: 0.2 } },
];

test('проекция даёт ровно закрытую схему ADR-0235 (лишнее поле = [WAVE_CONTRACT])', () => {
  const rows = projectWaveTickets(W15);
  assert.equal(rows.length, W15.length);
  for (const r of rows) {
    assert.deepEqual(Object.keys(r).sort(), [...MLOG_WAVE_FIELDS].sort(), r.id);
  }
});

test('маппинг статусов ticket-v1 → wave-документ', () => {
  const by = Object.fromEntries(projectWaveTickets(W15).map((r) => [r.id, r]));
  assert.equal(by['W15-001'].status, 'done');
  assert.equal(by['W15-001'].pause_reason, '');
  assert.equal(by['W15-002'].status, 'open');
  assert.equal(by['W15-003'].status, 'doing');
  assert.equal(by['W15-005'].status, 'done');
  // REVIEW — тоже doing: решение человека ещё не вынесено
  assert.equal(projectWaveTickets([{ id: 'X-001', status: 'REVIEW' }])[0].status, 'doing');
  assert.equal(by['W15-004'].status, 'paused');
  assert.equal(by['W15-004'].pause_reason, 'MANUAL');
  assert.equal(by['W15-006'].status, 'paused');
  assert.equal(by['W15-006'].pause_reason, 'ATTEMPTS_EXHAUSTED');
});

test('потолки берутся из бюджета наряда, счета — из переданного источника, не выдумываются', () => {
  const usage = (id: string) => (id === 'W15-003' ? { attempts: 2, costUsd: 0.07 } : { attempts: 0, costUsd: 0 });
  const rows = projectWaveTickets(W15, { usage });
  const by = Object.fromEntries(rows.map((r) => [r.id, r]));
  assert.equal(by['W15-003'].attempts, 2);
  assert.equal(by['W15-003'].budget_spent, 0.07);
  assert.equal(by['W15-003'].max_attempts, 3);
  assert.equal(by['W15-002'].max_attempts, 2);
  assert.equal(by['W15-002'].budget_limit, 0); // лимита нет = 0, а не выдуманное число
  assert.equal(by['W15-001'].budget_limit, 0.1);
  assert.equal(by['W15-001'].attempts, 0); // без источника usage счётчики остаются нулевыми
});

test('evidence — только реально исполненные команды; done без evidence остаётся без evidence', () => {
  const rows = projectWaveTickets(W15);
  const by = Object.fromEntries(rows.map((r) => [r.id, r]));
  assert.deepEqual(by['W15-001'].evidence, ['npm --prefix client test', 'bash .gates/05_docs_links.sh']);
  assert.deepEqual(by['W15-005'].evidence, []);
  assert.equal(by['W15-005'].status, 'done');
});

test('evidence урезается лимитом, а не переписывается', () => {
  const long: TicketSource[] = [
    { id: 'L-001', status: 'DONE', agent_report: { commands_run: ['a', 'b', 'c', 'd', 'e'] } },
  ];
  assert.deepEqual(projectWaveTickets(long, { maxEvidence: 2 })[0].evidence, ['a', 'b']);
});

test('неизвестный статус и наряд без id — loud отказ, тихого маппинга нет', () => {
  assert.throws(() => projectWaveTickets([{ id: 'B-001', status: 'ABANDONED' }]), /WAVE_PROJECT: статус 'ABANDONED'/);
  assert.throws(() => projectWaveTickets([{ status: 'DONE' } as unknown as TicketSource]), /WAVE_PROJECT: у наряда нет id/);
});

test('requires копируются копией, а не ссылкой на исходный наряд', () => {
  const src: TicketSource[] = [{ id: 'R-001', status: 'PENDING', requires: ['A'] }];
  src[0].status = 'PENDING';
  const row = projectWaveTickets(src)[0];
  src[0].requires!.push('B');
  assert.deepEqual(row.requires, ['A']);
});

test('обратный маппинг статуса: план mlog → словарь нарядов', () => {
  assert.equal(unprojectStatus('done').status, 'DONE');
  assert.equal(unprojectStatus('open').status, 'PENDING');
  assert.equal(unprojectStatus('doing').status, 'IN_PROGRESS');
  assert.equal(unprojectStatus('paused', 'BUDGET_EXHAUSTED').status, 'NEEDS_INFO');
  assert.equal(unprojectStatus('paused', 'BUDGET_EXHAUSTED').pause_reason, 'BUDGET_EXHAUSTED');
  assert.throws(() => unprojectStatus('archived'), /WAVE_STATUS/);
});

test('код отказа mlog вынимается из вывода, а не угадывается', () => {
  assert.equal(
    parseWaveError("error: [WAVE_CYCLE] the wave is not a DAG — the requires cycle: a -> b -> a"),
    'WAVE_CYCLE',
  );
  assert.equal(parseWaveError('error: [WAVE_ATTEMPT] the resume of T1 changes nothing'), 'WAVE_ATTEMPT');
  assert.equal(parseWaveError('# Wave report\nverdict done'), null);
});

// ---------------------------------------------------------------- интеграция

test('runtime 0.42.0 планирует проектную волна W15 (carrier-контракт)', { skip }, async () => {
  const rt = new MlogWaveRuntime(new MlogClient(BIN));
  const call = await rt.plan(W15);
  assert.ok(call.ok, call.message);
  const plan = call.value!;
  assert.equal(plan.verdict, 'paused'); // есть paused-наряды
  assert.ok(plan.ready.includes('W15-002'), JSON.stringify(plan.ready));
  assert.ok(!plan.ready.includes('W15-001'), 'done не попадает в ready');
  assert.ok(plan.escalations.length >= 1, 'пауза обязана эскалировать');
});

test('цикл в requires → [WAVE_CYCLE] (именно отказ mlog, не нашей валидации)', { skip }, async () => {
  const rt = new MlogWaveRuntime(new MlogClient(BIN));
  const call = await rt.plan([
    { id: 'C-001', status: 'PENDING', requires: ['C-002'], priority: 'P0', budget: { max_attempts: 3 } },
    { id: 'C-002', status: 'PENDING', requires: ['C-001'], priority: 'P0', budget: { max_attempts: 3 } },
  ]);
  assert.equal(call.ok, false);
  assert.equal(call.code, 'WAVE_CYCLE');
  assert.equal(call.exitCode, 1);
});

test('анти-героизм: три фейла выключают наряд в paused и поднимают эскалацию', { skip }, async () => {
  const rt = new MlogWaveRuntime(new MlogClient(BIN));
  const tickets: TicketSource[] = [{ id: 'H-001', status: 'PENDING', requires: [], priority: 'P0', budget: { max_attempts: 3, max_cost_usd: 0.1 } }];
  let doc = projectWaveTickets(tickets);
  for (let i = 0; i < 3; i += 1) {
    const call = await rt.planDocument(doc, { ticket: 'H-001', outcome: 'fail', cost: 0.04 });
    assert.ok(call.ok, call.message);
    doc = call.value!.tickets;
  }
  const paused = doc[0];
  assert.equal(paused.status, 'paused');
  assert.equal(paused.pause_reason, 'ATTEMPTS_EXHAUSTED');
  const again = await rt.planDocument(doc, { ticket: 'H-001', outcome: 'ok', evidence: 'commit abc' });
  assert.equal(again.ok, false);
  assert.equal(again.code, 'WAVE_ATTEMPT');
  assert.match(again.message, /is paused \(ATTEMPTS_EXHAUSTED\)/);
  // resume, который ничего не меняет, — тот же отказ: потолок обязан сдвинуться
  const noop = await rt.planDocument(doc, { ticket: 'H-001', outcome: 'resume', max_attempts: 3 });
  assert.equal(noop.code, 'WAVE_ATTEMPT');
  const resumed = await rt.planDocument(doc, { ticket: 'H-001', outcome: 'resume', max_attempts: 6, budget_limit: 0.5 });
  assert.ok(resumed.ok, resumed.message);
  assert.equal(resumed.value!.tickets[0].status, 'open');
  assert.equal(resumed.value!.verdict, 'in_progress');
});

test('асимметрия evidence: в билете список, в попытке — строка (прогон 0.42.0)', { skip }, async () => {
  const rt = new MlogWaveRuntime(new MlogClient(BIN));
  const doc = projectWaveTickets([{ id: 'E-001', status: 'PENDING', priority: 'P0', budget: { max_attempts: 3 } }]);
  const bad = await rt.planDocument(doc, { ticket: 'E-001', outcome: 'ok', evidence: ['a', 'b'] as unknown as string });
  assert.equal(bad.ok, false);
  assert.equal(bad.code, 'WAVE_CONTRACT');
  const good = await rt.planDocument(doc, { ticket: 'E-001', outcome: 'ok', evidence: 'npm --prefix orchestrator test' });
  assert.ok(good.ok, good.message);
  assert.deepEqual(good.value!.tickets[0].evidence, ['npm --prefix orchestrator test']);
  assert.deepEqual(good.value!.violations, []);
});

test('отчёт волны — Markdown, с паузой и вердиктом', { skip }, async () => {
  const rt = new MlogWaveRuntime(new MlogClient(BIN));
  const call = await rt.report(W15, 'W15');
  assert.ok(call.ok, call.message);
  const md = call.value!;
  assert.ok(md.startsWith('# Wave report'), md.slice(0, 40));
  assert.ok(/PAUSED/i.test(md), md.slice(0, 300));
  assert.ok(md.includes('W15-005'), 'наряд именуется в отчёте по id');
});

test('наш исходный наряд ticket-v1 mlog отвергает как чужую схему (проектор обязателен)', { skip }, async () => {
  const dir = mkdtempSync(join(tmpdir(), 'stapel-ticket-shape-'));
  try {
    const file = join(dir, 'raw.json');
    writeFileSync(file, JSON.stringify([{ ...W15[0], acceptance_criteria: ['x'], target_files: [] }]), 'utf-8');
    const r = await new MlogClient(BIN).wavePlan(file, ['--json']);
    assert.notEqual(r.code, 0);
    assert.match(r.stderr + r.stdout, /WAVE_CONTRACT/);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
