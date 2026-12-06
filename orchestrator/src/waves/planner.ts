/**
 * Планировщик волн (L2, ТЗ §волны): DAG по requires, последовательный порядок
 * (параллелизм запрещён до M9), анти-героизм — budget precheck до старта.
 * Валидируется wave-подмножество наряда; полная ticket-v1 проверка — за гейтами
 * (схема ticket-v1 принадлежит L1, граница уровней не смешивается).
 * Runtime-API волн в Metalogos — MX-003; до доработки это легитимный адаптер.
 */
import { assertValid, type Schema } from '../schemas/validator.ts';
import { BudgetLedger, BudgetGuard, type Budget } from '../budget/ledger.ts';

export interface WaveTicket {
  id: string;
  wave_id: string;
  status: string;
  requires: string[];
  priority?: string;
  budget?: Budget;
}

export const WAVE_TICKET_SCHEMA: Schema = {
  type: 'object',
  required: ['id', 'wave_id', 'status', 'requires'],
  properties: {
    id: { type: 'string', pattern: '^[A-Z0-9]+-[0-9]{3,4}$' },
    wave_id: { type: 'string' },
    status: { type: 'string', enum: ['PENDING', 'REVIEW', 'DONE', 'BLOCKED'] },
    requires: { type: 'array', items: { type: 'string' } },
    budget: { type: 'object' },
  },
};

export function parseTicketFile(text: string): unknown | null {
  const m = /^---\n([\s\S]*?)\n---/.exec(text);
  if (!m) return null;
  return JSON.parse(m[1]);
}

export interface PlanResult {
  order: WaveTicket[];
  blocked: { id: string; reason: string }[];
}

export function planWave(all: WaveTicket[], waveId: string): PlanResult {
  for (const t of all) assertValid(t, WAVE_TICKET_SCHEMA);
  const byId = new Map(all.map((t) => [t.id, t]));
  const blocked: { id: string; reason: string }[] = [];
  const active: WaveTicket[] = [];
  for (const t of all.filter((x) => x.wave_id === waveId)) {
    if (t.status === 'DONE') continue;
    const unknown = t.requires.filter((r) => !byId.has(r));
    if (unknown.length > 0) {
      blocked.push({ id: t.id, reason: 'REQUIRES_UNKNOWN: ' + unknown.join(',') });
      continue;
    }
    const externalNotDone = t.requires.filter((r) => byId.get(r)!.wave_id !== waveId && byId.get(r)!.status !== 'DONE');
    if (externalNotDone.length > 0) {
      blocked.push({ id: t.id, reason: 'REQUIRES_NOT_DONE: ' + externalNotDone.join(',') });
      continue;
    }
    active.push(t);
  }
  const indeg = new Map(active.map((t) => [t.id, 0]));
  const adj = new Map<string, string[]>();
  for (const t of active) {
    for (const r of t.requires) {
      if (!indeg.has(r)) continue;
      indeg.set(t.id, indeg.get(t.id)! + 1);
      adj.set(r, [...(adj.get(r) ?? []), t.id]);
    }
  }
  const queue = active.filter((t) => indeg.get(t.id) === 0).map((t) => t.id);
  const order: WaveTicket[] = [];
  while (queue.length > 0) {
    const id = queue.shift()!;
    order.push(byId.get(id)!);
    for (const n of adj.get(id) ?? []) {
      const d = indeg.get(n)! - 1;
      indeg.set(n, d);
      if (d === 0) queue.push(n);
    }
  }
  if (order.length !== active.length) {
    const inCycle = active.filter((t) => !order.some((o) => o.id === t.id)).map((t) => t.id);
    throw new Error('WAVE_CYCLE: ' + inCycle.join(','));
  }
  return { order, blocked };
}

export function budgetPrecheck(t: WaveTicket, ledger: BudgetLedger): { exceeded: boolean; reason?: string } {
  if (!t.budget) return { exceeded: false };
  const res = new BudgetGuard(ledger).check(t.budget, { ticketId: t.id });
  return { exceeded: res.exceeded, reason: res.reason };
}
