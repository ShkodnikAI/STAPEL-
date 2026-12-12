/**
 * Мост к нативному wave-runtime Metalogos (MX-003, ADR-0235; наряд mlog №1063).
 *
 * Схема наряда ticket-v1 ШИРЕ закрытой схемы wave-документа mlog: планировщик
 * отвечает `[WAVE_CONTRACT] unknown field acceptance_criteria` на исходный наряд
 * (проверено прогоном 0.42.0). Поэтому здесь односторонний проектор:
 * ticket-v1 → документ ADR-0235, и обратно — только статусы.
 *
 * Честные границы (docs/limitations.md):
 * - проектор теряет поля, которых нет в схеме mlog (target_files, forbidden_files,
 *   context_refs, acceptance_criteria, model_role, human_approval): они остаются
 *   у нашего планировщика/гейтов, в mlog не передаются;
 * - attempts/budget_spent берутся из BudgetLedger, а не выдумываются; без переданного
 *   источника остаются 0;
 * - evidence — только реально исполненные команды из agent_report; done без evidence
 *   остаётся без evidence: нарушение именует план mlog («done without evidence»),
 *   а не our projector;
 * - локальный waves/planner.ts остаётся фолбэком, когда MLOG_BIN не задан.
 */
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { MlogClient } from '../mlog/client.ts';

/** Закрытая схема wave-документа ADR-0235 §2.2: лишнее поле = [WAVE_CONTRACT]. */
export const MLOG_WAVE_FIELDS = [
  'id',
  'title',
  'status',
  'requires',
  'attempts',
  'max_attempts',
  'budget_spent',
  'budget_limit',
  'priority',
  'evidence',
  'pause_reason',
] as const;

export type MlogWaveStatus = 'open' | 'doing' | 'done' | 'paused';
export type MlogPauseReason = '' | 'ATTEMPTS_EXHAUSTED' | 'BUDGET_EXHAUSTED' | 'MANUAL';

export interface MlogWaveTicket {
  id: string;
  title: string;
  status: MlogWaveStatus;
  requires: string[];
  attempts: number;
  max_attempts: number;
  budget_spent: number;
  budget_limit: number;
  priority: string;
  evidence: string[];
  pause_reason: MlogPauseReason;
}

/** Волновое подмножество ticket-v1 — то, что читает проектор. */
export interface TicketSource {
  id: string;
  status: string;
  requires?: string[];
  priority?: string;
  budget?: { max_tokens?: number; max_attempts?: number; max_cost_usd?: number };
  agent_report?: { summary?: string; commands_run?: string[] } | null;
}

/** Источник фактических попытки/стоимости (совпадает с BudgetLedger.totals). */
export type UsageSource = (ticketId: string) => { attempts: number; costUsd: number };

export interface ProjectOpts {
  usage?: UsageSource;
  /** Сколько строк agent_report.commands_run уезжает в evidence (по умолчанию 3). */
  maxEvidence?: number;
}

const TICKET_TO_MLOG: { [k: string]: { status: MlogWaveStatus; pause_reason: MlogPauseReason } } = {
  PENDING: { status: 'open', pause_reason: '' },
  IN_PROGRESS: { status: 'doing', pause_reason: '' },
  REVIEW: { status: 'doing', pause_reason: '' },
  DONE: { status: 'done', pause_reason: '' },
  // Пауза анти-героизма и остановка на данные владельца — оба ждут решения человека.
  FAILED: { status: 'paused', pause_reason: 'ATTEMPTS_EXHAUSTED' },
  NEEDS_INFO: { status: 'paused', pause_reason: 'MANUAL' },
};

const MLOG_TO_TICKET: { [k in MlogWaveStatus]: string } = {
  open: 'PENDING',
  doing: 'IN_PROGRESS',
  done: 'DONE',
  paused: 'NEEDS_INFO',
};

/** ticket-v1 → документ ADR-0235. Неизвестный статус — loud, тихого маппинга нет. */
export function projectWaveTickets(tickets: readonly TicketSource[], opts: ProjectOpts = {}): MlogWaveTicket[] {
  const maxEvidence = opts.maxEvidence ?? 3;
  return tickets.map((t) => {
    if (!t || typeof t.id !== 'string' || t.id === '') {
      throw new Error('WAVE_PROJECT: у наряда нет id — wave-документ именуется по id');
    }
    const mapped = TICKET_TO_MLOG[t.status];
    if (!mapped) {
      throw new Error(`WAVE_PROJECT: статус '${t.status}' наряда '${t.id}' не входит в ticket-v1`);
    }
    const usage = opts.usage ? opts.usage(t.id) : { attempts: 0, costUsd: 0 };
    const evidence = (t.agent_report?.commands_run ?? []).filter((c) => typeof c === 'string' && c !== '').slice(0, maxEvidence);
    const row: MlogWaveTicket = {
      id: t.id,
      title: t.id,
      status: mapped.status,
      requires: [...(t.requires ?? [])],
      attempts: usage.attempts,
      max_attempts: t.budget?.max_attempts ?? 3,
      budget_spent: usage.costUsd,
      budget_limit: t.budget?.max_cost_usd ?? 0,
      priority: t.priority ?? '',
      evidence,
      pause_reason: mapped.pause_reason,
    };
    // Тихое расширение схемы запрещено: каждая строка — ровно закрытый набор полей.
    for (const k of Object.keys(row)) {
      if (!(MLOG_WAVE_FIELDS as readonly string[]).includes(k)) {
        throw new Error(`WAVE_PROJECT: поле '${k}' вне закрытой схемы ADR-0235`);
      }
    }
    return row;
  });
}

