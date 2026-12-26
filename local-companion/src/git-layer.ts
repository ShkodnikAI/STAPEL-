/**
 * Git-слой компаньона (W23-003): «локальный GitHub» в полезном минимуме —
 * bare-репозиторий НА ПРОЕКТ в рабочей папке владельца (D:\AI_projectS\ по
 * умолчанию), история/чекауты офлайн, опора verified-checkpoint (W14-001) и
 * BASELINE для M11. НЕ дублирование хостинга: внешний GitHub остаётся системой
 * записи (граница V1). Граница безопасности: Metalogos держит .git/** в
 * HARD-deny записи (№475, проба W23-001) — исполняемый код проекта историю не
 * портит; git-операции делает хозяин (этот слой), а не программа.
 * Fail-closed: projectId — только слаг [a-z0-9-] (никаких '..'/абсолютных),
 * все пути — внутри rootDir; отказ git — честная ошибка с выводом (fail-loud),
 * без имитации. Exec инъектируется (паттерн companion.ts); дефолт — spawnSync
 * без shell. История принадлежит пользователю (Устав §3): слой работает в его
 * рабочей папке, наружу ничего не отправляет.
 */
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync } from 'node:fs';
import { join, resolve } from 'node:path';

export interface GitExecResult {
  rc: number;
  stdout: string;
  stderr: string;
}

export type GitExec = (argv: string[], cwd: string) => GitExecResult;

/** Дефолтный exec: spawnSync без shell (детерминированный argv, как в companion). */
export const defaultGitExec: GitExec = (argv, cwd) => {
  const r = spawnSync('git', argv, { cwd, encoding: 'utf-8', shell: false, timeout: 60_000 });
  if (r.error) return { rc: -1, stdout: '', stderr: `spawn git: ${r.error.message}` };
  return { rc: r.status ?? -1, stdout: r.stdout ?? '', stderr: r.stderr ?? '' };
};

export class GitLayerInputError extends Error {
  readonly code = 'GIT_LAYER_INPUT_INVALID';
  constructor(public reasons: string[]) {
    super('GIT_LAYER_INPUT_INVALID: ' + reasons.join('; '));
    this.name = 'GitLayerInputError';
  }
}

export class GitLayerError extends Error {
  readonly code = 'GIT_LAYER_FAILED';
  constructor(message: string, public rc: number, public stderr: string) {
    super(`GIT_LAYER_FAILED: ${message} (rc=${rc}): ${stderr.trim().slice(0, 400)}`);
    this.name = 'GitLayerError';
  }
}

/** projectId — слаг [a-z0-9][a-z0-9-]* (совместим с projectSlug W22-001); прочее → отказ. */
export function validateProjectId(projectId: string): string[] {
  if (typeof projectId !== 'string' || !/^[a-z0-9][a-z0-9-]*$/.test(projectId)) {
    return ['projectId: слаг [a-z0-9][a-z0-9-]* (без "..", без абсолютных путей)'];
  }
  return [];
}

export interface GitLayerOpts {
  /** Корень рабочей папки (allowlist компаньона); репозитории — <root>/<projectId>.git. */
  rootDir: string;
  exec?: GitExec;
  /** Идентичность коммитов слоя (история владельца, не агентства). */
  author?: { name: string; email: string };
}

export interface SnapshotResult {
  projectId: string;
  /** hash коммита; null — изменений нет (snapshot пуст, честно). */
  commit: string | null;
  message: string;
}

export interface HistoryEntry {
  commit: string;
  at: string;
  message: string;
}

export class ProjectGitLayer {
  private readonly exec: GitExec;
  private readonly author: { name: string; email: string };

  constructor(private opts: GitLayerOpts) {
    this.exec = opts.exec ?? defaultGitExec;
    this.author = opts.author ?? { name: 'Stapel companion', email: 'companion@stapel.local' };
    if (typeof opts.rootDir !== 'string' || opts.rootDir.trim() === '') {
      throw new GitLayerInputError(['rootDir: непустая строка']);
    }
  }

  /** Путь bare-репозитория проекта (детерминирован; валидация до конкатенации). */
  repoPath(projectId: string): string {
    const problems = validateProjectId(projectId);
    if (problems.length > 0) throw new GitLayerInputError(problems);
    return join(this.opts.rootDir, `${projectId}.git`);
  }

