import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { MlogClient } from './client.ts';
import { buildAgentSource, buildPrepareSource, AgentRunner, type AgentSpec } from './agent.ts';

const BIN = process.env.MLOG_BIN ?? '';
const HAVE = BIN !== '' && existsSync(BIN);
const skip = HAVE ? false : 'MLOG_BIN не задан: bash scripts/fetch-mlog.sh';

const spec: AgentSpec = {
  role: 'coder',
  task: 'собери модуль',
  contextMarkdown: '## Состояние\n\nвсё зелёное',
  modelAlias: 'coder',
  providers: [
    { alias: 'fast', provider: 'openai', keyEnv: 'STAPEL_OPENAI_KEY', model: 'gpt-4o' },
    { alias: 'local', provider: 'ollama', model: 'qwen2.5-coder:7b' },
  ],
  circuitThreshold: 3,
  timeoutSecs: 30,
};

test('buildAgentSource: нативный llm-блок, env-секреты, compress, model-алиас', () => {
  const src = buildAgentSource(spec);
  assert.ok(src.includes('llm { providers: ['));
  assert.ok(src.includes('failover: auto'));
  assert.ok(src.includes('circuit_breaker: 3'));
  assert.ok(src.includes('key: env("STAPEL_OPENAI_KEY")'));
  assert.ok(src.includes('context_strategy: compress'));
  assert.ok(src.includes('max_context_tokens: 2000'));
  assert.ok(src.includes('model: "coder"'));
  assert.ok(!src.includes('STAPEL_OPENAI_KEY='), 'ключ не должен попадать в код литералом');
});

test('экранирование: кавычки и переносы не ломают литералы', () => {
  const src = buildAgentSource({ ...spec, contextMarkdown: 'он сказал "да"\nи ушёл' });
  assert.ok(src.includes('\\"да\\"'));
  assert.ok(src.includes('\\n'));
  const ctxLine = src.split('\n').find((l) => l.trim().startsWith('context:'))!;
  assert.ok(!ctxLine.slice(10).includes('\n'));
});

test('check: сгенерированный агентный код проходит статические гейты mlog', { skip }, async () => {
  const r = await new AgentRunner(new MlogClient(BIN)).check(spec);
  assert.equal(r.code, 0, r.stdout + r.stderr);
});

test('run без ключей: честный отказ, не тихая деградация', { skip }, async () => {
  const r = await new AgentRunner(new MlogClient(BIN)).run(spec);
  assert.notEqual(r.code, 0);
  assert.ok((r.stdout + r.stderr).length > 0);
});

test('runPrepare: детерминированный шаг возвращает срез + задачу', { skip }, async () => {
  const r = await new AgentRunner(new MlogClient(BIN)).runPrepare('## Состояние\n\nзелено', 'делай');
  assert.equal(r.code, 0, r.stderr);
  assert.ok(r.stdout.includes('## Состояние'));
  assert.ok(r.stdout.includes('делай'));
});
