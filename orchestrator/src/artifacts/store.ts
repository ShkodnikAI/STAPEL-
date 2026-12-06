/**
 * Artifact Store (L2): артефакты живут в репозитории пользователя, не в БД (ТЗ §4).
 * Принимает FileSpec[] (контракт HTTP/JSON с docs-worker), пишет и коммитит.
 * Защита от выхода путей за корень проекта.
 */
import { mkdir, writeFile } from 'node:fs/promises';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { join, resolve, sep } from 'node:path';

const execFileAsync = promisify(execFile);

export interface ArtifactFile {
  path: string;
  content: string;
}

export class ArtifactPathEscapeError extends Error {
  readonly code = 'ARTIFACT_PATH_ESCAPE';
  constructor(path: string) {
    super(`artifact path escapes project root: ${path}`);
    this.name = 'ArtifactPathEscapeError';
  }
}

export class ArtifactStore {
  constructor(private root: string) {}

  async writeProject(files: ArtifactFile[]): Promise<string[]> {
    const root = resolve(this.root);
    const written: string[] = [];
    for (const f of files) {
      const target = resolve(root, f.path);
      if (target !== root && !target.startsWith(root + sep)) throw new ArtifactPathEscapeError(f.path);
      await mkdir(join(target, '..'), { recursive: true });
      await writeFile(target, f.content, 'utf8');
      written.push(f.path);
    }
    return written;
  }

  private git(...args: string[]): Promise<{ stdout: string }> {
    return execFileAsync('git', args, { cwd: this.root });
  }

  /** Коммит артефактов в репозиторий проекта. Возвращает hash коммита. */
  async commit(message: string): Promise<string> {
    await this.git('init', '-q');
    await this.git('add', '-A');
    await this.git(
      '-c', 'user.name=Stapel Artifacts',
      '-c', 'user.email=artifacts@stapel.local',
      'commit', '-q', '-m', message,
    );
    const { stdout } = await this.git('rev-parse', 'HEAD');
    return stdout.trim();
  }

  async trackedFiles(): Promise<string[]> {
    const { stdout } = await this.git('ls-files');
    return stdout.split('\n').filter(Boolean);
  }
}
