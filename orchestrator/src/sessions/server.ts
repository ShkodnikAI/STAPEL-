/**
 * HTTP-сервис фида сессий (L2, W17-002; W18-004: авторизация + разделение
 * по пользователям + персистентность). Тонкая обёртка node:http; runtime-
 * зависимостей нет. GET /health открыт; прочие роуты требуют валидную
 * cookie-сессию (SessionStore из W17-001 используется импортом, auth-код не
 * меняется): без сессии → 401 UNAUTHENTICATED. Фиды пользователей изолированы:
 * /sessions, /events и POST-роуты возвращают/меняют ТОЛЬКО свои сессии;
 * чужой sessionId → 404 FEED_SESSION_NOT_FOUND (без утечки факта существования).
 * GET /sessions → {sessions, seq}; GET /events?since=N → {events, seq}
 * (невалидный since → 400); POST /sessions → upsert; POST /sessions/transition;
 * POST /sessions/router-event. Коды: FEED_INVALID_INPUT → 400,
 * FEED_SESSION_NOT_FOUND → 404, FEED_READ_NOT_UNREAD → 409; невалидный JSON →
 * 400, тело > 1 MiB → 413, неизвестный путь → 404, неверный метод → 405
 * (семантика design/gtm-сервисов); повреждённое хранилище → 500
 * FEED_PERSIST_LOAD_FAILED с путём (fail-closed), сбой записи → 500
 * FEED_PERSIST_SAVE_FAILED.
 */
import { createServer, type IncomingMessage, type ServerResponse } from 'node:http';
import type { AddressInfo } from 'node:net';
import {
  SessionFeed, FeedInputError, SessionNotFoundError, ReadNotUnreadError,
  SESSION_STATES, type SessionState,
} from './feed.ts';
import { FeedPersistLoadError, FeedPersistSaveError, openFeedStore, FEED_PERSIST_VERSION } from './persist.ts';
import { parseSessionCookie, type SessionStore } from '../auth/session.ts';

/** Проверка пользователя запроса; null → 401 UNAUTHENTICATED. */
export interface FeedAuth {
  resolveUser(req: IncomingMessage): string | null;
}

/**
 * Стандартная проверка: cookie stapel_sid → SessionStore.get (W17-001).
 * Невалидная/просроченная сессия → null (детерминированные 401).
 */
export function sessionStoreAuth(sessions: SessionStore): FeedAuth {
  return {
    resolveUser(req: IncomingMessage): string | null {
      const sid = parseSessionCookie(req.headers.cookie);
      if (!sid) return null;
      const session = sessions.get(sid);
      return session ? session.userId : null;
    },
  };
}

export interface FeedUserStoreOpts {
  now?: () => number;
  cap?: number;
}

/**
 * Фиды по пользователям. feedFor — ленивое создание/загрузка (может бросить
 * FeedPersistLoadError); persist — фиксация состояния после мутаций.
 */
export interface FeedUserStore {
  feedFor(userId: string): SessionFeed;
  persist(userId: string): void;
}

/** In-memory дефолт (W17-002 семантика): перезапуск процесса очищает реестр. */
export function inMemoryUserFeeds(opts: FeedUserStoreOpts = {}): FeedUserStore {
  const feeds = new Map<string, SessionFeed>();
  return {
    feedFor(userId: string): SessionFeed {
      let feed = feeds.get(userId);
      if (!feed) {
        feed = new SessionFeed({ now: opts.now, cap: opts.cap });
        feeds.set(userId, feed);
      }
      return feed;
    },
    persist(): void {
      /* in-memory: состояние не переживает процесс — сохранять нечего. */
    },
  };
}

/**
 * Персистентное хранилище (W18-004): JSON-файл на пользователя в dir
 * (STAPEL_FEED_DIR → .data/sessions, вне git). Первая выборка пользователя
 * загружает файл fail-closed; каждая мутация атомарно пишется обратно.
 */