  /** Путь рабочего дерева проекта: <root>/<projectId>/ (рядом с репозиторием). */
  workDir(projectId: string): string {
    const problems = validateProjectId(projectId);
    if (problems.length > 0) throw new GitLayerInputError(problems);
    return join(this.opts.rootDir, projectId);
  }

  private run(projectId: string, argv: string[], cwd?: string): GitExecResult {
    const res = this.exec(argv, cwd ?? this.workDir(projectId));
    if (res.rc !== 0) throw new GitLayerError(argv.join(' '), res.rc, res.stderr);
    return res;
  }

  /** Создание проекта: bare-репозиторий + рабочее дерево (идемпотентно: существующий — не ошибка). */
  initProject(projectId: string): { repoPath: string; workDir: string; created: boolean } {
    const repoPath = this.repoPath(projectId);
    const workDir = this.workDir(projectId);
    const existed = existsSync(repoPath);
    if (!existed) {
      mkdirSync(this.opts.rootDir, { recursive: true });
      const res = this.exec(['init', '--bare', repoPath], this.opts.rootDir);
      if (res.rc !== 0) throw new GitLayerError('init --bare', res.rc, res.stderr);
    }
    mkdirSync(workDir, { recursive: true });
    return { repoPath, workDir, created: !existed };
  }

  /**
   * Снимок рабочего дерева в историю проекта: add -A + commit (пустой снимок —
   * честный null, без фальшивых коммитов). Возвращает hash.
   */
  snapshot(projectId: string, message: string): SnapshotResult {
    if (typeof message !== 'string' || message.trim() === '') {
      throw new GitLayerInputError(['message: непустая строка']);
    }
    if (!existsSync(this.repoPath(projectId))) this.initProject(projectId);
    const gitDir = this.repoPath(projectId);
    const workDir = this.workDir(projectId);
    const base = ['--git-dir', gitDir, '--work-tree', workDir];
    this.run(projectId, [...base, 'add', '-A'], workDir);
    const status = this.exec([...base, 'diff', '--cached', '--quiet'], workDir);
    if (status.rc === 0) return { projectId, commit: null, message }; // изменений нет
    if (status.rc !== 1) throw new GitLayerError('diff --cached --quiet', status.rc, status.stderr);
    this.run(projectId, [
      ...base, '-c', `user.name=${this.author.name}`, '-c', `user.email=${this.author.email}`,
      'commit', '-m', message,
    ], workDir);
    const hash = this.run(projectId, [...base, 'rev-parse', 'HEAD'], workDir).stdout.trim();
    return { projectId, commit: hash, message };
  }

  /** История проекта (новые сверху); формат — machine-readable, без разбора свободных полей. */
  history(projectId: string, limit = 50): HistoryEntry[] {
    const gitDir = this.repoPath(projectId);
    const workDir = this.workDir(projectId);
    const res = this.exec(
      ['--git-dir', gitDir, '--work-tree', workDir, 'log', `--max-count=${limit}`, '--format=%H%x1f%cI%x1f%s'],
      workDir,
    );
    if (res.rc !== 0) {
      // Пустая история (нет коммитов) — честный пустой список, не ошибка.
      if (res.stderr.includes('does not have any commits') || res.stderr.includes('bad default revision')) return [];
      throw new GitLayerError('log', res.rc, res.stderr);
    }
    return res.stdout.split('\n').filter((l) => l.trim() !== '').map((line) => {
      const [commit, at, ...rest] = line.split('\x1f');
      return { commit, at, message: rest.join('\x1f') };
    });
  }

  /**
   * Чекаут снимка в отдельный каталог (карантин принятого кода / BASELINE M11):
   * <root>/<projectId>-checkout-<hash8>. Каталог не перезаписывается —
   * существующий → отказ (fail-closed, без молчаливого затирания).
   */
  checkoutSnapshot(projectId: string, commit: string): string {
    if (typeof commit !== 'string' || !/^[0-9a-f]{7,40}$/.test(commit)) {
      throw new GitLayerInputError(['commit: hex 7..40 символов']);
    }
    const target = join(this.opts.rootDir, `${projectId}-checkout-${commit.slice(0, 8)}`);
    if (existsSync(target)) {
      throw new GitLayerInputError([`каталог чекаута уже существует: ${target} (перезапись запрещена)`]);
    }
    mkdirSync(target, { recursive: true });
    this.run(projectId, [
      '--git-dir', this.repoPath(projectId), '--work-tree', target,
      'checkout', commit, '--', '.',
    ], target);
    return resolve(target);
  }
}
