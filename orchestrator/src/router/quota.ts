/**
 * Quota-runway роутинг (L2, паттерн quota-runway-routing, W13-002).
 * Clean-room адаптация mjolnir@41e4a970 (GPL-3.0-only): собственная реализация
 * по описанию паттерна, чужой код не копируется.
 *
 * Проактивный выбор провайдера по квотным окнам вместо реактивного fallback:
 * - окно: остаток (percent или used/limit), время сброса, длительность;
 * - sustainable pace: ожидаемый линейный расход до сброса; score = остаток /
 *   ожидание (кап 4); сброс прошёл → окно не ограничивает; исчерпано → 0;
 * - тиры: подписка-с-запасом (runway + резервный пол) → unknown/stale →
 *   usage по цене → подписка без runway; исчерпанные откладываются с resumeAt;
 * - автопродолжение только при надёжном сбросе ≤16 ч (+60 с grace);
 * - ошибка провайдера (429/5xx) НЕ доказательство исчерпания квоты: она идёт
 *   в circuit breaker, квоты меняются только отчётами (caller-supplied).
 */

export const RESERVE_FLOOR_PERCENT = 1;
export const SCORE_CAP = 4;
export const MAX_AUTO_RESUME_MS = 16 * 60 * 60 * 1000;
export const RESUME_GRACE_MS = 60 * 1000;

export interface QuotaWindow {
  /** Остаток в процентах 0..100 (приоритетнее used/limit). */
  remainingPercent?: number;
  used?: number;
  limit?: number;
  /** Время сброса окна, epoch ms; undefined = неизвестно. */
  resetsAt?: number;
  /** Длительность окна, секунды (для sustainable pace). */
  durationSec?: number;
}

export interface QuotaReport {
  provider: string;
  billing: 'subscription' | 'usage';
  windows: QuotaWindow[];
  /** Для usage-тиpa: оценка стоимости задачи, USD (сортировка внутри тира). */
  estimatedCostUsd?: number;
  /** Данные устарели/ненадёжны → тир unknown. */
  stale?: boolean;
}

/** Остаток окна в процентах; null = данных нет. */
export function windowRemainingPercent(w: QuotaWindow): number | null {
  if (typeof w.remainingPercent === 'number') return w.remainingPercent;
  if (typeof w.used === 'number' && typeof w.limit === 'number' && w.limit > 0) {
    return ((w.limit - w.used) / w.limit) * 100;
  }
  return null;
}

/**
 * Score окна: остаток относительно ожидаемого линейного расхода до сброса
 * (sustainable pace), кап SCORE_CAP. Сброс прошёл → SCORE_CAP (не ограничивает).
 * Без durationSec — линейно по остатку (100% → SCORE_CAP). null = данных нет.
 */
export function windowScore(w: QuotaWindow, now: number): number | null {
  const remaining = windowRemainingPercent(w);
  if (remaining === null) return null;
  if (typeof w.resetsAt === 'number' && w.resetsAt <= now) return SCORE_CAP;
  if (remaining <= 0) return 0;
  if (typeof w.resetsAt === 'number' && typeof w.durationSec === 'number' && w.durationSec > 0) {
    const timeToResetSec = (w.resetsAt - now) / 1000;
    const expectedPercent = (100 * timeToResetSec) / w.durationSec;
    if (expectedPercent <= 0) return SCORE_CAP;
    return Math.min(SCORE_CAP, remaining / expectedPercent);
  }
  return Math.min(SCORE_CAP, remaining / (100 / SCORE_CAP));
}

/** Score отчёта = min по окнам с данными; null = данных нет ни в одном окне. */
export function quotaScore(r: QuotaReport, now: number): number | null {
  let min: number | null = null;
  for (const w of r.windows) {
    const s = windowScore(w, now);
    if (s !== null && (min === null || s < min)) min = s;
  }
  return min;
}

/** Любое активное окно исчерпано (остаток ≤0, сброс ещё не прошёл). */
export function isExhausted(r: QuotaReport, now: number): boolean {
  return r.windows.some((w) => {
    const remaining = windowRemainingPercent(w);
    if (remaining === null || remaining > 0) return false;
    return !(typeof w.resetsAt === 'number' && w.resetsAt <= now);
  });
}

