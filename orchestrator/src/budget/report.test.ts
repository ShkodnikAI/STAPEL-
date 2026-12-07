import { test } from 'node:test';
import assert from 'node:assert/strict';
import { BudgetLedger } from './ledger.ts';
import { buildBudgetReport, renderBudgetMarkdown } from './report.ts';

const gpt = { provider: 'openai', model: 'gpt-4o' };
const local = { provider: 'ollama', model: 'qwen2.5-coder:7b' };

function seed(): BudgetLedger {
  const l = new BudgetLedger();
  l.record({ ticketId: 'M10-001', waveId: 'M10', project: 'stapel', model: gpt, role: 'coder', inputTokens: 1000, outputTokens: 500 });
  l.record({ ticketId: 'M10-001', waveId: 'M10', project: 'stapel', model: local, role: 'coder', inputTokens: 2000, outputTokens: 1000 });
  l.record({ ticketId: 'M10-002', waveId: 'M10', project: 'stapel', model: gpt, role: 'coder', inputTokens: 100, outputTokens: 100 });
  l.record({ ticketId: 'W14-001', waveId: 'W14_PATTERNS', project: 'stapel', model: local, role: 'coder', inputTokens: 50, outputTokens: 50 });
  return l;
}

test('report: пустой ledger → нулевой отчёт без ошибок', () => {
  const r = buildBudgetReport(new BudgetLedger());
  assert.deepEqual(r.totals, { inputTokens: 0, outputTokens: 0, costUsd: 0, attempts: 0 });
  assert.deepEqual(r.byWave, []);
  assert.deepEqual(r.byTicket, []);
  assert.deepEqual(r.byModel, []);
  assert.deepEqual(r.flags, []);
  const md = renderBudgetMarkdown(r);
  assert.ok(md.includes('Записей: 0'));
  assert.ok(md.includes('Превышений нет.'));
});

test('report: группировка по волнам/тикетам/моделям, суммы и доли', () => {
  const r = buildBudgetReport(seed());
  assert.equal(r.totals.attempts, 4);
  assert.equal(r.totals.inputTokens, 3150);
  assert.equal(r.totals.outputTokens, 1650);

  const waves = Object.fromEntries(r.byWave.map((g) => [g.key, g]));
  assert.equal(waves['M10'].attempts, 3);
  assert.equal(waves['W14_PATTERNS'].attempts, 1);
  assert.equal(waves['W14_PATTERNS'].costUsd, 0);

  const tickets = Object.fromEntries(r.byTicket.map((g) => [g.key, g]));
  assert.equal(tickets['M10-001'].inputTokens, 3000);
  assert.equal(tickets['M10-001'].attempts, 2);

  const models = Object.fromEntries(r.byModel.map((g) => [g.key, g]));
  assert.equal(models['openai/gpt-4o'].attempts, 2);
  assert.equal(models['ollama/qwen2.5-coder:7b'].costUsd, 0);

  const shareSum = r.byWave.reduce((s, g) => s + g.costShare, 0);
  assert.ok(Math.abs(shareSum - 1) < 1e-9);
  assert.ok(models['openai/gpt-4o'].costShare > 0.99);
});

test('report: детерминированный порядок — стоимость убывает, равенство → ключ возрастает', () => {
  const r = buildBudgetReport(seed());
  const keys = r.byTicket.map((g) => g.key);
  assert.deepEqual(keys, ['M10-001', 'M10-002', 'W14-001']);
  // нулевая стоимость: порядок по ключу
  const zero = r.byTicket.filter((g) => g.costUsd === 0).map((g) => g.key);
  assert.deepEqual(zero, ['W14-001']);
  const md1 = renderBudgetMarkdown(r);
  const md2 = renderBudgetMarkdown(buildBudgetReport(seed()));
  assert.equal(md1, md2);
});

test('report: флаги — max_tokens, max_cost_usd, max_attempts (семантика BudgetGuard)', () => {
  const l = seed();
  const r = buildBudgetReport(l, {
    'M10-001': { max_tokens: 4000, max_cost_usd: 0.05, max_attempts: 3 }, // 4500 tok → max_tokens
    'M10-002': { max_cost_usd: 0.000001, max_attempts: 3 },              // 0.00125 USD → max_cost_usd
    'W14-001': { max_attempts: 1 },                                       // 1 попытка >= 1 → max_attempts
  });
  const byTicket = Object.fromEntries(r.flags.map((f) => [f.ticketId, f.reason]));
  assert.equal(byTicket['M10-001'], 'max_tokens');
  assert.equal(byTicket['M10-002'], 'max_cost_usd');
  assert.equal(byTicket['W14-001'], 'max_attempts');
  assert.equal(r.flags.length, 3);
});

test('report: в пределах лимитов флагов нет; budgets для неизвестного тикета — max_attempts при 0 >= 0', () => {
  const r = buildBudgetReport(seed(), {
    'M10-001': { max_tokens: 10000, max_cost_usd: 1, max_attempts: 5 },
  });
  assert.deepEqual(r.flags, []);
  const r2 = buildBudgetReport(seed(), { 'GHOST-001': { max_attempts: 0 } });
  assert.equal(r2.flags.length, 1);
  assert.equal(r2.flags[0].reason, 'max_attempts');
});

test('report: markdown содержит таблицы и флаги', () => {
  const l = seed();
  const md = renderBudgetMarkdown(buildBudgetReport(l, { 'M10-001': { max_tokens: 4000, max_attempts: 3 } }));
  assert.ok(md.includes('## По волнам'));
  assert.ok(md.includes('## По нарядам'));
  assert.ok(md.includes('## По моделям'));
  assert.ok(md.includes('| M10 |'));
  assert.ok(md.includes('M10-001: max_tokens'));
});
