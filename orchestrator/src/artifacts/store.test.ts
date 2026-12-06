import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { ArtifactStore, ArtifactPathEscapeError } from './store.ts';

const FIXTURES = [
  { path: 'docs/CONTEXT.md', content: '# CONTEXT\n\n[Устав](PROJECT_CHARTER.md)\n' },
  { path: 'docs/PROJECT_CHARTER.md', content: '# Устав\n\n[Состояние](CONTEXT.md)\n' },
];

test('writeProject создаёт вложенные файлы', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'stapel-art-'));
  const store = new ArtifactStore(dir);
  const written = await store.writeProject(FIXTURES);
  assert.deepEqual(written, ['docs/CONTEXT.md', 'docs/PROJECT_CHARTER.md']);
  assert.ok(readFileSync(join(dir, 'docs/CONTEXT.md'), 'utf8').includes('# CONTEXT'));
});

test('path escape за корень отклоняется', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'stapel-art-'));
  const store = new ArtifactStore(dir);
  await assert.rejects(
    () => store.writeProject([{ path: '../evil.md', content: 'x' }]),
    (e: unknown) => e instanceof ArtifactPathEscapeError && e.code === 'ARTIFACT_PATH_ESCAPE',
  );
});

test('commit: артефакты в git репозитории проекта, hash возвращается', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'stapel-art-'));
  const store = new ArtifactStore(dir);
  await store.writeProject(FIXTURES);
  const hash = await store.commit('artifacts: scaffold');
  assert.match(hash, /^[0-9a-f]{40}$/);
  const tracked = await store.trackedFiles();
  assert.ok(tracked.includes('docs/CONTEXT.md'));
  assert.ok(tracked.includes('docs/PROJECT_CHARTER.md'));
});

test('повторный коммит после изменений даёт новый hash', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'stapel-art-'));
  const store = new ArtifactStore(dir);
  await store.writeProject(FIXTURES);
  const h1 = await store.commit('artifacts: first');
  await store.writeProject([{ path: 'docs/CONTEXT.md', content: '# CONTEXT v2\n' }]);
  const h2 = await store.commit('artifacts: second');
  assert.notEqual(h1, h2);
});