export function persistentUserFeeds(dir: string, opts: FeedUserStoreOpts = {}): FeedUserStore {
  const feeds = new Map<string, SessionFeed>();
  const stores = new Map<string, ReturnType<typeof openFeedStore>>();
  const storeFor = (userId: string) => {
    let store = stores.get(userId);
    if (!store) {
      store = openFeedStore(dir, userId);
      stores.set(userId, store);
    }
    return store;
  };
  return {
    feedFor(userId: string): SessionFeed {
      let feed = feeds.get(userId);
      if (!feed) {
        const state = storeFor(userId).load();
        feed = new SessionFeed({
          now: opts.now,
          cap: opts.cap,
          restore: { sessions: state.sessions, events: state.events, seq: state.seq },
        });
        feeds.set(userId, feed);
      }
      return feed;
    },
    persist(userId: string): void {
      const feed = feeds.get(userId);
      if (!feed) return;
      const { sessions, events, seq } = feed.exportState();
      storeFor(userId).save({ version: FEED_PERSIST_VERSION, userId, sessions, events, seq });
    },
  };
}

export interface SessionServerOpts {
  /** Проверка cookie-сессии (W18-004): все роуты кроме /health требуют пользователя. */
  auth: FeedAuth;
  /** Фиды пользователей: in-memory (дефолт-поведение W17-002) или персистентные. */
  users: FeedUserStore;
  port?: number;
  /** Конвенция preview.ts: 0.0.0.0; для тестов — 127.0.0.1. */
  host?: string;
}

export interface SessionServerHandle {
  port: number;
  close(): Promise<void>;
}

const MAX_BODY = 1_048_576; // 1 MiB

function send(res: ServerResponse, code: number, body: unknown): void {
  res.writeHead(code, { 'content-type': 'application/json; charset=utf-8' });
  res.end(JSON.stringify(body));
}

/** Тело читается до конца (drain), но свыше лимита не накапливается → 413. */
function readBody(req: IncomingMessage): Promise<{ body: string; tooLarge: boolean }> {
  return new Promise((resolve, reject) => {
    let size = 0;
    let tooLarge = false;
    const chunks: Buffer[] = [];
    req.on('data', (d: Buffer) => {
      size += d.length;
      if (size > MAX_BODY) {
        tooLarge = true;
        chunks.length = 0;
      } else if (!tooLarge) {
        chunks.push(d);
      }
    });
    req.on('end', () => resolve({ body: Buffer.concat(chunks).toString('utf8'), tooLarge }));
    req.on('error', reject);
  });
}

/** since: целое ≥ 0; отсутствует → 0; иначе null (→ 400 INVALID_SINCE). */
export function parseSince(search: string): number | null {
  const params = new URLSearchParams(search);
  const raw = params.get('since');
  if (raw === null) return 0;
  if (!/^[0-9]+$/.test(raw)) return null;
  return Number(raw);
}

