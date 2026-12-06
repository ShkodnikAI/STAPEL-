/**
 * Патологоанатом (L3, ТЗ S3): on-demand, stateless. Вход local | git URL →
 * карантинный clone → инвентаризация → as-is прогоны → 5 критериев → вердикт.
 * Воркер изолирован: не импортирует L2 (общение только HTTP/JSON на уровне системы).
 */
import { spawn } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { inventory, type Inventory } from './inventory.ts';
import { score, average, verdict, type AsIs, type Scores, type Verdict } from './score.ts';

export interface AutopsyInput {
  kind: 'local' | 'git';
  path?: string;
  url?: string;
}

export interface AutopsyReport {
  source: string;
  inventory: Inventory;
  asIs: AsIs;
  scores: Scores;
  average: number;
  verdict: Verdict;
}

const exec = (cmd: string, args: string[], cwd?: string, timeoutMs = 60_000): Promise<number> =>
  new Promise((resolve) => {
    const p = spawn(cmd, args, { cwd, shell: false });
    const t = setTimeout(() => p.kill('SIGKILL'), timeoutMs);
    p.on('error', () => { clearTimeout(t); resolve(-1); });
    p.on('close', (code) => { clearTimeout(t); resolve(code ?? -1); });
  });

export async function runAsIs(dir: string, inv: Inventory): Promise<AsIs> {
  if (!inv.manifest || inv.scripts.length === 0) {
    return { runs: [], reason: 'NO_MANIFEST_OR_SCRIPTS: as-is прогоны пропущены (нечего запускать)' };
  }
  const runs: AsIs['runs'] = [];
  for (const s of ['build', 'test', 'lint']) {
    if (!inv.scripts.includes(s)) {
      runs.push({ script: s, code: -1, skipped: true });
      continue;
    }
    runs.push({ script: s, code: await exec('npm', ['run', s, '--if-present'], dir) });
  }
  return { runs };
}

export async function autopsy(input: AutopsyInput): Promise<AutopsyReport> {
  let dir: string;
  let quarantine: string | null = null;
  let source: string;
  if (input.kind === 'git') {
    if (!input.url) throw new Error('AUTOPSY_INPUT: git kind requires url');
    quarantine = mkdtempSync(join(tmpdir(), 'stapel-quarantine-'));
    dir = join(quarantine, 'repo');
    const code = await exec('git', ['clone', '--depth', '1', input.url, dir], undefined, 120_000);
    if (code !== 0) {
      rmSync(quarantine, { recursive: true, force: true });
      throw new Error('QUARANTINE_CLONE_FAILED: ' + input.url);
    }
    source = input.url;
  } else {
    if (!input.path) throw new Error('AUTOPSY_INPUT: local kind requires path');
    dir = input.path;
    source = input.path;
  }
  try {
    const inv = inventory(dir);
    const asIs = await runAsIs(dir, inv);
    const scores = score(inv, asIs);
    const avg = average(scores);
    return { source, inventory: inv, asIs, scores, average: avg, verdict: verdict(avg) };
  } finally {
    if (quarantine) rmSync(quarantine, { recursive: true, force: true });
  }
}

export function renderAutopsyReport(r: AutopsyReport): string {
  const s = r.scores;
  const lines = [
    `# Вердикт Патологоанатома: ${r.verdict}`,
    '',
    `Источник: ${r.source} · средний балл ${r.average.toFixed(2)} из 5`,
    '',
    '| Критерий | Балл | Evidence |',
    '|---|---|---|',
    `| Архитектура | ${s.architecture} | src=${r.inventory.srcDirs}, multiModule=${r.inventory.multiModule}, manifest=${r.inventory.manifest} |`,
    `| Качество | ${s.quality} | as-is: ${r.asIs.runs.map((x) => `${x.script}${x.skipped ? '(skip)' : '=' + x.code}`).join(', ') || 'нет прогонов'} |`,
    `| Безопасность | ${s.security} | risky=${r.inventory.risky.length}, lock=${r.inventory.lockfile}, SECURITY=${r.inventory.hasSecurity} |`,
    `| Производительность | ${s.performance} | не измерялась — нейтральная 3 |`,
    `| Docs/тесты | ${s.docs_tests} | README=${r.inventory.hasReadme}, docs=${r.inventory.hasDocs}, testFiles=${r.inventory.testFiles} |`,
    '',
    '## As-is прогоны',
  ];
  if (r.asIs.reason) lines.push(r.asIs.reason);
  for (const run of r.asIs.runs) lines.push(`- ${run.script}: ${run.skipped ? 'SKIP (нет скрипта)' : 'exit ' + run.code}`);
  lines.push('', '## Честные ноты');
  for (const n of s.notes) lines.push('- ' + n);
  lines.push('', 'Вердикт по КОДУ (B5), не по описанию. МУСОР → в антипаттерны; извлечение паттернов — только Clean Room (B6).', '');
  return lines.join('\n');
}
