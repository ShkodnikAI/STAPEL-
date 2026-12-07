/**
 * Бюджет-отчёт (L2, M10): аналитика поверх BudgetLedger — группировка по
 * волнам/тикетам/моделям, флаги превышений, детерминированный Markdown.
 * Ledger не модифицируется: только чтение через all()/totals().
 * Семантика флагов совпадает с BudgetGuard.check (tokens >, cost >, attempts >=).
 */
import type { Budget, BudgetLedger, Totals, UsageRecord } from './ledger.ts';

export interface GroupTotals extends Totals {
  key: string;
  /** Доля группы в общей стоимости, 0..1; 0 при нулевой общей стоимости. */
  costShare: number;
}

export interface BudgetFlag {
  ticketId: string;
  reason: 'max_tokens' | 'max_cost_usd' | 'max_attempts';
  totals: Totals;
  budget: Budget;
}

export interface BudgetReport {
  totals: Totals;
  byWave: GroupTotals[];
  byTicket: GroupTotals[];
  byModel: GroupTotals[];
  flags: BudgetFlag[];
}

function emptyTotals(): Totals {
  return { inputTokens: 0, outputTokens: 0, costUsd: 0, attempts: 0 };
}

function add(t: Totals, r: UsageRecord): void {
  t.inputTokens += r.inputTokens;
  t.outputTokens += r.outputTokens;
  t.costUsd += r.costUsd;
  t.attempts += 1;
}

/** Детерминированный порядок: стоимость по убыванию, при равенстве — ключ по возрастанию. */
function sortGroups(groups: GroupTotals[], totalCost: number): GroupTotals[] {
  for (const g of groups) g.costShare = totalCost > 0 ? g.costUsd / totalCost : 0;
  return groups.sort((a, b) => (b.costUsd - a.costUsd) || (a.key < b.key ? -1 : a.key > b.key ? 1 : 0));
}

function groupBy(records: readonly UsageRecord[], keyOf: (r: UsageRecord) => string, totalCost: number): GroupTotals[] {
  const map = new Map<string, GroupTotals>();
  for (const r of records) {
    const key = keyOf(r);
    let g = map.get(key);
    if (!g) {
      g = { key, ...emptyTotals(), costShare: 0 };
      map.set(key, g);
    }
    add(g, r);
  }
  return sortGroups([...map.values()], totalCost);
}

/**
 * Строит отчёт. budgets — бюджеты нарядов (ticketId → Budget) для флагов;
 * без budgets флаги не вычисляются. Пустой ledger → нулевой отчёт без ошибок.
 */
export function buildBudgetReport(ledger: BudgetLedger, budgets: Record<string, Budget> = {}): BudgetReport {
  const records = ledger.all();
  const totals = emptyTotals();
  for (const r of records) add(totals, r);

  const flags: BudgetFlag[] = [];
  const ticketIds = Object.keys(budgets).sort();
  for (const ticketId of ticketIds) {
    const budget = budgets[ticketId];
    const t = ledger.totals({ ticketId });
    const reason =
      budget.max_tokens !== undefined && t.inputTokens + t.outputTokens > budget.max_tokens ? 'max_tokens'
      : budget.max_cost_usd !== undefined && t.costUsd > budget.max_cost_usd ? 'max_cost_usd'
      : t.attempts >= budget.max_attempts ? 'max_attempts'
      : undefined;
    if (reason) flags.push({ ticketId, reason, totals: t, budget });
  }

  return {
    totals,
    byWave: groupBy(records, (r) => r.waveId, totals.costUsd),
    byTicket: groupBy(records, (r) => r.ticketId, totals.costUsd),
    byModel: groupBy(records, (r) => `${r.model.provider}/${r.model.model}`, totals.costUsd),
    flags,
  };
}

function fmtUsd(n: number): string {
  return n.toFixed(6);
}

function groupTable(title: string, groups: GroupTotals[]): string[] {
  const lines = [`## ${title}`, '', '| Ключ | Вход, tok | Выход, tok | Стоимость, USD | Попытки | Доля |', '|---|---|---|---|---|---|'];
  if (groups.length === 0) lines.push('| — | 0 | 0 | 0.000000 | 0 | 0% |');
  for (const g of groups) {
    lines.push(`| ${g.key} | ${g.inputTokens} | ${g.outputTokens} | ${fmtUsd(g.costUsd)} | ${g.attempts} | ${(g.costShare * 100).toFixed(1)}% |`);
  }
  lines.push('');
  return lines;
}

/** Детерминированный Markdown для docs/budget-report.md. */
export function renderBudgetMarkdown(report: BudgetReport): string {
  const t = report.totals;
  const lines = [
    '# Бюджет-отчёт', '',
    `Записей: ${t.attempts}. Токены: ${t.inputTokens} вход / ${t.outputTokens} выход. Стоимость: ${fmtUsd(t.costUsd)} USD.`,
    '',
    ...groupTable('По волнам', report.byWave),
    ...groupTable('По нарядам', report.byTicket),
    ...groupTable('По моделям', report.byModel),
    '## Флаги превышений', '',
  ];
  if (report.flags.length === 0) {
    lines.push('Превышений нет.', '');
  } else {
    for (const f of report.flags) {
      lines.push(`- ${f.ticketId}: ${f.reason} (вход ${f.totals.inputTokens} + выход ${f.totals.outputTokens} tok, ${fmtUsd(f.totals.costUsd)} USD, попытки ${f.totals.attempts})`);
    }
    lines.push('');
  }
  return lines.join('\n');
}
