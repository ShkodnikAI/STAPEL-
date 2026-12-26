/**
 * Персистентность фида сессий (L2, W18-004): JSON-файлы по пользователю,
 * атомарная запись tmp + fsync + rename — семантика W17-001 (jsonFileStore
 * из auth/persist.ts переиспользуется импортом, auth-код НЕ меняется).
 * Fail-closed загрузка: повреждённый файл или запись неверной формы →
 * FEED_PERSIST_LOAD_FAILED с путём; отсутствующий файл → пустое состояние
 * пользователя. seq хранится в файле — монотонность переживает перезапуск.
 * Runtime-зависимостей нет (node:fs/node:path через auth/persist.ts).
 */
import { jsonFileStore } from '../auth/persist.ts';
import {
  SESSION_STATES, FEED_EVENT_KINDS,
  type FeedSession, type FeedEvent,
} from './feed.ts';

export const FEED_PERSIST_VERSION = 1;

export interface FeedPersistState {
  version: typeof FEED_PERSIST_VERSION;
  userId: string;
  sessions: FeedSession[];
  events: FeedEvent[];
  seq: number;
}

/** Ошибка загрузки (fail-closed): код + путь — по образцу PersistLoadError (W17-001). */
export class FeedPersistLoadError extends Error {
  readonly code = 'FEED_PERSIST_LOAD_FAILED';
  constructor(public path: string, reason: string) {
    super(`FEED_PERSIST_LOAD_FAILED: ${path}: ${reason}`);
    this.name = 'FeedPersistLoadError';
  }
}

/** Ошибка записи: код + путь; состояние фида в памяти не меняется. */
export class FeedPersistSaveError extends Error {
  readonly code = 'FEED_PERSIST_SAVE_FAILED';
  constructor(public path: string, reason: string) {
    super(`FEED_PERSIST_SAVE_FAILED: ${path}: ${reason}`);
    this.name = 'FeedPersistSaveError';
  }
}

/**
 * Имя файла пользователя: разрешены [A-Za-z0-9_-], прочее → '_'.
 * Пустой/пробельный userId отклоняется — путь файла детерминирован и безопасен.
 */
export function feedFileName(userId: string): string {
  if (typeof userId !== 'string' || userId.trim() === '') {
    throw new FeedPersistLoadError('(userId)', 'userId: непустая строка');
  }
  const safe = userId.replace(/[^A-Za-z0-9_-]/g, '_');
  return `${safe}.json`;
}

function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === 'object' && v !== null && !Array.isArray(v);
}

function parseFeedSession(raw: unknown): FeedSession {
  if (!isRecord(raw)) throw new Error('сессия: объект');
  const { id, title, state, updatedAt } = raw;
  if (typeof id !== 'string' || id.trim() === '') throw new Error('сессия.id: непустая строка');
  if (typeof title !== 'string' || title.trim() === '') throw new Error('сессия.title: непустая строка');
  if (typeof state !== 'string' || !(SESSION_STATES as readonly string[]).includes(state)) {
    throw new Error(`сессия.state: неизвестное состояние «${String(state)}»`);
  }
  if (typeof updatedAt !== 'number' || !Number.isFinite(updatedAt) || updatedAt < 0) {
    throw new Error('сессия.updatedAt: конечное число ≥ 0');
  }
  // projectId — опционален (W22-003): присутствует → непустая строка (fail-closed).
  const projectId = raw.projectId;
  if (projectId !== undefined && (typeof projectId !== 'string' || projectId.trim() === '')) {
    throw new Error('сессия.projectId: непустая строка или отсутствует');
  }
  return { id, title, state: state as FeedSession['state'], updatedAt, ...(projectId !== undefined ? { projectId } : {}) };
}

function parseFeedEvent(raw: unknown): FeedEvent {
  if (!isRecord(raw)) throw new Error('событие: объект');
  const { seq, at, sessionId, kind, detail } = raw;
  if (typeof seq !== 'number' || !Number.isInteger(seq) || seq < 1) throw new Error('событие.seq: целое ≥ 1');
  if (typeof at !== 'number' || !Number.isFinite(at) || at < 0) throw new Error('событие.at: конечное число ≥ 0');
  if (typeof sessionId !== 'string' || sessionId.trim() === '') throw new Error('событие.sessionId: непустая строка');
  if (typeof kind !== 'string' || !(FEED_EVENT_KINDS as readonly string[]).includes(kind)) {
    throw new Error(`событие.kind: неизвестный тип «${String(kind)}»`);
  }
  if (detail !== undefined && !isRecord(detail)) throw new Error('событие.detail: объект или отсутствует');
  return { seq, at, sessionId, kind: kind as FeedEvent['kind'], ...(detail ? { detail } : {}) };
}

/**
 * Fail-closed разбор состояния: undefined (нет файла) → пустое состояние
 * пользователя; иначе version/userId/записи проверяются полностью.
 * seq ≥ максимального seq событий — инвариант монотонности.
 */
export function parseFeedState(raw: unknown, userId: string): FeedPersistState {
  const empty: FeedPersistState = { version: FEED_PERSIST_VERSION, userId, sessions: [], events: [], seq: 0 };
  if (raw === undefined) return empty;
  if (!isRecord(raw)) throw new Error('состояние: объект');
  if (raw.version !== FEED_PERSIST_VERSION) throw new Error(`version: ожидался ${FEED_PERSIST_VERSION}, получен «${String(raw.version)}»`);
  if (raw.userId !== userId) throw new Error(`userId: ожидался «${userId}», получен «${String(raw.userId)}»`);
  if (!Array.isArray(raw.sessions)) throw new Error('sessions: массив');
  if (!Array.isArray(raw.events)) throw new Error('events: массив');
  if (typeof raw.seq !== 'number' || !Number.isInteger(raw.seq) || raw.seq < 0) throw new Error('seq: целое ≥ 0');
  const sessions = raw.sessions.map(parseFeedSession);
  const events = raw.events.map(parseFeedEvent);
  const maxEventSeq = events.reduce((m, e) => (e.seq > m ? e.seq : m), 0);
  if (raw.seq < maxEventSeq) throw new Error(`seq (${raw.seq}) меньше максимального seq событий (${maxEventSeq})`);
  return { version: FEED_PERSIST_VERSION, userId, sessions, events, seq: raw.seq };
}

export interface FeedStore {
  readonly path: string;
  /** Загрузка: нет файла → пустое состояние; повреждение → FeedPersistLoadError. */
  load(): FeedPersistState;
  /** Атомарная запись (tmp + fsync + rename); сбой → FeedPersistSaveError. */
  save(state: FeedPersistState): void;
}

/** Хранилище состояния одного пользователя: <dir>/<feedFileName(userId)>. */
export function openFeedStore(dir: string, userId: string): FeedStore {
  const name = feedFileName(userId);
  const path = `${dir.replace(/\/+$/, '')}/${name}`;
  const store = jsonFileStore<FeedPersistState>(path, (raw) => parseFeedState(raw, userId));
  return {
    path: store.path,
    load() {
      try {
        return store.load();
      } catch (e) {
        const reason = e instanceof Error ? e.message.replace(/^PERSIST_LOAD_FAILED: [^:]*: /, '') : String(e);
        throw new FeedPersistLoadError(store.path, reason);
      }
    },
    save(state: FeedPersistState) {
      try {
        store.save(state);
      } catch (e) {
        throw new FeedPersistSaveError(store.path, e instanceof Error ? e.message : String(e));
      }
    },
  };
}
