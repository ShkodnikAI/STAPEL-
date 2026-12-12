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

  /**
   * MX-003 (наряд mlog №1063, ADR-0235): план волны по carrier-файлу.
   * Код возврата: 0 planned / 1 refusal / 2 usage / 3 planned-but-PAUSED.
   */
  wavePlan(carrier: string, extra: string[] = []): Promise<MlogResult> {
    return this.exec(['wave', 'plan', carrier, ...extra]);
  }
  /** MX-003: отчёт волны в Markdown. */
  waveReport(carrier: string, name: string, extra: string[] = []): Promise<MlogResult> {
    return this.exec(['wave', 'report', carrier, '--name', name, ...extra]);
  }

  /**
   * MX-006 (наряд mlog №1067): реестр скиллов Metalogos. Ставимся в
   * METALOGOS_SKILL_REGISTRY (путь задаёт вызывающий), бинарь пишет packs рядом.
   */
  skillAdd(pack: string): Promise<MlogResult> {
    return this.exec(['skill', 'add', pack]);
  }
  skillFind(query: string): Promise<MlogResult> {
    return this.exec(['skill', 'find', query]);
  }
  skillApprove(name: string, actor: string): Promise<MlogResult> {
    return this.exec(['skill', 'approve', name, '--actor', actor]);
  }
  skillList(): Promise<MlogResult> {
    return this.exec(['skill', 'list']);
  }

  /** MX-005 (наряд mlog №1065, ADR-0236): экспорт графа машины в .mlog flows. */
  graphCompile(graphFile: string, outFile: string): Promise<MlogResult> {
    return this.exec(['graph', 'compile', graphFile, '--out', outFile]);
  }
  graphParse(mlogFile: string, outFile: string): Promise<MlogResult> {
    return this.exec(['graph', 'parse', mlogFile, '--out', outFile]);
  }

}
