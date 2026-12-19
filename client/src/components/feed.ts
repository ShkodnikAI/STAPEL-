/**
 * Живой фид сессий (L1, W17-003): опрос GET /sessions оркестратора и слияние
 * с локальным состоянием App. Чистая логика; транспорт инъектируется (в App —
 * fetch, в тестах — fake). Fail-closed: невалидный снимок → reason 'invalid',
 * сетевая ошибка/не-200 → 'unreachable'; App не падает и продолжает работу с
 * локальными сессиями. Правила слияния: фид авторитетен для state; локальный
 * 'read' не перезаписывается фидовым 'unread' (overlay прочтения — действие
 * пользователя); локальные-only сессии (импортированные) сохраняются.
 */
import type { SessionInfo } from './attention.ts';
import { parseSessions } from './session-store.ts';

export interface FeedSnapshot {
  sessions: SessionInfo[];
  seq: number;
}

export type FeedPoll =
  | { ok: true; snapshot: FeedSnapshot }
  | { ok: false; reason: 'unreachable' | 'invalid' };

/** Минимальный структурный контракт транспорта (совместим с fetch). */
export interface FeedResponse {
  ok: boolean;
  status: number;
  json(): Promise<unknown>;
}

export type FeedFetcher = (url: string) => Promise<FeedResponse>;

/**
 * Fail-closed разбор снимка { sessions, seq } (контракт W17-002):
 * валидация сессий переиспользует parseSessions — частичного импорта нет.
 */
export function parseFeedSnapshot(raw: unknown): { snapshot: FeedSnapshot | null; errors: string[] } {
  if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) {
    return { snapshot: null, errors: ['снимок не объект: ожидается { sessions, seq }'] };
  }
  const o = raw as Record<string, unknown>;
  const parsed = parseSessions(o.sessions);
  const errors = [...parsed.errors];
  const seq = o.seq;
  if (typeof seq !== 'number' || !Number.isInteger(seq) || seq < 0) {
    errors.push('seq: неотрицательное целое');
  }
  if (errors.length > 0) return { snapshot: null, errors };
  return { snapshot: { sessions: parsed.sessions, seq: seq as number }, errors: [] };
}

/**
 * Транспорт по умолчанию (W19-008, e2e «логин → свой фид»): cookie-сессия
 * stapel_sid обязана доходить до фида — credentials:'include' (same-origin
 * через dev-proxy /api и /auth; cross-origin — только с CORS allow-credentials).
 */
export const defaultFeedFetcher: FeedFetcher = (url) => fetch(url, { credentials: 'include' });

/** Один опрос фида: сеть/не-200 → 'unreachable', мусор в теле → 'invalid'. */
export async function pollFeed(url: string, fetcher: FeedFetcher = defaultFeedFetcher): Promise<FeedPoll> {
  let res: FeedResponse;
  try {
    res = await fetcher(url);
  } catch {
    return { ok: false, reason: 'unreachable' };
  }
  if (!res.ok) return { ok: false, reason: 'unreachable' };
  let raw: unknown;
  try {
    raw = await res.json();
  } catch {
    return { ok: false, reason: 'invalid' };
  }
  const parsed = parseFeedSnapshot(raw);
  return parsed.snapshot ? { ok: true, snapshot: parsed.snapshot } : { ok: false, reason: 'invalid' };
}

/**
 * Слияние локальных и фидовых сессий: фид-порядок сохраняется, затем
 * локальные-only по id. Вход не мутируется; выход детерминирован.
 * Overlay: локальный 'read' побеждает фидовый 'unread' (прочтение —
 * локальное действие пользователя; фид его не отменяет).
 */
export function mergeFeedSessions(local: readonly SessionInfo[], feed: readonly SessionInfo[]): SessionInfo[] {
  const localById = new Map(local.map((s) => [s.id, s]));
  const merged: SessionInfo[] = [];
  const seen = new Set<string>();
  for (const f of feed) {
    if (seen.has(f.id)) continue;
    seen.add(f.id);
    const l = localById.get(f.id);
    const state = l && l.state === 'read' && f.state === 'unread' ? 'read' : f.state;
    merged.push({ id: f.id, title: f.title, state });
  }
  const localOnly = local
    .filter((s) => !seen.has(s.id))
    .sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
  return [...merged, ...localOnly];
}
