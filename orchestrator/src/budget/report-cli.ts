/**
 * CLI бюджет-отчёта (L2, W15-004): РЕАЛЬНЫЙ журнал docs/budget-usage.jsonl +
 * бюджеты из frontmatter .tickets/*.md → buildBudgetReport → docs/budget-report.md.
 * Демо-данные не используются. Запуск:
 *   npx tsx orchestrator/src/budget/report-cli.ts [repoRoot]
 * Журнал пуст до первого измеренного прогона (WaveRunner с опцией journal).
 */
import { readFileSync, writeFileSync, readdirSync } from 'node:fs';
import { join, resolve, dirname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { parseTicketFile } from '../waves/planner.ts';
import { UsageJournal, replayLedger } from './journal.ts';
import { buildBudgetReport, renderBudgetMarkdown } from './report.ts';
import type { Budget } from './ledger.ts';

function main(): void {
  const here = dirname(fileURLToPath(import.meta.url));
  const root = process.argv[2] ? resolve(process.argv[2]) : join(here, '..', '..', '..');
  const journal = new UsageJournal(join(root, 'docs', 'budget-usage.jsonl'));
  const ledger = replayLedger(journal);

  const budgets: Record<string, Budget> = {};
  const ticketsDir = join(root, '.tickets');
  for (const f of readdirSync(ticketsDir).sort()) {
    if (!f.endsWith('.md')) continue;
    const t = parseTicketFile(readFileSync(join(ticketsDir, f), 'utf8')) as { id?: string; budget?: Budget } | null;
    if (t?.id && t.budget) budgets[t.id] = t.budget;
  }

  const report = buildBudgetReport(ledger, budgets);
  const note = report.totals.attempts === 0
    ? '> Журнал реальных записей пуст: измеренных прогонов ещё не было. Записи\n' +
      '> появляются через WaveRunner (опция journal) — по строке JSONL на usage.\n' +
      '> Синтетические демо-данные удалены (W15-004); цифры не выдумываются.\n'
    : '> Данные: реальный журнал docs/budget-usage.jsonl (append-only, WaveRunner).\n' +
      '> Бюджеты для флагов — из frontmatter нарядов .tickets/.\n';
  writeFileSync(join(root, 'docs', 'budget-report.md'), note + '\n' + renderBudgetMarkdown(report), 'utf8');
  console.log(`budget-report: records=${report.totals.attempts} cost=${report.totals.costUsd.toFixed(6)} USD flags=${report.flags.length} -> docs/budget-report.md`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main();
}
