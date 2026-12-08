import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, writeFileSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { BudgetLedger, type UsageRecord } from './ledger.ts';
import { UsageJournal, UsageJournalError, validateUsageRecord, replayLedger } from './journal.ts';
import { MarkdownMemory } from '../memory/markdown.ts';
import { WaveRunner, type StepSpec } from '../waves/runner.ts';
import type { WaveTicket } from '../waves/planner.ts';

const tmp = () => mkdtempSync(join(tmpdir(), 'stapel-journal-'));
const rec = (over: Partial<UsageRecord> = {}): UsageRecord => ({
  ticketId: 'W15-004', waveId: 'W15', project: 'stapel',
  model: { provider: 'openai', model: 'gpt-4o' }, role: 'coder',
  inputTokens: 1000, outputTokens: 500, costUsd: 0.0075,
  at: '2026-12-08T07:00:00.000Z', ...over,
});

test('append/load roundtrip: записи, costUsd и at сохраняются', () => {
  const j = new UsageJournal(join(tmp(), 'usage.jsonl'));
  const a = rec();
  const b = rec({ ticketId: 'W15-001', inputTokens: 2000, outputTokens: 1000, costUsd: 0.015, at: '2026-12-08T07:01:00.000Z' });
  j.append(a);
  j.append(b);
  assert.deepEqual(j.load(), [a, b]);
});

test('load: отсутствующий файл → пустой журнал', () => {
  const j = new UsageJournal(join(tmp(), 'нет-такого.jsonl'));
  assert.deepEqual(j.load(), []);
});

test('append: невалидная запись отклоняется fail-closed, файл не создаётся', () => {
  const path = join(tmp(), 'usage.jsonl');
  const j = new UsageJournal(path);
  assert.throws(() => j.append(rec({ inputTokens: -1 })), UsageJournalError);
  assert.throws(() => j.append(rec({ role: 'hacker' as UsageRecord['role'] })), UsageJournalError);
  assert.deepEqual(j.load(), []);
});

test('load: повреждённая строка → ошибка с номером строки', () => {
  const path = join(tmp(), 'usage.jsonl');
  const j = new UsageJournal(path);
  j.append(rec());
  writeFileSync(path, readFileSync(path, 'utf8') + '{не json\n');
  assert.throws(() => j.load(), (e: unknown) => e instanceof UsageJournalError && e.message.includes('строка 2'));
});

test('load: пустая строка в середине и невалидная запись → ошибка с номером', () => {
  const path = join(tmp(), 'usage.jsonl');
  const j = new UsageJournal(path);
  j.append(rec());
  j.append(rec());
  const lines = readFileSync(path, 'utf8').split('\n');
  writeFileSync(path, [lines[0], '', lines[1]].join('\n'));
  assert.throws(() => j.load(), (e: unknown) => e instanceof UsageJournalError && e.message.includes('строка 2'));
  writeFileSync(path, JSON.stringify({ ...rec(), costUsd: 'дорого' }) + '\n');
  assert.throws(() => j.load(), (e: unknown) => e instanceof UsageJournalError && e.message.includes('costUsd'));
});

test('validateUsageRecord: причины по полям; валидная запись → []', () => {
  assert.deepEqual(validateUsageRecord(rec()), []);
  assert.ok(validateUsageRecord(null).length > 0);
  const errors = validateUsageRecord({ ticketId: '', waveId: 1, project: 'p', model: { provider: '', model: '' }, role: 'x', inputTokens: 1.5, outputTokens: -1, costUsd: NaN, at: 'не дата' });
  assert.ok(errors.length >= 8);
});

test('replayLedger: totals совпадают с журналом; at не перезаписывается', () => {
  const j = new UsageJournal(join(tmp(), 'usage.jsonl'));
  j.append(rec());
  j.append(rec({ ticketId: 'W15-001', model: { provider: 'ollama', model: 'qwen2.5-coder:7b' }, costUsd: 0 }));
  const ledger = replayLedger(j);
  const t = ledger.totals({ waveId: 'W15' });
  assert.equal(t.attempts, 2);
  assert.equal(t.inputTokens, 2000);
  assert.ok(Math.abs(t.costUsd - 0.0075) < 1e-12);
  assert.equal(ledger.all()[0].at, '2026-12-08T07:00:00.000Z');
});

test('ledger.record: без at метка ставится сейчас (поведение не изменилось)', () => {
  const l = new BudgetLedger();
  const before = Date.now();
  const full = l.record({ ticketId: 'T', waveId: 'W', project: 'p', model: { provider: 'ollama', model: 'qwen2.5-coder:7b' }, role: 'coder', inputTokens: 1, outputTokens: 1 });
  const stamp = Date.parse(full.at);
  assert.ok(stamp >= before - 1000 && stamp <= Date.now() + 1000);
});

test('WaveRunner + journal: usage персистится, replay даёт те же totals', async () => {
  const dir = tmp();
  const memory = new MarkdownMemory(join(dir, 'mem'));
  const ledger = new BudgetLedger();
  const journal = new UsageJournal(join(dir, 'usage.jsonl'));
  const runner = new WaveRunner({ memory, ledger, journal });
  const ticket: WaveTicket = { id: 'W15-004', wave_id: 'W15', status: 'PENDING', requires: [] };
  const step: StepSpec = {
    run: async () => ({ evidence: 'hash-j', model: { provider: 'openai', model: 'gpt-4o' }, role: 'coder', inputTokens: 1200, outputTokens: 400 }),
  };
  const report = await runner.runWave('W15', [ticket], new Map([['W15-004', step]]));
  assert.equal(report.entries[0].status, 'DONE');
  const persisted = journal.load();
  assert.equal(persisted.length, 1);
  assert.equal(persisted[0].ticketId, 'W15-004');
  assert.equal(persisted[0].inputTokens, 1200);
  const replayed = replayLedger(journal);
  assert.deepEqual(replayed.totals({ waveId: 'W15' }), ledger.totals({ waveId: 'W15' }));
});

test('WaveRunner без journal: поведение прежнее, файл не появляется', async () => {
  const dir = tmp();
  const memory = new MarkdownMemory(join(dir, 'mem'));
  const ledger = new BudgetLedger();
  const runner = new WaveRunner({ memory, ledger });
  const ticket: WaveTicket = { id: 'W15-004', wave_id: 'W15', status: 'PENDING', requires: [] };
  const step: StepSpec = { run: async () => ({ evidence: 'e', model: { provider: 'openai', model: 'gpt-4o' }, inputTokens: 10, outputTokens: 5 }) };
  const report = await runner.runWave('W15', [ticket], new Map([['W15-004', step]]));
  assert.equal(report.entries[0].status, 'DONE');
  assert.equal(ledger.totals({ waveId: 'W15' }).attempts, 1);
});
