/**
 * Тонкий клиент runtime Metalogos (L2): spawn mlog CLI (run/check/audit/version).
 * Агентные шаги Стапеля исполняются в mlog, а не в самописном ядре (Metalogos-first).
 * Бинарь вне git: scripts/fetch-mlog.sh, путь через MLOG_BIN.
 */
import { spawn } from 'node:child_process';
import { writeFileSync, mkdtempSync, rmSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

export interface MlogResult {
  code: number;
  stdout: string;
  stderr: string;
}

export interface MlogClientOpts {
  env?: Record<string, string>;
  cwd?: string;
}

export class MlogClient {
  constructor(public binPath: string, private opts: MlogClientOpts = {}) {}

  static fromEnv(env: NodeJS.ProcessEnv = process.env): MlogClient | null {
    const bin = env.MLOG_BIN;
    if (!bin || !existsSync(bin)) return null;
    return new MlogClient(bin);
  }

  private exec(args: string[]): Promise<MlogResult> {
    return new Promise((resolve, reject) => {
      const p = spawn(this.binPath, args, {
        env: { ...process.env, ...this.opts.env },
        cwd: this.opts.cwd,
      });
      let stdout = '';
      let stderr = '';
      p.stdout.on('data', (d) => (stdout += d));
      p.stderr.on('data', (d) => (stderr += d));
      p.on('error', reject);
      p.on('close', (code) => resolve({ code: code ?? -1, stdout, stderr }));
    });
  }

  private withSource<T>(source: string, fn: (file: string) => Promise<T>): Promise<T> {
    const dir = mkdtempSync(join(tmpdir(), 'stapel-mlog-'));
    const file = join(dir, 'step.mlog');
    writeFileSync(file, source, 'utf-8');
    return fn(file).finally(() => rmSync(dir, { recursive: true, force: true }));
  }

  version(): Promise<MlogResult> {
    return this.exec(['--version']);
  }
  runSource(source: string): Promise<MlogResult> {
    return this.withSource(source, (f) => this.exec(['run', f]));
  }
  checkSource(source: string): Promise<MlogResult> {
    return this.withSource(source, (f) => this.exec(['check', f]));
  }
  auditSource(source: string): Promise<MlogResult> {
    return this.withSource(source, (f) => this.exec(['audit', f]));
  }
}
