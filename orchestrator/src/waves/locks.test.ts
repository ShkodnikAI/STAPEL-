import { test } from 'node:test';
import assert from 'node:assert/strict';
import { pathsIntersect, targetsIntersect, validateTargets, LockMatrix } from './locks.ts';

test('точные пути и префиксы директорий пересекаются', () => {
  assert.ok(pathsIntersect('src/a.ts', 'src/a.ts'));
  assert.ok(pathsIntersect('src', 'src/a.ts'));
  assert.ok(pathsIntersect('src/a.ts', 'src'));
  assert.ok(!pathsIntersect('src/a.ts', 'src/b.ts'));
  assert.ok(!pathsIntersect('src', 'src2/a.ts'));
});

test('glob dir/** покрывает пути и другие glob; ** покрывает всё', () => {
  assert.ok(pathsIntersect('workers/billing-worker/**', 'workers/billing-worker/src/x.ts'));
  assert.ok(pathsIntersect('workers/**', 'workers/billing-worker/**'));
  assert.ok(pathsIntersect('**', 'client/src/App.tsx'));
  assert.ok(!pathsIntersect('workers/billing-worker/**', 'workers/docs-worker/src/x.ts'));
  assert.ok(!pathsIntersect('client/**', 'orchestrator/src/a.ts'));
});

test('нормализация ./ и хвостовых слэшей', () => {
  assert.ok(pathsIntersect('./src/a.ts', 'src/a.ts'));
  assert.ok(pathsIntersect('src/', 'src/a.ts'));
});

test('targetsIntersect возвращает список пересечений; пустой = параллельно можно', () => {
  const hits = targetsIntersect(['src/a.ts', 'docs/x.md'], ['src/a.ts', 'client/b.ts']);
  assert.equal(hits.length, 1);
  assert.deepEqual(targetsIntersect(['src/a.ts'], ['src/b.ts']), []);
});

test('validateTargets: пересечение с forbidden — отклонение до мержа', () => {
  const v = validateTargets(['workers/billing-worker/src/x.ts'], ['workers/billing-worker/**']);
  assert.equal(v.length, 1);
  assert.deepEqual(validateTargets(['orchestrator/src/x.ts'], ['client/**']), []);
});

test('LockMatrix: конфликт с держателем → ok:false + конфликты; последовательно после release', () => {
  const m = new LockMatrix();
  assert.deepEqual(m.acquire('W11-001', ['src/a.ts']), { ok: true });
  const bad = m.acquire('W11-002', ['src/a.ts', 'src/b.ts']);
  assert.equal(bad.ok, false);
  if (!bad.ok) {
    assert.equal(bad.conflicts[0].ticket, 'W11-001');
    assert.equal(bad.conflicts[0].paths.length, 1);
  }
  assert.deepEqual(m.acquire('W11-003', ['src/c.ts']), { ok: true });
  m.release('W11-001');
  assert.deepEqual(m.acquire('W11-002', ['src/a.ts']), { ok: true });
  assert.equal(m.snapshot().length, 2);
});

test('LockMatrix: неизвестный release → LOCK_NOT_HELD; heldBy/snapshot', () => {
  const m = new LockMatrix();
  assert.throws(() => m.release('nope'), /LOCK_NOT_HELD/);
  assert.equal(m.heldBy('nope'), null);
  m.acquire('t', ['docs/**']);
  assert.deepEqual(m.heldBy('t'), ['docs/**']);
});

test('LockMatrix: glob-держатель блокирует точечный путь внутри', () => {
  const m = new LockMatrix();
  m.acquire('holder', ['workers/docs-worker/**']);
  const r = m.acquire('intruder', ['workers/docs-worker/src/postprocess.ts']);
  assert.equal(r.ok, false);
});
