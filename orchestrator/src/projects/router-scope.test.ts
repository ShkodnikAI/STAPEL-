import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import {
  ProjectRouterScope, RouterScopeError, validateProjectRouterConfig,
} from './router-scope.ts';
import type { ChatRequest, ChatResponse, Provider } from '../router/types.ts';
import { ProviderError } from '../router/types.ts';
import { BudgetLedger } from '../budget/ledger.ts';
import { UsageJournal } from '../budget/journal.ts';

const dirs: string[] = [];
function tmp(): string {
  const d = mkdtempSync(join(tmpdir(), 'stapel-rscope-'));
  dirs.push(d);
  return d;
}
process.on('exit', () => { for (const d of dirs) rmSync(d, { recursive: true, force: true }); });

/** Детерминированный фейк-провайдер: отвечает именем модели, счётчики фиксированы. */
function fakeProvider(name: string, log: string[]): Provider {
  return {
    name,
    async chat(_req: ChatRequest, model: string): Promise<ChatResponse> {
      log.push(`${name}/${model}`);
      return { text: `${name}:${model}`, inputTokens: 100, outputTokens: 50 };
    },
  };
}

const req: ChatRequest = { role: 'coder', messages: [{ role: 'user', content: 'x' }] };

function makeScope(log: string[] = []) {
  const providers = new Map<string, Provider>([
    ['openai', fakeProvider('openai', log)],
    ['anthropic', fakeProvider('anthropic', log)],
  ]);
  const scope = new ProjectRouterScope(providers, {
    mode: 'manual',
    manual: { coder: { provider: 'openai', model: 'default-model' } },
  });
  return scope;
}

test('дефолт инстанса: проект без конфига идёт на дефолтной модели', async () => {
  const log: string[] = [];
  const scope = makeScope(log);
  const r = await scope.execute('proj-a', req);
  assert.deepEqual(r.modelUsed, { provider: 'openai', model: 'default-model' });
  assert.deepEqual(log, ['openai/default-model']);
  assert.equal(scope.getConfig('proj-a'), null);
});

test('два проекта ОДНОВРЕМЕННО на разных моделях (параллельные execute)', async () => {
  const log: string[] = [];
  const scope = makeScope(log);
  scope.setConfig('proj-a', { mode: 'manual', manual: { coder: { provider: 'openai', model: 'gpt-x' } } });
  scope.setConfig('proj-b', { mode: 'manual', manual: { coder: { provider: 'anthropic', model: 'claude-y' } } });
  const [ra, rb] = await Promise.all([
    scope.execute('proj-a', req),
    scope.execute('proj-b', req),
  ]);
  assert.deepEqual(ra.modelUsed, { provider: 'openai', model: 'gpt-x' });
  assert.deepEqual(rb.modelUsed, { provider: 'anthropic', model: 'claude-y' });
  assert.deepEqual(log.slice().sort(), ['anthropic/claude-y', 'openai/gpt-x']);
});

test('hot-swap: setConfig меняет модель без перезапуска; clearConfig → дефолт', async () => {
  const log: string[] = [];
  const scope = makeScope(log);
  scope.setConfig('p', { mode: 'manual', manual: { coder: { provider: 'openai', model: 'm1' } } });
  await scope.execute('p', req);
  scope.setConfig('p', { mode: 'manual', manual: { coder: { provider: 'openai', model: 'm2' } } });
  const r2 = await scope.execute('p', req);
  assert.equal(r2.modelUsed.model, 'm2');
  scope.clearConfig('p');
  const r3 = await scope.execute('p', req);
  assert.equal(r3.modelUsed.model, 'default-model');
  assert.deepEqual(log, ['openai/m1', 'openai/m2', 'openai/default-model']);
});

test('priority-режим проекта: chain fallback работает в скоупе', async () => {
  const log: string[] = [];
  const providers = new Map<string, Provider>([
    ['openai', {
      name: 'openai',
      async chat(): Promise<ChatResponse> {
        log.push('openai/fail');
        throw new ProviderError('429', 429, 'openai');
      },
    }],
    ['anthropic', fakeProvider('anthropic', log)],
  ]);
  const scope = new ProjectRouterScope(providers, { mode: 'priority', chain: [{ provider: 'anthropic', model: 'a' }] });
  scope.setConfig('p', { mode: 'priority', chain: [{ provider: 'openai', model: 'o' }, { provider: 'anthropic', model: 'a' }] });
  const r = await scope.execute('p', req);
  assert.deepEqual(r.modelUsed, { provider: 'anthropic', model: 'a' });
  assert.deepEqual(log, ['openai/fail', 'anthropic/a']);
});

