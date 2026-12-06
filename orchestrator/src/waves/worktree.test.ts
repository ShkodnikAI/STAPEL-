import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, writeFileSync, readFileSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
import { createWorktree, commitWorktree, worktreeDiff, integrateWave, worktreeExists } from './worktree.ts';

const git = (cwd: string, args: string[]): string => {
  const r = spawnSync('git', args, { cwd, encoding: 'utf-8' });
  if (r.status !== 0) throw new Error('fixture git failed: ' + args.join(' ') + ' ' + r.stderr);
  return (r.stdout || '').trim();
};

function fixture(): { repo: string; base: string } {
  const repo = mkdtempSync(join(tmpdir(), 'stapel-wt-'));
  git(repo, ['init', '-q', '-b', 'main']);
  git(repo, ['config', 'user.name', 'fixture']);
  git(repo, ['config', 'user.email', 'fixture@local']);
  writeFileSync(join(repo, 'base.txt'), 'base\n');
  git(repo, ['add', '-A']);
  git(repo, ['commit', '-q', '-m', 'base']);
  return { repo, base: git(repo, ['rev-parse', 'HEAD']) };
}

test('createWorktree: detached на base, без новых веток; cleanup удаляет', () => {
  const { repo, base } = fixture();
  const wt = createWorktree(repo, 'W11-002', base);
  assert.ok(existsSync(wt.dir));
  assert.equal(git(wt.dir, ['rev-parse', 'HEAD']), base);
  assert.equal(git(repo, ['branch', '--list']).split('\n').filter(Boolean).length, 1);
  assert.ok(worktreeExists(repo, 'W11-002'));
  wt.cleanup();
  assert.ok(!worktreeExists(repo, 'W11-002'));
});

test('commitWorktree + worktreeDiff: коммит и патч относительно base', () => {
  const { repo, base } = fixture();
  const wt = createWorktree(repo, 't', base);
  writeFileSync(join(wt.dir, 'new.txt'), 'hello\n');
  const sha = commitWorktree(wt.dir, 'ticket t');
  assert.notEqual(sha, base);
  const diff = worktreeDiff(wt.dir, base);
  assert.ok(diff.includes('new.txt'));
  assert.ok(diff.includes('+hello'));
  wt.cleanup();
});

test('disjoint worktree → атомарный мерж: ОДИН коммит волны с обоими файлами', () => {
  const { repo, base } = fixture();
  const a = createWorktree(repo, 'a', base);
  const b = createWorktree(repo, 'b', base);
  writeFileSync(join(a.dir, 'a.txt'), 'A\n');
  writeFileSync(join(b.dir, 'b.txt'), 'B\n');
  const shaA = commitWorktree(a.dir, 'a');
  const shaB = commitWorktree(b.dir, 'b');
  a.cleanup();
  b.cleanup();
  const before = git(repo, ['rev-list', '--count', 'HEAD']);
  const res = integrateWave(repo, [shaA, shaB], 'wave W11');
  assert.equal(res.ok, true);
  assert.equal(git(repo, ['rev-list', '--count', 'HEAD']), String(Number(before) + 1));
  assert.equal(readFileSync(join(repo, 'a.txt'), 'utf-8'), 'A\n');
  assert.equal(readFileSync(join(repo, 'b.txt'), 'utf-8'), 'B\n');
  assert.equal(git(repo, ['status', '--porcelain']), '');
});

test('конфликт → ok:false + conflict sha; дерево и HEAD нетронуты (волна FAILED)', () => {
  const { repo, base } = fixture();
  const a = createWorktree(repo, 'a', base);
  const b = createWorktree(repo, 'b', base);
  writeFileSync(join(a.dir, 'base.txt'), 'A-version\n');
  writeFileSync(join(b.dir, 'base.txt'), 'B-version\n');
  const shaA = commitWorktree(a.dir, 'a');
  const shaB = commitWorktree(b.dir, 'b');
  a.cleanup();
  b.cleanup();
  const res = integrateWave(repo, [shaA, shaB], 'wave');
  assert.equal(res.ok, false);
  assert.equal(res.conflict, shaB);
  assert.equal(git(repo, ['rev-parse', 'HEAD']), base);
  assert.equal(readFileSync(join(repo, 'base.txt'), 'utf-8'), 'base\n');
  assert.equal(git(repo, ['status', '--porcelain']), '');
});

test('грязное интеграционное дерево → DIRTY_INTEGRATION_REPO', () => {
  const { repo, base } = fixture();
  writeFileSync(join(repo, 'dirty.txt'), 'x\n');
  assert.throws(() => integrateWave(repo, [], 'wave'), /DIRTY_INTEGRATION_REPO/);
});

test('пустой список коммитов → ok:true без нового коммита', () => {
  const { repo, base } = fixture();
  const res = integrateWave(repo, [], 'wave');
  assert.equal(res.ok, true);
  assert.equal(res.commit, base);
});
