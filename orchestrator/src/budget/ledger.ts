/**
 * Учёт бюджета (L2, ТЗ §13): токены/стоимость/попытки на наряд, волну, проект.
 * Budget Guard: превышение лимита → пауза + эскалация (анти-героизм).
 */
import type { ModelRef, ModelRole } from '../router/types.ts';
import prices from './prices.json';

const { _note: _pricesNote, ...priceEntries } = prices;

export interface PriceEntry {
  inputPer1M: number;
  outputPer1M: number;
}

export type PriceTable = { [key: string]: PriceEntry };

export interface UsageRecord {
  ticketId: string;
  waveId: string;
  project: string;
  model: ModelRef;
  role: ModelRole;
  inputTokens: number;
  outputTokens: number;
  costUsd: number;
  at: string;
}

export function costFor(model: ModelRef, inputTokens: number, outputTokens: number, table: PriceTable = priceEntries): number {
  const entry = table[`${model.provider}/${model.model}`] ?? table.default;
  return (inputTokens * entry.inputPer1M + outputTokens * entry.outputPer1M) / 1_000_000;
}

export interface Totals {
  inputTokens: number;
  outputTokens: number;
  costUsd: number;
  attempts: number;
}

export class BudgetLedger {
  private records: UsageRecord[] = [];

  /**
   * W15-004 amendment: опциональный at — replay журнала сохраняет исходные
   * метки времени; без at поведение прежнее (метка ставится сейчас).
   */
  record(r: Omit<UsageRecord, 'costUsd' | 'at'> & { costUsd?: number; at?: string }): UsageRecord {
    const full: UsageRecord = {
      ...r,
      costUsd: r.costUsd ?? costFor(r.model, r.inputTokens, r.outputTokens),
      at: r.at ?? new Date().toISOString(),
    };
    this.records.push(full);
    return full;
  }

  totals(filter: Partial<Pick<UsageRecord, 'ticketId' | 'waveId' | 'project'>> = {}): Totals {
    const t: Totals = { inputTokens: 0, outputTokens: 0, costUsd: 0, attempts: 0 };
    for (const r of this.records) {
      if (filter.ticketId && r.ticketId !== filter.ticketId) continue;
      if (filter.waveId && r.waveId !== filter.waveId) continue;
      if (filter.project && r.project !== filter.project) continue;
      t.inputTokens += r.inputTokens;
      t.outputTokens += r.outputTokens;
      t.costUsd += r.costUsd;
      t.attempts += 1;
    }
    return t;
  }

  all(): readonly UsageRecord[] {
    return this.records;
  }
}

export interface Budget {
  max_tokens?: number;
  max_cost_usd?: number;
  max_attempts: number;
}

export class BudgetGuard {
  constructor(private ledger: BudgetLedger) {}

  check(budget: Budget, scope: { ticketId: string }): { exceeded: boolean; reason?: 'max_tokens' | 'max_cost_usd' | 'max_attempts'; totals: Totals } {
    const totals = this.ledger.totals({ ticketId: scope.ticketId });
    if (budget.max_tokens !== undefined && totals.inputTokens + totals.outputTokens > budget.max_tokens) {
      return { exceeded: true, reason: 'max_tokens', totals };
    }
    if (budget.max_cost_usd !== undefined && totals.costUsd > budget.max_cost_usd) {
      return { exceeded: true, reason: 'max_cost_usd', totals };
    }
    if (totals.attempts >= budget.max_attempts) {
      return { exceeded: true, reason: 'max_attempts', totals };
    }
    return { exceeded: false, totals };
  }
}