export async function startSessionServer(opts: SessionServerOpts): Promise<SessionServerHandle> {
  const { auth, users } = opts;

  const readJson = async (req: IncomingMessage, res: ServerResponse): Promise<Record<string, unknown> | null> => {
    const { body, tooLarge } = await readBody(req);
    if (tooLarge) {
      send(res, 413, { error: 'BODY_TOO_LARGE' });
      return null;
    }
    let input: unknown;
    try {
      input = JSON.parse(body);
    } catch {
      send(res, 400, { error: 'INVALID_JSON' });
      return null;
    }
    if (typeof input !== 'object' || input === null || Array.isArray(input)) {
      send(res, 400, { error: 'INVALID_INPUT', reasons: ['тело: объект'] });
      return null;
    }
    return input as Record<string, unknown>;
  };

  /** Фид пользователя; ошибки хранилища → детерминированные 500, ответ отправлен. */
  const userFeed = (userId: string, res: ServerResponse): SessionFeed | null => {
    try {
      return users.feedFor(userId);
    } catch (e) {
      if (e instanceof FeedPersistLoadError) {
        send(res, 500, { error: e.code, path: e.path });
        return null;
      }
      throw e;
    }
  };

  /** Фиксация после мутации; сбой записи → 500 (fail-loud, состояние в памяти сохранено). */
  const persistOrFail = (userId: string, res: ServerResponse): boolean => {
    try {
      users.persist(userId);
      return true;
    } catch (e) {
      if (e instanceof FeedPersistSaveError) {
        send(res, 500, { error: e.code, path: e.path });
        return false;
      }
      throw e;
    }
  };

  const server = createServer(async (req, res) => {
    try {
      const url = new URL(req.url ?? '/', 'http://localhost');
      const path = url.pathname;
      if (path === '/health') {
        if (req.method !== 'GET') return send(res, 405, { error: 'METHOD_NOT_ALLOWED' });
        return send(res, 200, { status: 'ok', service: 'sessions' });
      }
      // W18-004: без валидной cookie-сессии фида нет — детерминированные 401.
      const userId = auth.resolveUser(req);
      if (!userId) return send(res, 401, { error: 'UNAUTHENTICATED' });
      const feed = userFeed(userId, res);
      if (!feed) return;
      if (path === '/sessions') {
        if (req.method === 'GET') {
          // W22-003: фильтр по проекту — ?projectId=X возвращает только сессии
          // проекта; без параметра — прежнее поведение (все сессии владельца).
          const pid = url.searchParams.get('projectId');
          if (pid !== null) {
            if (pid.trim() === '') {
              return send(res, 400, { error: 'FEED_INVALID_INPUT', reasons: ['projectId: непустая строка или отсутствует'] });
            }
            return send(res, 200, {
              sessions: feed.snapshot().filter((s) => s.projectId === pid),
              seq: feed.currentSeq,
            });
          }
          return send(res, 200, { sessions: feed.snapshot(), seq: feed.currentSeq });
        }
        if (req.method === 'POST') {
          const input = await readJson(req, res);
          if (!input) return;
          try {
            const session = feed.upsert(input);
            if (!persistOrFail(userId, res)) return;
            return send(res, 200, { ok: true, session });
          } catch (e) {
            if (e instanceof FeedInputError) return send(res, 400, { error: e.code, reasons: e.reasons });
            throw e;
          }
        }
        return send(res, 405, { error: 'METHOD_NOT_ALLOWED' });
      }
      if (path === '/events') {
        if (req.method !== 'GET') return send(res, 405, { error: 'METHOD_NOT_ALLOWED' });
        const since = parseSince(url.search);
        if (since === null) return send(res, 400, { error: 'INVALID_SINCE' });
        return send(res, 200, { events: feed.eventsSince(since), seq: feed.currentSeq });
      }
      if (path === '/sessions/transition') {
        if (req.method !== 'POST') return send(res, 405, { error: 'METHOD_NOT_ALLOWED' });
        const input = await readJson(req, res);
        if (!input) return;
        const sessionId = input.sessionId;
        const state = input.state;
        if (typeof sessionId !== 'string' || sessionId.trim() === '' ||
            typeof state !== 'string' || !(SESSION_STATES as readonly string[]).includes(state)) {
          return send(res, 400, { error: 'FEED_INVALID_INPUT', reasons: ['sessionId: непустая строка', 'state: известное состояние'] });
        }
        try {
          const session = feed.transition(sessionId, state as SessionState);
          if (!persistOrFail(userId, res)) return;
          return send(res, 200, { ok: true, session });
        } catch (e) {
          if (e instanceof SessionNotFoundError) return send(res, 404, { error: e.code, sessionId: e.sessionId });
          if (e instanceof ReadNotUnreadError) return send(res, 409, { error: e.code, sessionId: e.sessionId, state: e.state });
          if (e instanceof FeedInputError) return send(res, 400, { error: e.code, reasons: e.reasons });
          throw e;
        }
      }
      if (path === '/sessions/router-event') {
        if (req.method !== 'POST') return send(res, 405, { error: 'METHOD_NOT_ALLOWED' });
        const input = await readJson(req, res);
        if (!input) return;
        const sessionId = input.sessionId;
        if (typeof sessionId !== 'string' || sessionId.trim() === '') {
          return send(res, 400, { error: 'FEED_INVALID_INPUT', reasons: ['sessionId: непустая строка'] });
        }
        try {
          const event = feed.applyRouterEvent(sessionId, input.event as never);
          if (!persistOrFail(userId, res)) return;
          return send(res, 200, { ok: true, event });
        } catch (e) {
          if (e instanceof SessionNotFoundError) return send(res, 404, { error: e.code, sessionId: e.sessionId });
          if (e instanceof FeedInputError) return send(res, 400, { error: e.code, reasons: e.reasons });
          throw e;
        }
      }
      return send(res, 404, { error: 'NOT_FOUND' });
    } catch {
      return send(res, 500, { error: 'INTERNAL' });
    }
  });
  await new Promise<void>((r) => server.listen(opts.port ?? 0, opts.host ?? '0.0.0.0', r));
  const actual = (server.address() as AddressInfo).port;
  return {
    port: actual,
    close: () => new Promise<void>((r) => server.close(() => r())),
  };
}
