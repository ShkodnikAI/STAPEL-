/**
 * Git-слой компаньона (W23-003): тесты на РЕАЛЬНОМ git (2.39+ в песочнице
 * агента; на машине владельца — системный git). Детерминизм: фиксированный
 * author, без push/remote (слой локальный — внешний GitHub остаётся системой
 * записи). Fail-closed матрица: слаг projectId, пустой снимок, существующий
 * каталог чекаута, провал exec.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import {
  ProjectGitLayer, validateProjectId, defaultGitExec,
  GitLayerInputError, GitLayerError, type GitExec,
} from './git-layer.ts';

const dirs: string[] = [];
function root(): string {
  const d = mkdtempSync(join(tmpdir(), 'stapel-gitlayer-'));
  dirs.push(d);
  return d;
}
process.on('exit', () => { for (const d of dirs) rmSync(d, { recursive: true, force: true }); });

let gitAvailable = true;
try {
  execFileSync('git', ['--version'], { encoding: 'utf-8' });
} catch {
  gitAvailable = false;
}
const skip = gitAvailable ? false : 'системный git недоступен — живые тесты git-слоя не исполнить';

function makeLayer(rootDir = root()): ProjectGitLayer {
  return new ProjectGitLayer({ rootDir, author: { name: 'Test Owner', email: 'owner@stapel.local' } });
}

test('validateProjectId: слаг принимается; "..", абсолютные, пустые, uppercase — отказ', () => {
  assert.deepEqual(validateProjectId('stapel-mvp'), []);
  assert.deepEqual(validateProjectId('a1'), []);
  for (const bad of ['', '..', '../x', '/abs', 'A', 'with space', 'x.git', '-lead']) {
    assert.equal(validateProjectId(bad).length, 1, bad);
  }
});

test('repoPath/workDir: невалидный projectId → GitLayerInputError до конкатенации', () => {
  const layer = makeLayer();
  assert.throws(() => layer.repoPath('../escape'), GitLayerInputError);
  assert.throws(() => layer.workDir('/abs'), GitLayerInputError);
});

test('initProject: bare-репозиторий + рабочее дерево; идемпотентно (created=false)', { skip }, () => {
  const layer = makeLayer();
  const a = layer.initProject('demo');
  assert.equal(a.created, true);
  assert.ok(existsSync(join(a.repoPath, 'HEAD'))); // признак bare-репо
  assert.ok(existsSync(a.workDir));
  const b = layer.initProject('demo');
  assert.equal(b.created, false);
});

test('snapshot: файл рабочего дерева → коммит в истории; пустой снимок → честный null', { skip }, () => {
  const layer = makeLayer();
  layer.initProject('proj');
  writeFileSync(join(layer.workDir('proj'), 'main.py'), 'print("hello")\n', 'utf8');
  const s1 = layer.snapshot('proj', 'первый снимок');
  assert.ok(s1.commit && /^[0-9a-f]{40}$/.test(s1.commit), s1.commit ?? 'null');
  const s2 = layer.snapshot('proj', 'пусто');
  assert.equal(s2.commit, null); // изменений нет — фальшивого коммита нет
  writeFileSync(join(layer.workDir('proj'), 'main.py'), 'print("v2")\n', 'utf8');
  const s3 = layer.snapshot('proj', 'второй снимок');
  assert.ok(s3.commit && s3.commit !== s1.commit);
  const hist = layer.history('proj');
  assert.equal(hist.length, 2);
  assert.equal(hist[0].message, 'второй снимок'); // новые сверху
  assert.equal(hist[1].message, 'первый снимок');
  assert.equal(hist[0].commit, s3.commit);
});

test('snapshot: пустое message → GitLayerInputError (fail-closed)', { skip }, () => {
  const layer = makeLayer();
  layer.initProject('proj');
  assert.throws(() => layer.snapshot('proj', '  '), GitLayerInputError);
});

test('checkoutSnapshot: снимок в отдельный каталог; существующий каталог → отказ (без затирания)', { skip }, () => {
  const layer = makeLayer();
  layer.initProject('proj');
  writeFileSync(join(layer.workDir('proj'), 'a.txt'), 'v1', 'utf8');
  const s1 = layer.snapshot('proj', 'v1');
  writeFileSync(join(layer.workDir('proj'), 'a.txt'), 'v2', 'utf8');
  layer.snapshot('proj', 'v2');
  const dir = layer.checkoutSnapshot('proj', s1.commit!);
  assert.equal(readFileSync(join(dir, 'a.txt'), 'utf8'), 'v1'); // изолированный снимок v1
  assert.throws(() => layer.checkoutSnapshot('proj', s1.commit!), GitLayerInputError); // перезапись запрещена
  assert.throws(() => layer.checkoutSnapshot('proj', 'zzz'), GitLayerInputError);
});

test('history: пустой репозиторий → честный пустой список (не ошибка)', { skip }, () => {
  const layer = makeLayer();
  layer.initProject('fresh');
  assert.deepEqual(layer.history('fresh'), []);
});

test('fail-loud: провал git → GitLayerError с rc и stderr (без имитации)', () => {
  const brokenExec: GitExec = (argv) => ({ rc: 128, stdout: '', stderr: `fatal: ${argv.join(' ')} — сломано` });
  const layer = new ProjectGitLayer({ rootDir: root(), exec: brokenExec });
  assert.throws(() => layer.initProject('proj'), (e: unknown) =>
    e instanceof GitLayerError && e.rc === 128 && e.stderr.includes('сломано'));
});

test('defaultGitExec экспортируется (injectable-паттерн companion сохранён)', () => {
  assert.equal(typeof defaultGitExec, 'function');
});
