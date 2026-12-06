/**
 * Изолированные git worktree + атомарный мерж волны (L2, ТЗ §7.3–7.5).
 * Worktree — detached (без новых веток). Мерж волны: merge --squash каждого
 * коммита + ОДИН коммит; конфликт → abort + reset, дерево нетронуто (FAILED).
 */
import { spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { join } from 'node:path';

export interface Worktree {
  ticketId: string;
  dir: string;
  base: string;
  cleanup: () => void;
}

function git(cwd: string, args: string[]): string {
  const r = spawnSync('git', args, { cwd, encoding: 'utf-8' });
  if (r.status !== 0) throw new Error('GIT_FAILED: git ' + args.join(' ') + ' :: ' + (r.stderr || '').trim());
  return (r.stdout || '').trim();
}

export function createWorktree(repo: string, ticketId: string, base: string): Worktree {
  const dir = join(repo, '.worktrees', ticketId);
  git(repo, ['worktree', 'add', '--detach', dir, base]);
  return {
    ticketId,
    dir,
    base,
    cleanup: () => {
      git(repo, ['worktree', 'remove', '--force', dir]);
    },
  };
}

export function commitWorktree(dir: string, message: string): string {
  git(dir, ['add', '-A']);
  git(dir, ['-c', 'user.name=STAPEL Agent', '-c', 'user.email=agent@stapel.local', 'commit', '-q', '-m', message]);
  return git(dir, ['rev-parse', 'HEAD']);
}

export function worktreeDiff(dir: string, base: string): string {
  return git(dir, ['diff', base, 'HEAD']);
}

export interface IntegrateResult {
  ok: boolean;
  commit?: string;
  conflict?: string;
}

/** Атомарный мерж волны: один коммит со всеми коммитами нарядов; конфликт → FAILED, дерево чисто. */
export function integrateWave(repo: string, shas: string[], message: string): IntegrateResult {
  if (git(repo, ['status', '--porcelain']) !== '') throw new Error('DIRTY_INTEGRATION_REPO: интеграционное дерево должно быть чистым');
  const head = git(repo, ['rev-parse', 'HEAD']);
  for (const sha of shas) {
    const r = spawnSync('git', ['merge', '--squash', sha], { cwd: repo, encoding: 'utf-8' });
    if (r.status !== 0) {
      spawnSync('git', ['merge', '--abort'], { cwd: repo, encoding: 'utf-8' });
      spawnSync('git', ['reset', '--hard', head], { cwd: repo, encoding: 'utf-8' });
      return { ok: false, conflict: sha };
    }
  }
  if (shas.length === 0) return { ok: true, commit: head };
  git(repo, ['-c', 'user.name=STAPEL Agent', '-c', 'user.email=agent@stapel.local', 'commit', '-q', '-m', message]);
  return { ok: true, commit: git(repo, ['rev-parse', 'HEAD']) };
}

export function worktreeExists(repo: string, ticketId: string): boolean {
  return existsSync(join(repo, '.worktrees', ticketId));
}
