import { test } from 'node:test';
import assert from 'node:assert/strict';
import { BudgetLedger, BudgetGuard, costFor } from './ledger.ts';

const gpt = { provider: 'openai', model: 'gpt-4o' };
const local = { provider: 'ollama', model: 'qwen2.5-coder:7b' };

test('стоимость: локальная модель 0, gpt-4o по таблице, неизвестная — default', () => {
  assert.equal(costFor(local, 1000, 500), 0);
  assert.equal(costFor(gpt, 1000, 500), (1000 * 2.5 + 500 * 10) / 1e6);
  assert.equal(costFor({ provider: 'x', model: 'y' }, 1e6, 0), 3);
});

test('ledger: стоимость считается при записи; totals по наряду/волне/проекту', () => {
  const l = new BudgetLedger();
  l.record({ ticketId: 'W03-001', waveId: 'W03_M3', project: 'stapel', model: gpt, role: 'coder', inputTokens: 1000, outputTokens: 500 });
  l.record({ ticketId: 'W03-001', waveId: 'W03_M3', project: 'stapel', model: local, role: 'coder', inputTokens: 2000, outputTokens: 1000 });
  l.record({ ticketId: 'W03-002', waveId: 'W03_M3', project: 'stapel', model: gpt, role: 'coder', inputTokens: 100, outputTokens: 100 });
  const t1 = l.totals({ ticketId: 'W03-001' });
  assert.equal(t1.inputTokens, 3000);
  assert.equal(t1.outputTokens, 1500);
  assert.equal(t1.attempts, 2);
  assert.ok(Math.abs(t1.costUsd - 0.0075) < 1e-12);
  assert.equal(l.totals({ waveId: 'W03_M3' }).attempts, 3);
  assert.equal(l.totals({ project: 'other' }).attempts, 0);
});

test('guard: в пределах лимитов — exceeded false', () => {
  const l = new BudgetLedger();
  l.record({ ticketId: 'T', waveId: 'W', project: 'p', model: local, role: 'coder', inputTokens: 100, outputTokens: 100 });
  const g = new BudgetGuard(l);
  const res = g.check({ max_tokens: 4000, max_cost_usd: 0.05, max_attempts: 3 }, { ticketId: 'T' });
  assert.equal(res.exceeded, false);
});

test('guard: превышение max_tokens → причина max_tokens', () => {
  const l = new BudgetLedger();
  l.record({ ticketId: 'T', waveId: 'W', project: 'p', model: local, role: 'coder', inputTokens: 3000, outputTokens: 2000 });
  const res = new BudgetGuard(l).check({ max_tokens: 4000, max_attempts: 3 }, { ticketId: 'T' });
  assert.equal(res.exceeded, true);
  assert.equal(res.reason, 'max_tokens');
});

test('guard: превышение max_cost_usd → причина max_cost_usd', () => {
  const l = new BudgetLedger();
  l.record({ ticketId: 'T', waveId: 'W', project: 'p', model: gpt, role: 'coder', inputTokens: 1e6, outputTokens: 1e6 });
  const res = new BudgetGuard(l).check({ max_cost_usd: 0.05, max_attempts: 3 }, { ticketId: 'T' });
  assert.equal(res.exceeded, true);
  assert.equal(res.reason, 'max_cost_usd');
});

test('guard: исчерпание max_attempts → эскалация человеку', () => {
  const l = new BudgetLedger();
  for (let i = 0; i < 3; i++) l.record({ ticketId: 'T', waveId: 'W', project: 'p', model: local, role: 'coder', inputTokens: 10, outputTokens: 10 });
  const res = new BudgetGuard(l).check({ max_attempts: 3 }, { ticketId: 'T' });
  assert.equal(res.exceeded, true);
  assert.equal(res.reason, 'max_attempts');
});
