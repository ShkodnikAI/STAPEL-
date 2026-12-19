import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { MarkdownMemory } from './markdown.ts';
import { BudgetLedger } from '../budget/ledger.ts';
import { ModelRouter } from '../router/router.ts';
import { EchoProvider, ScriptedProvider } from '../router/providers.ts';
import { FactorySession } from './hot-swap.ts';
import type { ChatRequest } from '../router/types.ts';

const req: ChatRequest = { role: 'coder', messages: [{ role: 'user', content: 'делай шаг' }] };
const A = { provider: 'a', model: 'm1' };
const B = { provider: 'b', model: 'm2' };
const cursor = { step: 0, ticketId: 'W04-003', waveId: 'W04_M4', project: 'stapel' };

const setup = () => {
  const memory = new MarkdownMemory(mkdtempSync(join(tmpdir(), 'stapel-swap-')));
  const ledger = new BudgetLedger();
  const routerA = new ModelRouter(new Map([['a', new EchoProvider('a')]]), { mode: 'priority', chain: [A] });
  return { memory, ledger, session: new FactorySession(memory, ledger, routerA, { ...cursor }) };
};

test('step: журнал, секция состояния, ledger и курсор накапливаются', async () => {
  const { memory, ledger, session } = setup();
  await session.step(req);
  await session.step(req);
  assert.equal(session.cursor.step, 2);
  assert.equal(memory.readJournal(), 'step 0: a/m1\nstep 1: a/m1\n');
  assert.ok(memory.readContext().includes('шаг 1 завершён на a/m1'));
  assert.equal(ledger.totals({ ticketId: 'W04-003' }).attempts, 2);
});

test('pause → swap → resume: контекст цел, курсор восстановлен, шаг на новом провайдере', async () => {
  const { memory, ledger, session } = setup();
  await session.step(req);
  const contextBefore = memory.readContext();
  const path = session.pause();
  const snap = JSON.parse(readFileSync(path, 'utf-8'));
  assert.equal(snap.cursor.step, 1);
  assert.equal(snap.context, contextBefore);

  const routerB = new ModelRouter(new Map([['b', new EchoProvider('b')]]), { mode: 'priority', chain: [B] });
  session.swap(routerB);
  session.cursor = { ...cursor, step: 99 }; // имитация потери курсора в памяти процесса
  session.resume();
  assert.equal(session.cursor.step, 1);
  assert.equal(memory.readContext(), contextBefore);

  const res = await session.step(req);
  assert.deepEqual(res.modelUsed, B);
  assert.equal(session.cursor.step, 2);
  assert.equal(memory.readJournal(), 'step 0: a/m1\nstep 1: b/m2\n');
  assert.equal(ledger.totals({ ticketId: 'W04-003' }).attempts, 2); // ledger сквозной
});

test('swap на роутер с отказавшим старым провайдером: fallback продолжает задачу', async () => {
  const { memory, session } = setup();
  await session.step(req);
  session.pause();
  const routerFail = new ModelRouter(
    new Map([['a', new ScriptedProvider('a', [500])], ['b', new EchoProvider('b')]]),
    { mode: 'priority', chain: [A, B] },
  );
  session.swap(routerFail);
  session.resume();
  const res = await session.step(req);
  assert.deepEqual(res.modelUsed, B);
  assert.ok(memory.readJournal().includes('step 1: b/m2'));
});

test('resume без снимка → NO_SNAPSHOT', () => {
  const { session } = setup();
  assert.throws(() => session.resume(), /NO_SNAPSHOT/);
});

test('verifiedSwap: checkpoint создан и проверен, swap состоялся, курсор цел', async () => {
  const { memory, session } = setup();
  await session.step(req);
  const routerB = new ModelRouter(new Map([['b', new EchoProvider('b')]]), { mode: 'priority', chain: [B] });
  session.verifiedSwap(routerB);
  assert.ok(existsSync(join(memory.rootDir, 'checkpoint.json')));
  const manifest = JSON.parse(readFileSync(join(memory.rootDir, 'checkpoint.json'), 'utf-8'));
  assert.equal(manifest.cursor.step, 1);
  assert.ok(manifest.entries.some((e: { file: string }) => e.file === 'state.json'));
  const res = await session.step(req);
  assert.deepEqual(res.modelUsed, B);
  assert.equal(session.cursor.step, 2);
});

test('verifiedSwap: провал verify → CHECKPOINT_VERIFY_FAILED, старый роутер нетронут', async () => {
  const { session } = setup();
  await session.step(req);
  const routerB = new ModelRouter(new Map([['b', new EchoProvider('b')]]), { mode: 'priority', chain: [B] });
  assert.throws(
    () => session.verifiedSwap(routerB, () => ({ ok: false, failures: ['CONTEXT.md:sha256'] })),
    /CHECKPOINT_VERIFY_FAILED: CONTEXT\.md:sha256/,
  );
  const res = await session.step(req); // teardown не произошёл — работает старый провайдер
  assert.deepEqual(res.modelUsed, A);
});

// --- W19-005: типизированный провал verify + prune с новым чекпоинтом ---------

import { CheckpointVerifyFailedError } from './hot-swap.ts';
import { MemoryHygiene } from './hygiene.ts';
import { verifyCheckpoint } from './checkpoint.ts';

test('W19-005: провал verify → CheckpointVerifyFailedError типом, failures внутри', () => {
  const { session } = setup();
  const routerB = new ModelRouter(new Map([['b', new EchoProvider('b')]]), { mode: 'priority', chain: [B] });
  assert.throws(
    () => session.verifiedSwap(routerB, () => ({ ok: false, failures: ['state.json:sha256', 'MEMORY.md:frontier'] })),
    (e: unknown) => e instanceof CheckpointVerifyFailedError
      && e.code === 'CHECKPOINT_VERIFY_FAILED'
      && e.failures.length === 2,
  );
  assert.equal(session.currentRouter().candidates('coder')[0].provider, 'a'); // старый цел
});

test('W19-005: pruneAndRecheckpoint — work-log удалён, новый чекпоинт верифицируется', async () => {
  const { memory, session } = setup();
  await session.step(req);
  const hygiene = new MemoryHygiene(memory);
  // work-log попадает в журнал сырым append (admission remember его отклоняет);
  // prune гигиены удаляет именно такие строки завершённой работы
  memory.appendJournal('fix: сделана интеграция verifiedSwap');
  const first = session.pruneAndRecheckpoint(hygiene);
  assert.deepEqual(first.removed, ['fix: сделана интеграция verifiedSwap']);
  assert.ok(first.manifest);
  assert.ok(!memory.readJournal().includes('fix: сделана интеграция'));
  assert.ok(memory.readJournal().includes('step 0:'));
  assert.equal(verifyCheckpoint(memory.rootDir, first.manifest).ok, true);
  const second = session.pruneAndRecheckpoint(hygiene);
  assert.deepEqual(second.removed, []);
  assert.equal(second.manifest, null); // нечего удалять — журнал не переписывается
});
