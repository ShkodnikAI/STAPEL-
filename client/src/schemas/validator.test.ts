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

// Минимальный валидный наряд (клиентская UX-проверка формы; сервер перепроверяет независимо)
const validTicket = {
  id: 'W19-003',
  wave_id: 'W19',
  priority: 'P2',
  status: 'PENDING',
  requires: [],
  target_files: [{ path: 'packages/validator/src/validator.ts', action: 'CREATE' }],
  forbidden_files: [],
  acceptance_criteria: ['client и orchestrator используют одну реализацию валидатора'],
  budget: { max_tokens: 20000, max_attempts: 3 },
  model_role: 'coder',
};

test('L1-обёртка: валидный наряд проходит через общий пакет', () => {
  assert.deepEqual(validate(validTicket, ticketSchema), []);
});

test('L1-обёртка: assertValid бросает SchemaValidationError с кодом SCHEMA_VALIDATION_FAILED', () => {
  assert.throws(
    () => assertValid({ ...validTicket, id: 'нет' }, ticketSchema),
    (e: unknown) => e instanceof SchemaValidationError && e.code === 'SCHEMA_VALIDATION_FAILED',
  );
});

test('L1-обёртка: экземпляр графа из docs/machine-graph.json проходит', () => {
  const graph = JSON.parse(readFileSync(join(repo, 'docs/machine-graph.json'), 'utf8'));
  assert.deepEqual(validate(graph, graphSchema), []);
});

test('L1-обёртка: issues содержат путь поля', () => {
  const issues = validate({ ...validTicket, budget: { max_tokens: -1, max_attempts: 3 } }, ticketSchema);
  assert.ok(issues.some((i) => i.path === '$.budget.max_tokens' && /minimum/.test(i.message)));
});