/** Обнавившийся статус mlog → статус ticket-v1 (только статус; поля не восстанавливаются). */
export function unprojectStatus(status: string, pauseReason: string = ''): { status: string; pause_reason: string } {
  const t = MLOG_TO_TICKET[status as MlogWaveStatus];
  if (!t) throw new Error(`WAVE_STATUS: неизвестный статус wave-документа '${status}'`);
  return { status: t, pause_reason: pauseReason };
}

/** План `mlog wave plan --json` (ADR-0235 §2.1) — ровно то, что читается наружу. */
export interface MlogWavePlan {
  verdict: 'done' | 'in_progress' | 'paused';
  ready: string[];
  levels: string[][];
  blocked: string[];
  escalations: unknown[];
  edges: [string, string][];
  violations: string[];
  tickets: MlogWaveTicket[];
  counts: { [k: string]: number };
}

export interface WaveCall<T> {
  ok: boolean;
  /** Код отказа mlog (`[WAVE_CYCLE]`, `[WAVE_CONTRACT]`, `[WAVE_ATTEMPT]`) либо null. */
  code: string | null;
  /** Код возврата CLI: 0 planned / 1 refusal / 2 usage / 3 planned-but-paused. */
  exitCode: number | null;
  value: T | null;
  message: string;
}

const WAVE_CODE = /\[WAVE_[A-Z]+\]/;

/** Шум динамического линкера (weak GLIBC) не считается сообщением об отказе. */
const LOADER_NOISE = /(GLIBC|ld\.so|weak version)/;

function firstMessage(text: string): string {
  const lines = text.split('\n').map((l) => l.trim()).filter((l) => l !== '' && !LOADER_NOISE.test(l));
  const err = lines.find((l) => l.startsWith('error:'));
  return err ?? lines[0] ?? '';
}

/** Вывод `mlog wave plan` находит по коду mlog, а не по нашему формату отказа. */
export function parseWaveError(text: string): string | null {
  const m = WAVE_CODE.exec(text);
  return m ? m[0].replace(/[[\]]/g, '') : null;
}

/**
 * Событие попытки ADR-0235 §2.2.
 * Асимметрия контракта (зафиксирована прогоном 0.42.0): у билета `evidence` — список
 * строк, у события попытки `evidence` — одна строка. Массив в попытке mlog отвергает
 * как `[WAVE_CONTRACT] invalid type: sequence, expected a string`.
 */
export interface AttemptEvent {
  ticket: string;
  outcome: 'ok' | 'fail' | 'resume';
  cost?: number;
  evidence?: string;
  max_attempts?: number;
  budget_limit?: number;
}

/**
 * Клиент нативного runtime: пишет проекцию во временный carrier, зовёт CLI,
 * читает carrier обратно. Никакого собственного состояния (carrier — истина).
 */
export class MlogWaveRuntime {
  constructor(private client: MlogClient) {}

  static fromEnv(env: NodeJS.ProcessEnv = process.env): MlogWaveRuntime | null {
    const c = MlogClient.fromEnv(env);
    return c ? new MlogWaveRuntime(c) : null;
  }

  private async withCarrier<T>(doc: readonly MlogWaveTicket[], fn: (file: string) => Promise<WaveCall<T>>): Promise<WaveCall<T>> {
    const dir = mkdtempSync(join(tmpdir(), 'stapel-wave-'));
    const file = join(dir, 'wave.json');
    try {
      writeFileSync(file, JSON.stringify(doc, null, 2), 'utf-8');
      return await fn(file);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  }

  private shape<T>(r: { code: number; stdout: string; stderr: string }, read: (s: string) => T): WaveCall<T> {
    const text = r.stdout + r.stderr;
    const code = parseWaveError(text);
    if (r.code === 1 || r.code === 2 || code) {
      return { ok: false, code, exitCode: r.code, message: firstMessage(text), value: null };
    }
    let value: T | null = null;
    try {
      value = read(r.stdout);
    } catch {
      return { ok: false, code: 'WAVE_PARSE', exitCode: r.code, value: null, message: 'не разобран вывод mlog wave' };
    }
    // rc=3 — это «запланировано, но волна на паузе»: план валиден, вердикт paused.
    return { ok: true, code: null, exitCode: r.code, value, message: '' };
  }

  plan(tickets: readonly TicketSource[], opts: ProjectOpts = {}, attempt?: AttemptEvent): Promise<WaveCall<MlogWavePlan>> {
    return this.planDocument(projectWaveTickets(tickets, opts), attempt);
  }

  planDocument(doc: readonly MlogWaveTicket[], attempt?: AttemptEvent): Promise<WaveCall<MlogWavePlan>> {
    return this.withCarrier(doc, (file) => {
      const extra = attempt ? ['--attempt', JSON.stringify(attempt)] : [];
      return this.client.wavePlan(file, [...extra, '--json']).then((r) =>
        this.shape(r, (s) => JSON.parse(s) as MlogWavePlan),
      );
    });
  }

  report(tickets: readonly TicketSource[], name: string, opts: ProjectOpts = {}): Promise<WaveCall<string>> {
    return this.withCarrier(projectWaveTickets(tickets, opts), (file) =>
      this.client.waveReport(file, name).then((r) => this.shape(r, (s) => s)),
    );
  }
}