/**
 * Runway: оценка задачи (в % окна) помещается в остаток минус резервный пол.
 * Нет данных по окнам → true (неизвестность обрабатывает тир unknown).
 */
export function hasRunway(
  r: QuotaReport,
  now: number,
  estimatedPercent: number,
  reservePercent: number = RESERVE_FLOOR_PERCENT,
): boolean {
  for (const w of r.windows) {
    const remaining = windowRemainingPercent(w);
    if (remaining === null) continue;
    if (typeof w.resetsAt === 'number' && w.resetsAt <= now) continue;
    if (remaining - reservePercent < estimatedPercent) return false;
  }
  return true;
}

/**
 * Автопродолжение после сброса: только подписка, надёжный resetsAt исчерпанного
 * окна в пределах 16 ч → resetsAt + grace. Иначе undefined (без автопродолжения).
 */
export function scheduleQuotaResume(r: QuotaReport, now: number): number | undefined {
  if (r.billing !== 'subscription') return undefined;
  let earliest: number | undefined;
  for (const w of r.windows) {
    const remaining = windowRemainingPercent(w);
    if (remaining === null || remaining > 0) continue;
    if (typeof w.resetsAt !== 'number' || w.resetsAt <= now) continue;
    if (earliest === undefined || w.resetsAt < earliest) earliest = w.resetsAt;
  }
  if (earliest === undefined || earliest - now > MAX_AUTO_RESUME_MS) return undefined;
  return earliest + RESUME_GRACE_MS;
}

export interface RankResult {
  order: QuotaReport[];
  deferred: { provider: string; resumeAt?: number }[];
}

/**
 * Тиры: 1) подписка-с-запасом (score↓) 2) unknown/stale 3) usage (цена↑)
 * 4) подписка без runway. Исчерпанные → deferred с resumeAt (если надёжен).
 */
export function rankCandidates(
  reports: QuotaReport[],
  now: number,
  opts: { estimatedUsagePercent?: number } = {},
): RankResult {
  const estimated = opts.estimatedUsagePercent ?? 0;
  const tier1: QuotaReport[] = [];
  const tier2: QuotaReport[] = [];
  const tier3: QuotaReport[] = [];
  const tier4: QuotaReport[] = [];
  const deferred: { provider: string; resumeAt?: number }[] = [];
  for (const r of reports) {
    if (isExhausted(r, now)) {
      deferred.push({ provider: r.provider, resumeAt: scheduleQuotaResume(r, now) });
      continue;
    }
    const score = quotaScore(r, now);
    if (score === null || r.stale) {
      tier2.push(r);
    } else if (r.billing === 'usage') {
      tier3.push(r);
    } else if (hasRunway(r, now, estimated)) {
      tier1.push(r);
    } else {
      tier4.push(r);
    }
  }
  tier1.sort((a, b) => (quotaScore(b, now) ?? 0) - (quotaScore(a, now) ?? 0));
  tier3.sort((a, b) => (a.estimatedCostUsd ?? Infinity) - (b.estimatedCostUsd ?? Infinity));
  return { order: [...tier1, ...tier2, ...tier3, ...tier4], deferred };
}

/**
 * Хранилище квотных отчётов. Отчёты подаются вызывающим (авто-поллинга нет —
 * см. docs/limitations.md). recordProviderError — намеренный no-op: ошибка
 * провайдера не доказательство исчерпания квоты (её обрабатывает circuit breaker).
 */
export class QuotaTracker {
  private reports = new Map<string, QuotaReport>();

  set(report: QuotaReport): void {
    this.reports.set(report.provider, report);
  }

  get(provider: string): QuotaReport | undefined {
    return this.reports.get(provider);
  }

  all(): QuotaReport[] {
    return [...this.reports.values()];
  }

  recordProviderError(_provider: string): void {
    // no-op: 429/5xx могли быть сетевыми/аварийными; квоту меняют только отчёты
  }
}
