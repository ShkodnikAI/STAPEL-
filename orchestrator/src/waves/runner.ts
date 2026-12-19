/**
 * Runner волн (L2, ТЗ §волны + анти-героизм): последовательное исполнение плана,
 * потолок попыток и budget precheck перед каждой попыткой → пауза + эскалация.
 * После каждого завершённого шага — журнал и CONTEXT.md (ТЗ строка 277).
 * Шаг инъектируется: реальные шаги исполняются в mlog (AgentRunner, W05-002).
 */
import { MarkdownMemory } from '../memory/markdown.ts';
import { BudgetLedger, BudgetGuard, type Budget } from '../budget/ledger.ts';
import type { UsageJournal } from '../budget/journal.ts';
import type { WaveTicket } from './planner.ts';
import type { ModelRef, ModelRole } from '../router/types.ts';
import type { ModelRouter } from '../router/router.ts';
import { CheckpointVerifyFailedError, type FactorySession } from '../memory/hot-swap.ts';
import type { CheckpointManifest, VerifyResult } from '../memory/checkpoint.ts';

export interface StepOutcome {
  evidence: string;
  model?: ModelRef;
  role?: ModelRole;
  inputTokens?: number;
  outputTokens?: number;
}

export interface StepSpec {
  run: (attempt: number) => Promise<StepOutcome>;
}

export type RunnerEvent =
  | { type: 'step_done'; ticketId: string; attempt: number }
  | { type: 'step_failed'; ticketId: string; attempt: number; reason: string }
  | { type: 'paused_escalation'; ticketId: string; reason: string }
  | { type: 'swap_done'; ticketId: string }
  | { type: 'swap_verify_failed'; ticketId: string; reason: string };

/**
 * Opt-in авто-интеграция verifiedSwap (W19-005, limitations #23): без этого
 * конфига поведение WaveRunner прежнее (смены роутера нет). С конфигом —
 * перед нарядом спрашиваем nextRouter; если он отличается от текущего роутера
 * сессии — verifiedSwap (verify перед сменой, W14-001). Провал verify →
 * волна останавливается честно: наряд и остаток — PAUSED_ESCALATION, старый
 * роутер нетронут, никакого «героизма».
 */
export interface RunnerSwapConfig {
  session: FactorySession;
  /** Роутер для следующего наряда; null/undefined — смены не требуется. */
  nextRouter?: (ticket: WaveTicket) => ModelRouter | null;
  /** Инъекция verify для тестов; по умолчанию verifyCheckpoint внутри сессии. */
  verify?: (rootDir: string, manifest: CheckpointManifest) => VerifyResult;
}

export interface WaveEntry {
  ticketId: string;
  status: 'DONE' | 'PAUSED_ESCALATION';
  attempts: number;
  evidence?: string;
  reason?: string;
}

export interface WaveReport {
  waveId: string;
  entries: WaveEntry[];
  totals: { inputTokens: number; outputTokens: number; costUsd: number; attempts: number };
}

export class WaveRunner {
  /** journal (W15-004): опциональная персистентность usage — append-only JSONL. */
  constructor(private opts: {
    memory: MarkdownMemory;
    ledger: BudgetLedger;
    journal?: UsageJournal;
    onEvent?: (e: RunnerEvent) => void;
    swap?: RunnerSwapConfig;
  }) {}

