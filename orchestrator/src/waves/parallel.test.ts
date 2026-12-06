import { test } from 'node:test';
import assert from 'node:assert/strict';
import { runWaveParallel, type ParallelTicket } from './parallel.ts';

const T = (id: string, targets: string[], requires: string[] = []): ParallelTicket => ({
  id, wave_id: 'W11_M9', status: 'PENDING', requires, target_files: targets,
});

function fakeDeps() {
  let n = 0;
  const integrated: string[][] = [];
  return {
    integrated,
    deps: {
      create: (_r: string, id: string) => ({ dir: '/fake/' + id, cleanup: () => {} }),
      commit: () => 'sha' + ++n,
      integrate: (_r: string, shas: string[]) => {
        integrated.push(shas);
        return { ok: true, commit: 'wave-sha' };
      },
    },
  };
}

const okExec = async () => ({ gatesPass: true });

test('disjoint targets → один параллельный батч, атомарный мерж всех коммитов', async () => {
  const f = fakeDeps();
  let active = 0;
  let maxActive = 0;
  const res = await runWaveParallel({
    repo: '/fake', base: 'b', waveId: 'W11_M9',
    tickets: [T('W11-001', ['src/a.ts']), T('W11-002', ['src/b.ts'])],
    exec: async () => {
      active++;
      maxActive = Math.max(maxActive, active);
      await new Promise((r) => setImmediate(r));
      active--;
      return { gatesPass: true };
    },
    deps: f.deps,
  });
  assert.equal(res.status, 'DONE');
  assert.deepEqual(res.batches, [['W11-001', 'W11-002']]);
  assert.equal(maxActive, 2);
  assert.deepEqual(f.integrated, [['sha1', 'sha2']]);
  assert.equal(res.merged, 'wave-sha');
});

test('пересечение target_files → строго последовательно (два батча)', async () => {
  const f = fakeDeps();
  let active = 0;
  let maxActive = 0;
  const res = await runWaveParallel({
    repo: '/fake', base: 'b', waveId: 'W11_M9',
    tickets: [T('W11-001', ['src/a.ts']), T('W11-002', ['src/a.ts', 'src/b.ts'])],
    exec: async () => {
      active++;
      maxActive = Math.max(maxActive, active);
      await new Promise((r) => setImmediate(r));
      active--;
      return { gatesPass: true };
    },
    deps: f.deps,
  });
  assert.equal(res.status, 'DONE');
  assert.deepEqual(res.batches, [['W11-001'], ['W11-002']]);
  assert.equal(maxActive, 1);
});

test('requires → порядок даже без пересечений', async () => {
  const f = fakeDeps();
  const res = await runWaveParallel({
    repo: '/fake', base: 'b', waveId: 'W11_M9',
    tickets: [T('W11-002', ['src/b.ts'], ['W11-001']), T('W11-001', ['src/a.ts'])],
    exec: okExec, deps: f.deps,
  });
  assert.deepEqual(res.batches, [['W11-001'], ['W11-002']]);
  assert.deepEqual(res.order, ['W11-001', 'W11-002']);
});

test('провал гейтов → волна FAILED + эскалация, мержа нет (не готова частично)', async () => {
  const f = fakeDeps();
  const res = await runWaveParallel({
    repo: '/fake', base: 'b', waveId: 'W11_M9',
    tickets: [T('W11-001', ['src/a.ts']), T('W11-002', ['src/b.ts'])],
    exec: async (t) => ({ gatesPass: t.id !== 'W11-002', detail: 'gate 03 red' }),
    deps: f.deps,
  });
  assert.equal(res.status, 'FAILED');
  assert.equal(res.escalation!.reason, 'GATES_FAILED');
  assert.equal(res.escalation!.ticket, 'W11-002');
  assert.deepEqual(f.integrated, []);
});

test('targets × forbidden → FAILED PERMISSION до exec', async () => {
  const f = fakeDeps();
  let called = 0;
  const res = await runWaveParallel({
    repo: '/fake', base: 'b', waveId: 'W11_M9',
    tickets: [{ ...T('W11-001', ['workers/billing-worker/src/x.ts']), forbidden_files: ['workers/billing-worker/**'] }],
    exec: async () => { called++; return { gatesPass: true }; },
    deps: f.deps,
  });
  assert.equal(res.status, 'FAILED');
  assert.equal(res.escalation!.reason, 'PERMISSION');
  assert.equal(called, 0);
});

test('конфликт мержа → FAILED CONFLICT; неизвестный requires → PLAN_BLOCKED', async () => {
  const res = await runWaveParallel({
    repo: '/fake', base: 'b', waveId: 'W11_M9',
    tickets: [T('W11-001', ['src/a.ts'])],
    exec: okExec,
    deps: {
      create: (_r, id) => ({ dir: '/fake/' + id, cleanup: () => {} }),
      commit: () => 'sha1',
      integrate: () => ({ ok: false, conflict: 'sha1' }),
    },
  });
  assert.equal(res.status, 'FAILED');
  assert.equal(res.escalation!.reason, 'CONFLICT');
  const blocked = await runWaveParallel({
    repo: '/fake', base: 'b', waveId: 'W11_M9',
    tickets: [T('W11-001', ['src/a.ts'], ['W99-999'])],
    exec: okExec, deps: fakeDeps().deps,
  });
  assert.equal(blocked.status, 'FAILED');
  assert.equal(blocked.escalation!.reason, 'PLAN_BLOCKED');
});
