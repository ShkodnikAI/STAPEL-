/**
 * Авто-поллинг квот провайдеров и планировщик отложенного resume (W19-004,
 * limitations #22). Opt-in: без явного start()/schedule() ничего не опрашивается
 * и не планируется — поведение без quota-конфига НЕ меняется (W13-002): отчёты
 * по-прежнему подаются вызывающим через QuotaTracker.set, recordProviderError
 * остаётся no-op (ошибка провайдера ≠ исчерпание квоты), тиры и sustainable
 * pace не меняются.
 *
 * - QuotaPoller: периодический HTTP-опрос лимитов; parses ответ в QuotaReport и
 *   подаёт его в tracker (реальные ответы → QuotaTracker.set); ошибка провайдера
 *   или неparsable ответ квоту НЕ меняют (событие quota_poll_error/rejected);
 *   секрет — только из env по имени переменной (apiKeyEnv), в запрос без ключа
 *   не идём (SECRET_MISSING).
 * - QuotaResumeScheduler: scheduleQuotaResume (окно ≤16 ч, W13-002) превращается
 *   в РЕАЛЬНЫЙ отложенный запуск: таймер на resumeAt, по срабатыванию onResume
 *   (переснять отчёт/разбудить волну); отмена cancel/cancelAll; окно >16 ч или
 *   ненадёжный сброс → отказ без таймера (событие quota_resume_rejected).
 * Часы, таймеры и fetch инъектируются (тесты без реального времени).
 */
import {
  MAX_AUTO_RESUME_MS, QuotaTracker, scheduleQuotaResume,
  type QuotaReport, type QuotaWindow,
} from './quota.ts';

export interface QuotaPollTarget {
  provider: string;
  url: string;
  /** ИМЯ переменной окружения с ключом; нет имени — запрос без авторизации. */
  apiKeyEnv?: string;
}

export type QuotaPollEvent =
  | { type: 'quota_poll_ok'; provider: string }
  | { type: 'quota_poll_error'; provider: string; reason: string }
  | { type: 'quota_poll_rejected'; provider: string; reason: string };

/** Дефолтный parse: общий вид квотного отчёта; мусор → null (квота не меняется). */
export function parseQuotaReportJson(provider: string, json: unknown, _now: number): QuotaReport | null {
  if (typeof json !== 'object' || json === null || Array.isArray(json)) return null;
  const o = json as Record<string, unknown>;
  const billing = o.billing;
  if (billing !== 'subscription' && billing !== 'usage') return null;
  if (!Array.isArray(o.windows)) return null;
  const windows: QuotaWindow[] = [];
  for (const w of o.windows) {
    if (typeof w !== 'object' || w === null || Array.isArray(w)) return null;
    const ww = w as Record<string, unknown>;
    const win: QuotaWindow = {};
    if (ww.remainingPercent !== undefined) {
      if (typeof ww.remainingPercent !== 'number') return null;
      win.remainingPercent = ww.remainingPercent;
    }
    if (ww.used !== undefined) {
      if (typeof ww.used !== 'number') return null;
      win.used = ww.used;
    }
    if (ww.limit !== undefined) {
      if (typeof ww.limit !== 'number') return null;
      win.limit = ww.limit;
    }
    if (ww.resetsAt !== undefined && ww.resetsAt !== null) {
      if (typeof ww.resetsAt !== 'number') return null;
      win.resetsAt = ww.resetsAt;
    }
    if (ww.durationSec !== undefined) {
      if (typeof ww.durationSec !== 'number') return null;
      win.durationSec = ww.durationSec;
    }
    windows.push(win);
  }
  const report: QuotaReport = { provider, billing, windows };
  if (typeof o.estimatedCostUsd === 'number') report.estimatedCostUsd = o.estimatedCostUsd;
  if (o.stale === true) report.stale = true;
  return report;
}

export interface QuotaPollerOpts {
  tracker: QuotaTracker;
  targets: QuotaPollTarget[];
  intervalMs: number;
  fetchImpl?: typeof fetch;
  env?: Record<string, string | undefined>;
  now?: () => number;
  setTimer?: (fn: () => void, ms: number) => unknown;
  clearTimer?: (handle: unknown) => void;
  parse?: (provider: string, json: unknown, now: number) => QuotaReport | null;
  onEvent?: (e: QuotaPollEvent) => void;
}

export interface PollSummary {
  ok: string[];
  errors: { provider: string; reason: string }[];
}

export class QuotaPoller {
  private handle: unknown = null;
  private stopped = true;

  constructor(private opts: QuotaPollerOpts) {}

  running(): boolean {
    return !this.stopped;
  }

  /** Opt-in старт периодического опроса; повторный start — no-op. */
  start(): void {
    if (!this.stopped) return;
    this.stopped = false;
    this.arm();
  }

  stop(): void {
    if (this.stopped) return;
    this.stopped = true;
    if (this.handle !== null) {
      (this.opts.clearTimer ?? ((h: unknown) => clearTimeout(h as NodeJS.Timeout)))(this.handle);
      this.handle = null;
    }
  }

  private arm(): void {
    const set = this.opts.setTimer ?? ((fn: () => void, ms: number) => setTimeout(fn, ms) as unknown);
    this.handle = set(() => {
      void this.pollOnce().finally(() => {
        if (!this.stopped) this.arm();
      });
    }, this.opts.intervalMs);
  }

