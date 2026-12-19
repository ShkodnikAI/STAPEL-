/**
 * Персистентность ReviewBase между прогонами (W19-002, limitations #21).
 * In-memory ReviewBase (review-verdict.ts, W13-001) сохранена аддитивно: этот
 * модуль только сериализует/восстанавливает её состояние в JSON-файл.
 *
 * Контракты:
 * - атомарная запись: tmp + fsync + rename (частичная запись не видна читателю);
 * - fail-closed загрузка: файл есть, но JSON битый/поля неверные →
 *   ReviewBaseLoadError (REVIEW_BASE_LOAD_FAILED) с путём; файла нет → дефолт
 *   (base = null, отклонённых нет) — это НЕ ошибка;
 * - инварианты W13-001 не ослабляются: advance только на CLEAN, override только
 *   с непустой причиной (при восстановлении причина обязательна).
 * CLI (для гейта 04, python): `tsx review-base.ts show --file=PATH` и
 * `tsx review-base.ts advance --file=PATH --commit=SHA --verdict=CLEAN|FINDINGS|FAILED`
 * печатают JSON состояния в stdout; ошибка загрузки → непустой exit code.
 */
import { writeFileSync, readFileSync, existsSync, renameSync, openSync, fsyncSync, closeSync, mkdirSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { randomBytes } from 'node:crypto';
import { ReviewBase, type ReviewVerdict, type OverrideEntry } from './review-verdict.ts';

export interface ReviewBaseState {
  /** Коммит, до которого ревью чисто (null — базы ещё нет). */
  base: string | null;
  /** Отклонённые findings: [id, причина] (override базу не двигает, W13-001). */
  declined: [string, string][];
  updated_at: string;
  last_commit: string | null;
  last_verdict: ReviewVerdict['kind'] | null;
}

export class ReviewBaseLoadError extends Error {
  readonly code = 'REVIEW_BASE_LOAD_FAILED';
  constructor(public readonly filePath: string, detail: string) {
    super(`REVIEW_BASE_LOAD_FAILED: ${filePath}: ${detail}`);
    this.name = 'ReviewBaseLoadError';
  }
}

export function defaultReviewBaseState(): ReviewBaseState {
  return { base: null, declined: [], updated_at: '', last_commit: null, last_verdict: null };
}

function isStateShape(v: unknown): v is ReviewBaseState {
  if (typeof v !== 'object' || v === null || Array.isArray(v)) return false;
  const o = v as Record<string, unknown>;
  if (!(o.base === null || typeof o.base === 'string')) return false;
  if (!Array.isArray(o.declined)) return false;
  for (const e of o.declined) {
    if (!Array.isArray(e) || e.length !== 2 || typeof e[0] !== 'string' || typeof e[1] !== 'string') return false;
    if (!e[1].trim()) return false; // инвариант W13-001: причина обязательна
  }
  if (!(o.last_commit === null || typeof o.last_commit === 'string')) return false;
  if (!(o.last_verdict === null || o.last_verdict === 'CLEAN' || o.last_verdict === 'FINDINGS' || o.last_verdict === 'FAILED')) return false;
  return true;
}

/** Fail-closed загрузка: битый файл — ошибка, отсутствие файла — дефолт. */
export function loadReviewBaseState(filePath: string): ReviewBaseState {
  if (!existsSync(filePath)) return defaultReviewBaseState();
  let raw: string;
  try {
    raw = readFileSync(filePath, 'utf8');
  } catch (e) {
    throw new ReviewBaseLoadError(filePath, `read: ${String(e)}`);
  }
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch (e) {
    throw new ReviewBaseLoadError(filePath, `json: ${String(e)}`);
  }
  if (!isStateShape(parsed)) throw new ReviewBaseLoadError(filePath, 'schema mismatch (fail-closed)');
  return parsed;
}

/** Атомарная запись: tmp рядом с целью + fsync + rename. */
export function saveReviewBaseState(filePath: string, state: ReviewBaseState): void {
  const abs = resolve(filePath);
  mkdirSync(dirname(abs), { recursive: true });
  const tmp = join(dirname(abs), `.${basenameOf(abs)}.tmp-${randomBytes(6).toString('hex')}`);
  writeFileSync(tmp, JSON.stringify(state, null, 2) + '\n', 'utf8');
  const fd = openSync(tmp, 'r+');
  try {
    fsyncSync(fd);
  } finally {
    closeSync(fd);
  }
  renameSync(tmp, abs);
}

function basenameOf(p: string): string {
  return p.split('/').pop() ?? 'review-base';
}

/** Восстановление in-memory базы из состояния (override с причинами из файла). */
export function reviewBaseFromState(state: ReviewBaseState): ReviewBase {
  const rb = new ReviewBase(state.base);
  const entries: OverrideEntry[] = state.declined.map(([findingId, reason]) => ({ findingId, reason }));
  if (entries.length) rb.override(entries);
  return rb;
}

export function stateFromReviewBase(rb: ReviewBase, meta: { updated_at: string; last_commit: string | null; last_verdict: ReviewVerdict['kind'] | null }): ReviewBaseState {
  return {
    base: rb.getBase(),
    declined: [...rb.declinedReasons().entries()].map(([id, reason]) => [id, reason] as [string, string]),
    updated_at: meta.updated_at,
    last_commit: meta.last_commit,
    last_verdict: meta.last_verdict,
  };
}

/**
 * Двигает персистентную базу только на CLEAN (W13-001); FINDINGS/FAILED —
 * состояние всё равно сохраняется (для аудита), но base не меняется.
 * Ошибка загрузки пробрасывается (fail-closed): вызывающий решает политику.
 */
export function advanceReviewBaseFile(filePath: string, commit: string, verdict: ReviewVerdict): { advanced: boolean; state: ReviewBaseState } {
  const loaded = loadReviewBaseState(filePath);
  const rb = reviewBaseFromState(loaded);
  const advanced = rb.advance(commit, verdict);
  const state = stateFromReviewBase(rb, {
    updated_at: new Date().toISOString(),
    last_commit: commit,
    last_verdict: verdict.kind,
  });
  saveReviewBaseState(filePath, state);
  return { advanced, state };
}

// --- CLI для гейта 04 (python) -------------------------------------------------

function cliMain(argv: string[]): number {
  const cmd = argv[0];
  const opts: Record<string, string> = {};
  for (const a of argv.slice(1)) {
    const m = a.match(/^--([^=]+)=(.*)$/s);
    if (m) opts[m[1]] = m[2];
  }
  const file = opts.file;
  if (!file) {
    console.error('review-base CLI: --file=PATH обязателен');
    return 2;
  }
  try {
    if (cmd === 'show') {
      console.log(JSON.stringify(loadReviewBaseState(file)));
      return 0;
    }
    if (cmd === 'advance') {
      const commit = opts.commit;
      const verdict = opts.verdict;
      if (!commit || (verdict !== 'CLEAN' && verdict !== 'FINDINGS' && verdict !== 'FAILED')) {
        console.error('review-base CLI: advance требует --commit=SHA и --verdict=CLEAN|FINDINGS|FAILED');
        return 2;
      }
      const { advanced, state } = advanceReviewBaseFile(file, commit, { kind: verdict });
      console.log(JSON.stringify({ advanced, state }));
      return 0;
    }
    console.error('review-base CLI: неизвестная команда ' + String(cmd));
    return 2;
  } catch (e) {
    console.error(e instanceof ReviewBaseLoadError ? e.message : `review-base CLI: ${String(e)}`);
    return 1;
  }
}

const invokedDirectly = process.argv[1] && resolve(process.argv[1]) === resolve(new URL(import.meta.url).pathname);
if (invokedDirectly) process.exit(cliMain(process.argv.slice(2)));
