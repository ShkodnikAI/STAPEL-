import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { validate, assertValid, SchemaValidationError } from './validator.ts';

const here = dirname(fileURLToPath(import.meta.url));
const repo = join(here, '..', '..', '..');
const ticketSchema = JSON.parse(readFileSync(join(repo, 'client/src/schemas/ticket-v1.json'), 'utf8'));
const graphSchema = JSON.parse(readFileSync(join(repo, 'client/src/schemas/machine-graph-v1.json'), 'utf8'));

// Валидный пример из ТЗ, Раздел 1.3
const validTicket = {
  id: 'W02-015',
  wave_id: 'W02_Monetization',
  priority: 'P0',
  status: 'PENDING',
  requires: ['W02-010'],
  tags: ['billing', 'security'],
  target_files: [
    { path: 'src/billing/webhook_handler.mlog', action: 'CREATE' },
    { path: 'src/billing/entitlements.mlog', action: 'MODIFY' },
  ],
  forbidden_files: ['src/core/auth.mlog', 'src/ui/**'],
  context_refs: ['docs/PROJECT_CHARTER.md#монетизация', 'patterns/monetization-paywall.yaml'],
  acceptance_criteria: [
    'Вебхук отклоняет payload с неверной криптографической подписью',
    'Повторная доставка одного event_id не меняет статус пользователя дважды',
    'Секрет провайдера не передаётся ни в один sink (проверено mlog check)',
  ],
  rollback_strategy: 'git restore src/billing/webhook_handler.mlog src/billing/entitlements.mlog',
  budget: { max_tokens: 4000, max_cost_usd: 0.05, max_attempts: 3 },
  human_approval: true,
  model_role: 'billing-coder',
  agent_report: null,
};

test('валидный наряд из ТЗ 1.3 проходит', () => {
  assert.deepEqual(validate(validTicket, ticketSchema), []);
});

test("id 'M-02' отклоняется с SCHEMA_VALIDATION_FAILED", () => {
  const bad = { ...validTicket, id: 'M-02' };
  assert.throws(
    () => assertValid(bad, ticketSchema),
    (e: unknown) => e instanceof SchemaValidationError && e.code === 'SCHEMA_VALIDATION_FAILED' && /pattern/.test(e.message),
  );
});

test('отсутствующий budget отклоняется (required)', () => {
  const bad: any = { ...validTicket };
  delete bad.budget;
  const issues = validate(bad, ticketSchema);
  assert.ok(issues.some((i) => /missing required property "budget"/.test(i.message)));
});

test('лишнее поле отклоняется (additionalProperties false)', () => {
  const issues = validate({ ...validTicket, extra_field: 1 }, ticketSchema);
  assert.ok(issues.some((i) => /additional property "extra_field"/.test(i.message)));
});

test('budget.max_attempts > 5 отклоняется (maximum)', () => {
  const bad = { ...validTicket, budget: { ...validTicket.budget, max_attempts: 6 } };
  const issues = validate(bad, ticketSchema);
  assert.ok(issues.some((i) => /maximum/.test(i.message)));
});

test('экземпляр графа из docs/machine-graph.json проходит', () => {
  const graph = JSON.parse(readFileSync(join(repo, 'docs/machine-graph.json'), 'utf8'));
  assert.deepEqual(validate(graph, graphSchema), []);
});

test('граф с неизвестным type узла отклоняется (enum)', () => {
  const graph = JSON.parse(readFileSync(join(repo, 'docs/machine-graph.json'), 'utf8'));
  graph.nodes[0].type = 'warp_drive';
  const issues = validate(graph, graphSchema);
  assert.ok(issues.some((i) => /not in enum/.test(i.message)));
});
