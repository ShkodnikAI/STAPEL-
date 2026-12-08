/**
 * Журнал usage (L2, W15-004): append-only JSONL реальных записей прогонов.
 * Конвенция MarkdownMemory: appendFileSync + fsync. load fail-closed:
 * повреждённая/пустая строка или невалидная запись → ошибка с номером строки
 * (молчаливой потери данных не бывает). Отсутствующий файл → пустой журнал.
 */
import { appendFileSync, existsSync, readFileSync, openSync, fsyncSync, closeSync, mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
import { BudgetLedger, type UsageRecord } from './ledger.ts';
import type { ModelRole } from '../router/types.ts';

const ROLES: readonly ModelRole[] = ['planner', 'coder', 'reviewer', 'documenter', 'researcher', 'billing-coder', 'router'];

export class UsageJournalError extends Error {
  readonly code = 'USAGE_JOURNAL_INVALID';
  constructor(message: string) {
    super('USAGE_JOURNAL_INVALID: ' + message);
    this.name = 'UsageJournalError';
  }
}

/** Валидация записи UsageRecord: список причин; пусто = запись валидна. */
export function validateUsageRecord(raw: unknown): string[] {
  if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) return ['запись не объект'];
  const r = raw as Record<string, unknown>;
  const errors: string[] = [];
  for (const f of ['ticketId', 'waveId', 'project']) {
    if (typeof r[f] !== 'string' || (r[f] as string).trim() === '') errors.push(`${f}: пусто или не строка`);
  }
  if (typeof r.model !== 'object' || r.model === null || Array.isArray(r.model)) {
    errors.push('model: не объект { provider, model }');
  } else {
    const m = r.model as Record<string, unknown>;
    if (typeof m.provider !== 'string' || m.provider.trim() === '') errors.push('model.provider: пусто или не строка');
    if (typeof m.model !== 'string' || m.model.trim() === '') errors.push('model.model: пусто или не строка');
  }
  if (typeof r.role !== 'string' || !(ROLES as readonly string[]).includes(r.role)) {
    errors.push(`role: неизвестная роль «${String(r.role)}»`);
  }
  for (const f of ['inputTokens', 'outputTokens']) {
    if (typeof r[f] !== 'number' || !Number.isInteger(r[f]) || (r[f] as number) < 0) {
      errors.push(`${f}: не целое >= 0`);
    }
  }
  if (typeof r.costUsd !== 'number' || !Number.isFinite(r.costUsd) || (r.costUsd as number) < 0) {
    errors.push('costUsd: не конечное число >= 0');
  }
  if (typeof r.at !== 'string' || Number.isNaN(Date.parse(r.at))) errors.push('at: не ISO-дата');
  return errors;
}

export class UsageJournal {
  constructor(public readonly path: string) {}

  /** Append одной записи: валидация fail-closed, затем append + fsync. */
  append(record: UsageRecord): void {
    const errors = validateUsageRecord(record);
    if (errors.length > 0) throw new UsageJournalError(errors.join('; '));
    mkdirSync(dirname(this.path), { recursive: true });
    appendFileSync(this.path, JSON.stringify(record) + '\n', 'utf8');
    const fd = openSync(this.path, 'r');
    fsyncSync(fd);
    closeSync(fd);
  }

  /** Построчный разбор; повреждение → ошибка с номером строки (1-based). */
  load(): UsageRecord[] {
    if (!existsSync(this.path)) return [];
    const lines = readFileSync(this.path, 'utf8').split('\n');
    const records: UsageRecord[] = [];
    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];
      if (line === '' && i === lines.length - 1) continue; // хвостовой \n
      if (line.trim() === '') throw new UsageJournalError(`строка ${i + 1}: пустая строка`);
      let raw: unknown;
      try {
        raw = JSON.parse(line);
      } catch {
        throw new UsageJournalError(`строка ${i + 1}: не JSON`);
      }
      const errors = validateUsageRecord(raw);
      if (errors.length > 0) throw new UsageJournalError(`строка ${i + 1}: ${errors.join('; ')}`);
      records.push(raw as UsageRecord);
    }
    return records;
  }
}

/** Replay журнала в BudgetLedger: исходные costUsd и at сохраняются (amendment W15-004). */
export function replayLedger(journal: UsageJournal): BudgetLedger {
  const ledger = new BudgetLedger();
  for (const r of journal.load()) ledger.record({ ...r });
  return ledger;
}