test('атрибуция расхода: ledger.totals в разрезе project + журнал (поле project)', async () => {
  const scope = makeScope();
  scope.setConfig('proj-a', { mode: 'manual', manual: { coder: { provider: 'openai', model: 'gpt-x' } } });
  scope.setConfig('proj-b', { mode: 'manual', manual: { coder: { provider: 'anthropic', model: 'claude-y' } } });
  const ledger = new BudgetLedger();
  const journalPath = join(tmp(), 'usage.jsonl');
  const journal = new UsageJournal(journalPath);
  await scope.execute('proj-a', req, { ledger, journal, ticketId: 'T-1', waveId: 'W22' });
  await scope.execute('proj-b', req, { ledger, journal, ticketId: 'T-2', waveId: 'W22' });
  await scope.execute('proj-a', req, { ledger, ticketId: 'T-3', waveId: 'W22' });
  const ta = ledger.totals({ project: 'proj-a' });
  const tb = ledger.totals({ project: 'proj-b' });
  assert.equal(ta.attempts, 2);
  assert.equal(ta.inputTokens, 200);
  assert.equal(tb.attempts, 1);
  assert.ok(ta.costUsd > 0 && tb.costUsd > 0);
  // журнал: две записи, поле project = projectId, replay валиден (контракт W15-004)
  const lines = readFileSync(journalPath, 'utf8').trim().split('\n').map((l) => JSON.parse(l));
  assert.equal(lines.length, 2);
  assert.deepEqual(lines.map((l) => l.project), ['proj-a', 'proj-b']);
  assert.equal(journal.load().length, 2);
});

test('fail-closed валидация конфига: мусор → RouterScopeError, состояние не меняется', async () => {
  const scope = makeScope();
  scope.setConfig('p', { mode: 'manual', manual: { coder: { provider: 'openai', model: 'm1' } } });
  assert.throws(() => scope.setConfig('p', { mode: 'turbo' }), RouterScopeError);
  assert.throws(() => scope.setConfig('p', { mode: 'manual' }), RouterScopeError); // manual без маппинга
  assert.throws(() => scope.setConfig('p', { mode: 'priority' }), RouterScopeError); // priority без chain
  assert.throws(() => scope.setConfig('p', { mode: 'manual', manual: { wizard: { provider: 'a', model: 'b' } } }), RouterScopeError);
  assert.throws(() => scope.setConfig('p', { mode: 'manual', manual: { coder: { provider: '', model: 'b' } } }), RouterScopeError);
  assert.throws(() => scope.setConfig('  ', { mode: 'manual', manual: { coder: { provider: 'a', model: 'b' } } }), RouterScopeError);
  // прежнее состояние живо
  const r = await scope.execute('p', req);
  assert.equal(r.modelUsed.model, 'm1');
});

test('validateProjectRouterConfig: валидные конфиги → пусто; причины детерминированы', () => {
  assert.deepEqual(validateProjectRouterConfig({ mode: 'manual', manual: { coder: { provider: 'a', model: 'b' } } }), []);
  assert.deepEqual(validateProjectRouterConfig({ mode: 'priority', chain: [{ provider: 'a', model: 'b' }] }), []);
  assert.deepEqual(validateProjectRouterConfig('мусор'), ['конфиг: объект { mode, manual?, chain? }']);
  const errors = validateProjectRouterConfig({ mode: 'manual', chain: [{}] });
  assert.ok(errors.some((e) => e.includes('manual-режим')));
  assert.ok(errors.some((e) => e.startsWith('chain[0]')));
});

test('конфиг хранится копией: мутация входа не меняет скоуп (детерминизм)', async () => {
  const scope = makeScope();
  const cfg = { mode: 'manual' as const, manual: { coder: { provider: 'openai', model: 'm1' } } };
  scope.setConfig('p', cfg);
  cfg.manual.coder.model = 'подмена';
  const r = await scope.execute('p', req);
  assert.equal(r.modelUsed.model, 'm1');
});
