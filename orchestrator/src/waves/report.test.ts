import { test } from 'node:test';
import assert from 'node:assert/strict';
import { renderWaveReport } from './report.ts';
import type { WaveReport } from './runner.ts';

const base: WaveReport = {
  waveId: 'W06_M5',
  entries: [
    { ticketId: 'W06-001', status: 'DONE', attempts: 1, evidence: 'hash-a' },
    { ticketId: 'W06-002', status: 'PAUSED_ESCALATION', attempts: 2, reason: 'MAX_ATTEMPTS: boom' },
  ],
  totals: { inputTokens: 1200, outputTokens: 300, costUsd: 0.0045, attempts: 3 },
};

test('таблица: все наряды, статусы, попытки, evidence/причина', () => {
  const md = renderWaveReport(base, 'stapel');
  assert.ok(md.startsWith('# Отчёт волны W06_M5 — stapel'));
  assert.ok(md.includes('| W06-001 | DONE | 1 | hash-a |'));
  assert.ok(md.includes('| W06-002 | PAUSED_ESCALATION | 2 | MAX_ATTEMPTS: boom |'));
});

test('секция «Честность»: паузы с причинами', () => {
  const md = renderWaveReport(base, 'stapel');
  const honesty = md.split('## Честность')[1];
  assert.ok(honesty.includes('- W06-002: MAX_ATTEMPTS: boom (попыток 2)'));
  assert.ok(!honesty.includes('Пауз и эскалаций не было'));
});

test('без пауз — явная строка об этом', () => {
  const md = renderWaveReport({ ...base, entries: [base.entries[0]] }, 'stapel');
  assert.ok(md.includes('Пауз и эскалаций не было.'));
});

test('totals и детерминированность', () => {
  const a = renderWaveReport(base, 'stapel');
  const b = renderWaveReport(base, 'stapel');
  assert.equal(a, b);
  assert.ok(a.includes('input 1200 токенов, output 300'));
  assert.ok(a.includes('$0.004500'));
  assert.ok(a.includes('попыток 3'));
});
