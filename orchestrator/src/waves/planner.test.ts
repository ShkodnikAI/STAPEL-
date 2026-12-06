import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseTicketFile, planWave, budgetPrecheck, type WaveTicket } from './planner.ts';
import { BudgetLedger } from '../budget/ledger.ts';
import { SchemaValidationError } from '../schemas/validator.ts';

const T = (id: string, over: Partial<WaveTicket> = {}): WaveTicket => ({
  id, wave_id: 'W06_M5', status: 'PENDING', requires: [], ...over,
});

test('parseTicketFile: frontmatter JSON; без frontmatter → null', () => {
  const t = parseTicketFile('---\n{"id":"W06-001","wave_id":"W06_M5","status":"PENDING","requires":[]}\n---\n# тело');
  assert.equal((t as WaveTicket).id, 'W06-001');
  assert.equal(parseTicketFile('# без frontmatter'), null);
});

test('порядок уважает requires внутри волны (вход перемешан)', () => {
  const all = [T('W06-003', { requires: ['W06-002'] }), T('W06-001'), T('W06-002', { requires: ['W06-001'] })];
  const { order, blocked } = planWave(all, 'W06_M5');
  assert.deepEqual(order.map((t) => t.id), ['W06-001', 'W06-002', 'W06-003']);
  assert.equal(blocked.length, 0);
});

test('цикл → WAVE_CYCLE loud', () => {
  const all = [T('W06-001', { requires: ['W06-002'] }), T('W06-002', { requires: ['W06-001'] })];
  assert.throws(() => planWave(all, 'W06_M5'), /WAVE_CYCLE/);
});

test('внешний requires не DONE → blocked; DONE → в порядке', () => {
  const ext = T('W03-001', { wave_id: 'W03_M3', status: 'PENDING' });
  const all = [ext, T('W06-001', { requires: ['W03-001'] })];
  const r1 = planWave(all, 'W06_M5');
  assert.equal(r1.order.length, 0);
  assert.ok(r1.blocked[0].reason.startsWith('REQUIRES_NOT_DONE'));
  const r2 = planWave([{ ...ext, status: 'DONE' }, T('W06-001', { requires: ['W03-001'] })], 'W06_M5');
  assert.deepEqual(r2.order.map((t) => t.id), ['W06-001']);
});

test('неизвестный requires → REQUIRES_UNKNOWN', () => {
  const r = planWave([T('W06-001', { requires: ['W99-999'] })], 'W06_M5');
  assert.ok(r.blocked[0].reason.startsWith('REQUIRES_UNKNOWN'));
});

test('DONE наряды волны пропускаются', () => {
  const all = [T('W06-001', { status: 'DONE' }), T('W06-002', { requires: ['W06-001'] })];
  const r = planWave(all, 'W06_M5');
  assert.deepEqual(r.order.map((t) => t.id), ['W06-002']);
});

test('budgetPrecheck: исчерпание попыток → exceeded до старта', () => {
  const l = new BudgetLedger();
  const t = T('W06-001', { budget: { max_attempts: 2 } });
  assert.equal(budgetPrecheck(t, l).exceeded, false);
  for (let i = 0; i < 2; i++) {
    l.record({ ticketId: 'W06-001', waveId: 'W06_M5', project: 'p', model: { provider: 'ollama', model: 'm' }, role: 'coder', inputTokens: 1, outputTokens: 1 });
  }
  const res = budgetPrecheck(t, l);
  assert.equal(res.exceeded, true);
  assert.equal(res.reason, 'max_attempts');
});

test('невалидный id наряда → SCHEMA_VALIDATION_FAILED', () => {
  assert.throws(() => planWave([T('M-02')], 'W06_M5'), SchemaValidationError);
});