  async runWave(waveId: string, order: WaveTicket[], steps: Map<string, StepSpec>): Promise<WaveReport> {
    const entries: WaveEntry[] = [];
    for (let oi = 0; oi < order.length; oi++) {
      const t = order[oi];
      // Opt-in verifiedSwap (W19-005): смена провайдера только через проверенный
      // чекпоинт; провал verify останавливает волну честно (анти-героизм).
      if (this.opts.swap) {
        const cfg = this.opts.swap;
        const next = cfg.nextRouter?.(t) ?? null;
        if (next && next !== cfg.session.currentRouter()) {
          let reason: string | null = null;
          try {
            cfg.session.verifiedSwap(next, cfg.verify);
            this.opts.onEvent?.({ type: 'swap_done', ticketId: t.id });
          } catch (e) {
            reason = e instanceof CheckpointVerifyFailedError
              ? e.code + ': ' + e.failures.join(', ')
              : 'SWAP_FAILED: ' + String(e);
            this.opts.onEvent?.({ type: 'swap_verify_failed', ticketId: t.id, reason });
          }
          if (reason) {
            entries.push({ ticketId: t.id, status: 'PAUSED_ESCALATION', attempts: 0, reason });
            for (const rest of order.slice(oi + 1)) {
              const stopReason = 'WAVE_STOPPED: ' + reason;
              entries.push({ ticketId: rest.id, status: 'PAUSED_ESCALATION', attempts: 0, reason: stopReason });
              this.opts.onEvent?.({ type: 'paused_escalation', ticketId: rest.id, reason: stopReason });
            }
            return { waveId, entries, totals: this.opts.ledger.totals({ waveId }) };
          }
        }
      }
      const step = steps.get(t.id);
      if (!step) {
        entries.push({ ticketId: t.id, status: 'PAUSED_ESCALATION', attempts: 0, reason: 'NO_STEP_SPEC' });
        this.opts.onEvent?.({ type: 'paused_escalation', ticketId: t.id, reason: 'NO_STEP_SPEC' });
        continue;
      }
      // Бюджет в схеме наряда — per-ticket: лимиты считаются по попыткам самого
      // наряда (scope ticketId). Волновые/проектные потолки — отдельное решение.
      const budget: Budget = t.budget ?? { max_attempts: 3 };
      const guard = new BudgetGuard(this.opts.ledger);
      let entry: WaveEntry | null = null;
      for (let attempt = 1; attempt <= budget.max_attempts; attempt++) {
        const pre = guard.check(budget, { ticketId: t.id });
        if (pre.exceeded) {
          entry = { ticketId: t.id, status: 'PAUSED_ESCALATION', attempts: attempt - 1, reason: 'BUDGET_' + pre.reason };
          break;
        }
        try {
          const out = await step.run(attempt);
          if (out.model) {
            const rec = this.opts.ledger.record({
              ticketId: t.id, waveId, project: 'stapel',
              model: out.model, role: out.role ?? 'coder',
              inputTokens: out.inputTokens ?? 0, outputTokens: out.outputTokens ?? 0,
            });
            this.opts.journal?.append(rec);
          }
          this.opts.memory.appendJournal(`wave ${waveId} step ${t.id} attempt ${attempt}: DONE`);
          const post = out.model ? guard.check(budget, { ticketId: t.id }) : { exceeded: false as const, reason: undefined };
          if (post.exceeded) {
            // работа сделана, но бюджет превышен — не продолжаем молча: эскалация
            this.opts.memory.updateSection('Текущее состояние', `волна ${waveId}: наряд ${t.id} завершён (попытка ${attempt}), бюджет превышен → эскалация`);
            entry = { ticketId: t.id, status: 'PAUSED_ESCALATION', attempts: attempt, evidence: out.evidence, reason: 'BUDGET_' + post.reason + '_POST_STEP' };
            break;
          }
          this.opts.memory.updateSection('Текущее состояние', `волна ${waveId}: наряд ${t.id} завершён (попытка ${attempt})`);
          this.opts.onEvent?.({ type: 'step_done', ticketId: t.id, attempt });
          entry = { ticketId: t.id, status: 'DONE', attempts: attempt, evidence: out.evidence };
          break;
        } catch (e) {
          this.opts.onEvent?.({ type: 'step_failed', ticketId: t.id, attempt, reason: String(e) });
          if (attempt === budget.max_attempts) {
            entry = { ticketId: t.id, status: 'PAUSED_ESCALATION', attempts: attempt, reason: 'MAX_ATTEMPTS: ' + String(e) };
          }
        }
      }
      if (!entry) entry = { ticketId: t.id, status: 'PAUSED_ESCALATION', attempts: budget.max_attempts, reason: 'BUDGET_max_attempts' };
      if (entry.status === 'PAUSED_ESCALATION') {
        this.opts.onEvent?.({ type: 'paused_escalation', ticketId: t.id, reason: entry.reason ?? 'unknown' });
      }
      entries.push(entry);
    }
    return { waveId, entries, totals: this.opts.ledger.totals({ waveId }) };
  }
}
