/**
 * Gate Runner (L2): исполняет .gates/manifest.yaml, пробрасывает exit codes,
 * stderr и таймауты. BLOCKING-провал = FAILED волны/наряда (ТЗ §8).
 * Скрипты гейтов только читают (кроме автоформаттера) — runner их не модифицирует.
 */
import { readFileSync } from 'node:fs';
import { spawn } from 'node:child_process';
import { join, isAbsolute, dirname, resolve } from 'node:path';
import { pathToFileURL, fileURLToPath } from 'node:url';
import YAML from 'yaml';
import { deriveGateOutcome, gateCode, verdictCode } from './codes.ts';

export interface GateSpec {
  id: string;
  script: string;
  timeout_sec?: number;
  severity: 'BLOCKING' | 'WARNING';
  args?: string[];
  description?: string;
}

export interface GateResult {
  id: string;
  severity: 'BLOCKING' | 'WARNING';
  exitCode: number | null;
  timedOut: boolean;
  stdout: string;
  stderr: string;
  /** Машинный код исхода `<gate_id>_<outcome>` (W20-003); опционально — для совместимости с ручными литералами. */
  code?: string;
}

export function loadManifest(repoRoot: string): GateSpec[] {
  const doc = YAML.parse(readFileSync(join(repoRoot, '.gates', 'manifest.yaml'), 'utf8'));
  return doc.gates as GateSpec[];
}

export function runGate(
  repoRoot: string,
  gate: GateSpec,
  opts: { args?: string[]; timeoutSec?: number } = {},
): Promise<GateResult> {
  const script = isAbsolute(gate.script) ? gate.script : join(repoRoot, '.gates', gate.script);
  const argv = [...(gate.args ?? []), ...(opts.args ?? [])];
  const cmd = gate.script.endsWith('.py') ? ['python3', script, ...argv] : ['bash', script, ...argv];
  const timeoutSec = opts.timeoutSec ?? gate.timeout_sec ?? 60;
  return new Promise((resolve) => {
    const child = spawn(cmd[0], cmd.slice(1), { cwd: repoRoot, stdio: ['ignore', 'pipe', 'pipe'] });
    let stdout = '';
    let stderr = '';
    let timedOut = false;
    const timer = setTimeout(() => {
      timedOut = true;
      child.kill('SIGKILL');
    }, timeoutSec * 1000);
    child.stdout.on('data', (d) => (stdout += d.toString()));
    child.stderr.on('data', (d) => (stderr += d.toString()));
    child.on('error', (e) => {
      clearTimeout(timer);
      resolve({
        id: gate.id,
        severity: gate.severity,
        exitCode: null,
        timedOut,
        stdout,
        stderr: stderr + String(e),
        code: gateCode(gate.id, 'spawn_error'),
      });
    });
    child.on('close', (code) => {
      clearTimeout(timer);
      const result: GateResult = {
        id: gate.id,
        severity: gate.severity,
        exitCode: code,
        timedOut,
        stdout,
        stderr,
      };
      result.code = gateCode(gate.id, deriveGateOutcome(result));
      resolve(result);
    });
  });
}

export async function runGates(
  repoRoot: string,
  opts: {
    only?: string[];
    args?: Record<string, string[]>;
    timeoutSec?: number;
    manifest?: GateSpec[];
  } = {},
): Promise<GateResult[]> {
  const gates = (opts.manifest ?? loadManifest(repoRoot)).filter((g) => !opts.only || opts.only.includes(g.id));
  const results: GateResult[] = [];
  for (const g of gates) {
    results.push(await runGate(repoRoot, g, { args: opts.args?.[g.id], timeoutSec: opts.timeoutSec }));
  }
  return results;
}

/** BLOCKING-провал или таймаут = FAILED; WARNING не блокирует (ТЗ §8). */
export function verdict(results: GateResult[]): 'PASS' | 'FAILED' {
  return results.some((r) => r.severity === 'BLOCKING' && (r.timedOut || r.exitCode !== 0)) ? 'FAILED' : 'PASS';
}

/** Контракт попыток: исчерпан ли budget.max_attempts (эскалация человеку, ТЗ §8). */
export function attemptsExhausted(budget: { max_attempts: number }, attemptsSoFar: number): boolean {
  return attemptsSoFar >= budget.max_attempts;
}

async function main(): Promise<void> {
  const here = dirname(fileURLToPath(import.meta.url));
  const repoRoot = process.argv[2] ? resolve(process.argv[2]) : join(here, '..', '..', '..');
  const results = await runGates(repoRoot);
  for (const r of results) {
    console.log(`${r.id}: exit=${r.exitCode} timedOut=${r.timedOut} severity=${r.severity} code=${r.code ?? 'no_code'}`);
    if (r.stderr.trim()) console.error(r.stderr.trim());
  }
  const v = verdict(results);
  console.log(`verdict: ${v} (verdict_code=${verdictCode(v)})`);
  process.exit(v === 'FAILED' ? 1 : 0);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main();
}