  /** Один проход по всем целям; ошибка цели не прерывает остальные. */
  async pollOnce(): Promise<PollSummary> {
    const summary: PollSummary = { ok: [], errors: [] };
    const now = (this.opts.now ?? Date.now)();
    const fetchFn = this.opts.fetchImpl ?? fetch;
    const env = this.opts.env ?? (process.env as Record<string, string | undefined>);
    const parse = this.opts.parse ?? parseQuotaReportJson;
    for (const t of this.opts.targets) {
      const headers: Record<string, string> = { Accept: 'application/json' };
      if (t.apiKeyEnv) {
        const key = env[t.apiKeyEnv];
        if (!key) {
          const reason = `SECRET_MISSING: env ${t.apiKeyEnv} not set`;
          summary.errors.push({ provider: t.provider, reason });
          this.opts.onEvent?.({ type: 'quota_poll_error', provider: t.provider, reason });
          continue;
        }
        headers.Authorization = `Bearer ${key}`;
      }
      let res: Response;
      try {
        res = await fetchFn(t.url, { headers, signal: AbortSignal.timeout(15_000) });
      } catch (e) {
        const reason = `network/timeout: ${String(e)}`;
        summary.errors.push({ provider: t.provider, reason });
        this.opts.onEvent?.({ type: 'quota_poll_error', provider: t.provider, reason });
        continue;
      }
      if (!res.ok) {
        const reason = `HTTP ${String(res.status)}`;
        summary.errors.push({ provider: t.provider, reason });
        this.opts.onEvent?.({ type: 'quota_poll_error', provider: t.provider, reason });
        continue;
      }
      let json: unknown;
      try {
        json = await res.json();
      } catch (e) {
        const reason = `bad json: ${String(e)}`;
        summary.errors.push({ provider: t.provider, reason });
        this.opts.onEvent?.({ type: 'quota_poll_rejected', provider: t.provider, reason });
        continue;
      }
      const report = parse(t.provider, json, now);
      if (!report) {
        const reason = 'unparsable quota payload (квота не меняется)';
        summary.errors.push({ provider: t.provider, reason });
        this.opts.onEvent?.({ type: 'quota_poll_rejected', provider: t.provider, reason });
        continue;
      }
      this.opts.tracker.set(report);
      summary.ok.push(t.provider);
      this.opts.onEvent?.({ type: 'quota_poll_ok', provider: t.provider });
    }
    return summary;
  }
}

export type ResumeSchedulerEvent =
  | { type: 'quota_resume_scheduled'; provider: string; resumeAt: number }
  | { type: 'quota_resume_rejected'; provider: string; reason: string }
  | { type: 'quota_resume_fired'; provider: string }
  | { type: 'quota_resume_cancelled'; provider: string };

export interface ResumeSchedulerOpts {
  now?: () => number;
  setTimer?: (fn: () => void, ms: number) => unknown;
  clearTimer?: (handle: unknown) => void;
  /** Реальное действие при resume: переснять отчёт, разбудить отложенную волну. */
  onResume?: (provider: string) => void;
  onEvent?: (e: ResumeSchedulerEvent) => void;
}

interface PendingResume {
  handle: unknown;
  resumeAt: number;
}

export class QuotaResumeScheduler {
  private pending = new Map<string, PendingResume>();

  constructor(private opts: ResumeSchedulerOpts = {}) {}

  /**
   * Планирует реальный отложенный запуск по scheduleQuotaResume (W13-002):
   * окно ≤16 ч и надёжный сброс → таймер; иначе отказ без таймера.
   * Повторный schedule того же провайдера заменяет прежний таймер.
   */
  schedule(report: QuotaReport): number | undefined {
    const now = (this.opts.now ?? Date.now)();
    const resumeAt = scheduleQuotaResume(report, now);
    if (resumeAt === undefined) {
      this.opts.onEvent?.({
        type: 'quota_resume_rejected',
        provider: report.provider,
        reason: 'нет надёжного сброса исчерпанного окна в пределах 16 ч (W13-002)',
      });
      return undefined;
    }
    if (resumeAt - now > MAX_AUTO_RESUME_MS) {
      this.opts.onEvent?.({
        type: 'quota_resume_rejected',
        provider: report.provider,
        reason: `окно дальше ${String(MAX_AUTO_RESUME_MS)} мс`,
      });
      return undefined;
    }
    this.cancel(report.provider);
    const delay = Math.max(0, resumeAt - now);
    const set = this.opts.setTimer ?? ((fn: () => void, ms: number) => setTimeout(fn, ms) as unknown);
    const handle = set(() => {
      this.pending.delete(report.provider);
      this.opts.onEvent?.({ type: 'quota_resume_fired', provider: report.provider });
      this.opts.onResume?.(report.provider);
    }, delay);
    this.pending.set(report.provider, { handle, resumeAt });
    this.opts.onEvent?.({ type: 'quota_resume_scheduled', provider: report.provider, resumeAt });
    return resumeAt;
  }

  /** Отмена отложенного запуска; true если таймер был и снят. */
  cancel(provider: string): boolean {
    const p = this.pending.get(provider);
    if (!p) return false;
    (this.opts.clearTimer ?? ((h: unknown) => clearTimeout(h as NodeJS.Timeout)))(p.handle);
    this.pending.delete(provider);
    this.opts.onEvent?.({ type: 'quota_resume_cancelled', provider });
    return true;
  }

  cancelAll(): void {
    for (const provider of [...this.pending.keys()]) this.cancel(provider);
  }

  pendingResumes(): { provider: string; resumeAt: number }[] {
    return [...this.pending.entries()].map(([provider, p]) => ({ provider, resumeAt: p.resumeAt }));
  }
}
