/**
 * Fail-closed вердикт ревью (L2, паттерн fail-closed-review-verdict, W13-001).
 * Clean-room адаптация mjolnir@41e4a970 (GPL-3.0-only): собственная реализация
 * по описанию паттерна, чужой код не копируется.
 *
 * Правила:
 * - CLEAN только по явному сентинелу «No findings.» (trim, case-insensitive);
 * - пустой/пробельный ответ ревьювера → FAILED (молчание ≠ отсутствие находок);
 * - любой иной текст → FINDINGS с ограниченным хвостом (≤64 KiB);
 * - review-база двигается ТОЛЬКО после CLEAN; override с причинами базу не
 *   двигает, отклонённые findings скрываются из следующих отчётов; движение
 *   базы очищает список отклонённых.
 */

export const CLEAN_SENTINEL = 'No findings.';
export const SYNTHESIS_LIMIT_BYTES = 64 * 1024;

export type VerdictKind = 'CLEAN' | 'FINDINGS' | 'FAILED';

export interface ReviewVerdict {
  kind: VerdictKind;
  /** Хвост текста находок (только для FINDINGS), ограничен SYNTHESIS_LIMIT_BYTES. */
  synthesis?: string;
  /** Причина провала (только для FAILED). */
  reason?: string;
}

/** Классификация ответа ревьювера fail-closed: молчание и мусор — не CLEAN. */
export function classifyReviewOutput(raw: string): ReviewVerdict {
  const stripped = raw.trim();
  if (!stripped) return { kind: 'FAILED', reason: 'EMPTY_REVIEW_OUTPUT' };
  if (stripped.toLowerCase() === CLEAN_SENTINEL.toLowerCase()) return { kind: 'CLEAN' };
  const buf = Buffer.from(stripped, 'utf8');
  const synthesis =
    buf.length > SYNTHESIS_LIMIT_BYTES
      ? buf.subarray(buf.length - SYNTHESIS_LIMIT_BYTES).toString('utf8')
      : stripped;
  return { kind: 'FINDINGS', synthesis };
}

export interface Finding {
  id: string;
  text: string;
}

export interface OverrideEntry {
  findingId: string;
  reason: string;
}

/**
 * Review-база: коммит, до которого ревью чисто. Advance только на CLEAN.
 * Override требует непустую причину для каждого finding, базу не двигает;
 * отклонённые findings фильтруются из последующих отчётов до advance.
 */
export class ReviewBase {
  private base: string | null;
  private declined = new Map<string, string>();

  constructor(base: string | null = null) {
    this.base = base;
  }

  getBase(): string | null {
    return this.base;
  }

  /** Двигает базу только на CLEAN; очищает отклонённые. true = база двинулась. */
  advance(commit: string, verdict: ReviewVerdict): boolean {
    if (verdict.kind !== 'CLEAN') return false;
    this.base = commit;
    this.declined.clear();
    return true;
  }

  /** Override: причина обязательна для каждого finding; база НЕ двигается. */
  override(entries: OverrideEntry[]): void {
    for (const e of entries) {
      if (!e.reason || !e.reason.trim()) {
        throw new Error('OVERRIDE_REASON_REQUIRED: ' + e.findingId);
      }
    }
    for (const e of entries) this.declined.set(e.findingId, e.reason.trim());
  }

  /** Скрывает ранее отклонённые findings из нового отчёта. */
  filterFindings(findings: Finding[]): Finding[] {
    return findings.filter((f) => !this.declined.has(f.id));
  }

  declinedReasons(): ReadonlyMap<string, string> {
    return this.declined;
  }
}
