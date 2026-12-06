/**
 * Рубрика Патологоанатома (L3): 5 критериев ТЗ S3, детерминированная эвристика
 * [ЭВРИСТИКА] — не экспертная оценка. Вердикт по КОДУ (B5): README-заявления
 * не участвуют. performance не измеряется — нейтральная 3 с честной нотой.
 */
import type { Inventory } from './inventory.ts';

export interface AsIsRun {
  script: string;
  code: number;
  skipped?: boolean;
}

export interface AsIs {
  runs: AsIsRun[];
  reason?: string;
}

export interface Scores {
  architecture: number;
  quality: number;
  security: number;
  performance: number;
  docs_tests: number;
  notes: string[];
}

const cap = (n: number): number => Math.max(0, Math.min(5, n));

export function score(inv: Inventory, asIs: AsIs): Scores {
  const testRun = asIs.runs.find((r) => r.script === 'test' && !r.skipped);
  const lintRun = asIs.runs.find((r) => r.script === 'lint' && !r.skipped);
  const testPass = testRun !== undefined && testRun.code === 0;
  const lintPass = lintRun !== undefined && lintRun.code === 0;
  const notes: string[] = [
    'Оценка по КОДУ и as-is прогонам (B5); заявления README не учитываются.',
    'Рубрика — детерминированная эвристика [ЭВРИСТИКА], не экспертная оценка.',
    'performance: не измерялся (нет bench в as-is прогоне) — нейтральная 3.',
  ];
  const architecture = cap(2 + (inv.srcDirs ? 1 : 0) + (inv.multiModule ? 1 : 0) + (inv.manifest ? 1 : 0));
  notes.push(`architecture=${architecture}: src=${inv.srcDirs}, multiModule=${inv.multiModule}, manifest=${inv.manifest}`);
  const quality = cap(1 + (testPass ? 2 : 0) + (lintPass ? 1 : 0) + (inv.lockfile ? 1 : 0));
  notes.push(`quality=${quality}: test as-is ${testRun ? (testPass ? 'pass' : 'FAIL') : 'нет'}, lint ${lintRun ? (lintPass ? 'pass' : 'FAIL') : 'нет'}, lock=${inv.lockfile}`);
  const security = cap(3 - inv.risky.length + (inv.lockfile ? 1 : 0) + (inv.hasSecurity ? 1 : 0));
  notes.push(`security=${security}: risky-паттерны=${inv.risky.length}${inv.risky.length ? ' (' + inv.risky.slice(0, 3).join('; ') + ')' : ''}, lock=${inv.lockfile}, SECURITY=${inv.hasSecurity}`);
  const docs_tests = cap(1 + (inv.hasReadme ? 1 : 0) + (inv.hasDocs ? 1 : 0) + (inv.testFiles > 0 ? 1 : 0) + (inv.hasChangelog ? 1 : 0));
  notes.push(`docs_tests=${docs_tests}: README=${inv.hasReadme}, docs=${inv.hasDocs}, testFiles=${inv.testFiles}, CHANGELOG=${inv.hasChangelog}`);
  if (asIs.reason) notes.push('as-is: ' + asIs.reason);
  return { architecture, quality, security, performance: 3, docs_tests, notes };
}

export type Verdict = 'ГОДНОТА' | 'ЧАСТИЧНО' | 'МУСОР';

export function verdict(avg: number): Verdict {
  if (avg >= 4.0) return 'ГОДНОТА';
  if (avg >= 2.5) return 'ЧАСТИЧНО';
  return 'МУСОР';
}

export function average(s: Scores): number {
  return (s.architecture + s.quality + s.security + s.performance + s.docs_tests) / 5;
}
