/**
 * Хранилище сессий (L1, W15-001): состояние App для очереди внимания.
 * Чистая логика без runtime-зависимостей; хранилище инъектируется (в App —
 * localStorage). Источник данных — импорт JSON-состояния сессий; живой фид
 * оркестратора НЕ подключён (limitations #28). Демо-сессии не выдумываются.
 */
import { markRead, type SessionInfo, type SessionState } from './attention.ts';

export const SESSIONS_STORAGE_KEY = 'stapel.sessions.v1';

const STATES: readonly SessionState[] = ['running', 'failed', 'unreachable', 'needs-input', 'unread', 'read', 'done'];

/**
 * Fail-closed валидация импорта: массив записей { id, title, state } с
 * непустыми строками, известным state и уникальными id. Любая ошибка →
 * пустой список + причины (частичного импорта не бывает). Вход не мутируется.
 */
export function parseSessions(raw: unknown): { sessions: SessionInfo[]; errors: string[] } {
  if (!Array.isArray(raw)) return { sessions: [], errors: ['Вход не массив сессий: ожидается [{ id, title, state }]'] };
  const errors: string[] = [];
  const seen = new Set<string>();
  raw.forEach((item, i) => {
    if (typeof item !== 'object' || item === null || Array.isArray(item)) {
      errors.push(`сессия ${i}: запись не объект`);
      return;
    }
    const s = item as Record<string, unknown>;
    if (typeof s.id !== 'string' || s.id.trim() === '') errors.push(`сессия ${i}: пустой id`);
    else if (seen.has(s.id)) errors.push(`сессия ${i}: дубликат id «${s.id}»`);
    else seen.add(s.id);
    if (typeof s.title !== 'string' || s.title.trim() === '') errors.push(`сессия ${i}: пустой title`);
    if (typeof s.state !== 'string' || !(STATES as readonly string[]).includes(s.state)) {
      errors.push(`сессия ${i}: неизвестное состояние «${String(s.state)}»`);
    }
  });
  if (errors.length > 0) return { sessions: [], errors };
  return {
    sessions: raw.map((item) => {
      const s = item as Record<string, unknown>;
      return { id: s.id as string, title: s.title as string, state: s.state as SessionState };
    }),
    errors: [],
  };
}

/** Детерминированный экспорт: сортировка по id, стабильный JSON с хвостовым \n. */
export function serializeSessions(sessions: readonly SessionInfo[]): string {
  const sorted = [...sessions].sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
  return JSON.stringify(sorted, null, 2) + '\n';
}

/**
 * Открытие сессии: markRead снимает только unread (ошибки/вопросы прочтением
 * не сбрасываются — семантика attention.ts). Новый массив; вход не мутируется.
 */
export function openSession(sessions: readonly SessionInfo[], id: string): SessionInfo[] {
  return sessions.map((s) => (s.id === id ? markRead(s) : s));
}

/** Минимальный контракт хранилища (localStorage в App; в тестах — fake). */
export interface SessionStorage {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

/** Повреждённое/недоступное хранилище → пустой список без падения. */
export function loadSessions(storage: SessionStorage): SessionInfo[] {
  try {
    const raw = storage.getItem(SESSIONS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = parseSessions(JSON.parse(raw));
    return parsed.errors.length > 0 ? [] : parsed.sessions;
  } catch {
    return [];
  }
}

/** Сбой хранилища (quota/private mode) не роняет App: сессии живут в памяти. */
export function saveSessions(storage: SessionStorage, sessions: readonly SessionInfo[]): void {
  try {
    storage.setItem(SESSIONS_STORAGE_KEY, serializeSessions(sessions));
  } catch {
    // хранилище недоступно — персистентность отключена, состояние в памяти
  }
}
