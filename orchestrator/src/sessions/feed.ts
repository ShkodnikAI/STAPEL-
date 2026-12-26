/**
 * Фид сессий (L2, W17-002): реестр состояний сессий для очереди внимания App
 * (контракт L1 attention.ts: running/failed/unreachable/needs-input/unread/read/done)
 * + append-only журнал событий с монотонным seq (cap 1000, старые вытесняются,
 * seq не сбрасывается). События failover ModelRouter (MX-002) записываются
 * БЕЗ изменения состояния — видимость; состояние меняют явные переходы.
 * Кольцо llm_failover_events самого mlog не читается (раскрыто в limitations).
 * Чистая логика: now() инъектируется, вход не мутируется, snapshot детерминирован.
 * W18-004 (аддитивно): restore-засев из персистентности + exportState();
 * in-memory дефолт сохранён — без opts.restore поведение W17-002 не меняется.
 */
import type { RouterEvent } from '../router/types.ts';

export type SessionState =
  | 'running'
  | 'failed'
  | 'unreachable'
  | 'needs-input'
  | 'unread'
  | 'read'
  | 'done';

/** Тот же набор и порядок, что в L1 attention.ts (ATTENTION_PRIORITY + фоновые). */
export const SESSION_STATES: readonly SessionState[] = [
  'running', 'failed', 'unreachable', 'needs-input', 'unread', 'read', 'done',
];

export interface FeedSession {
  id: string;
  title: string;
  state: SessionState;
  updatedAt: number;
  /** Проект-владелец сессии (W22-003, аддитивно): без него — прежнее поведение. */
  projectId?: string;
}

export type FeedEventKind = 'upsert' | 'transition' | 'read' | 'router' | 'failed' | 'needs-input';

/** Закрытый набор FeedEventKind — для fail-closed валидации персистентности (persist.ts). */
export const FEED_EVENT_KINDS: readonly FeedEventKind[] = [
  'upsert', 'transition', 'read', 'router', 'failed', 'needs-input',
];

export interface FeedEvent {
  seq: number;
  at: number;
  sessionId: string;
  kind: FeedEventKind;
  detail?: Record<string, unknown>;
}

export class FeedInputError extends Error {
  readonly code = 'FEED_INVALID_INPUT';
  constructor(public reasons: string[]) {
    super('FEED_INVALID_INPUT: ' + reasons.join('; '));
    this.name = 'FeedInputError';
  }
}

export class SessionNotFoundError extends Error {
  readonly code = 'FEED_SESSION_NOT_FOUND';
  constructor(public sessionId: string) {
    super(`FEED_SESSION_NOT_FOUND: ${sessionId}`);
    this.name = 'SessionNotFoundError';
  }
}

/** Прочтение снимает только unread (семантика markRead, attention.ts). */
export class ReadNotUnreadError extends Error {
  readonly code = 'FEED_READ_NOT_UNREAD';
  constructor(public sessionId: string, public state: SessionState) {
    super(`FEED_READ_NOT_UNREAD: сессия ${sessionId} в состоянии ${state}`);
    this.name = 'ReadNotUnreadError';
  }
}

/** Закрытый набор RouterEvent (router/types.ts) — неизвестный тип отклоняется. */
export const ROUTER_EVENT_TYPES: readonly RouterEvent['type'][] = [
  'fallback_used', 'provider_unavailable', 'provider_recovered', 'attempt_skipped', 'quota_deferred',
];

/**
 * Состояние для восстановления из персистентности (W18-004). Валидацию
 * выполняет caller (persist.ts: parseFeedState) — SessionFeed доверяет типам,
 * но защищается от превышения cap и немонотонного seq.
 */
export interface FeedRestoreState {
  sessions: readonly FeedSession[];
  events: readonly FeedEvent[];
  seq: number;
}

export interface SessionFeedOpts {
  now?: () => number;
  /** Вместимость журнала событий; по умолчанию 1000. */
  cap?: number;
  /** Засев состоянием из хранилища (W18-004); по умолчанию — пустой in-memory фид. */
  restore?: FeedRestoreState;
}

export class SessionFeed {
  private sessions = new Map<string, FeedSession>();
  private events: FeedEvent[] = [];
  private seq = 0;
  private now: () => number;
  private cap: number;

  constructor(opts: SessionFeedOpts = {}) {
    this.now = opts.now ?? Date.now;
    this.cap = opts.cap ?? 1000;
    if (opts.restore) {
      for (const s of opts.restore.sessions) this.sessions.set(s.id, { ...s });
      // Хвост не длиннее cap; seq — не меньше максимального seq событий (монотонность).
      const tail = opts.restore.events.slice(-this.cap);
      this.events = tail.map((e) => ({ ...e, ...(e.detail ? { detail: { ...e.detail } } : {}) }));
      const maxEventSeq = this.events.reduce((m, e) => (e.seq > m ? e.seq : m), 0);
      this.seq = Math.max(opts.restore.seq, maxEventSeq, 0);
    }
  }

  /**
   * Полное состояние для персистентности (W18-004): глубокие копии —
   * результат можно сериализовать и мутировать без влияния на фид.
   */
  exportState(): { sessions: FeedSession[]; events: FeedEvent[]; seq: number } {
    return {
      sessions: this.snapshot(),
      events: this.events.map((e) => ({ ...e, ...(e.detail ? { detail: { ...e.detail } } : {}) })),
      seq: this.seq,
    };
  }

  get currentSeq(): number {
    return this.seq;
  }

  get size(): number {
    return this.sessions.size;
  }

  /** Регистрация/обновление сессии. Fail-closed: неверные поля → FeedInputError со списком причин. */
  upsert(input: { id?: unknown; title?: unknown; state?: unknown; projectId?: unknown }): FeedSession {
    const reasons: string[] = [];
    if (typeof input.id !== 'string' || input.id.trim() === '') reasons.push('id: непустая строка');
    if (typeof input.title !== 'string' || input.title.trim() === '') reasons.push('title: непустая строка');
    const state = input.state === undefined ? 'running' : input.state;
    if (typeof state !== 'string' || !(SESSION_STATES as readonly string[]).includes(state)) {
      reasons.push(`state: неизвестное состояние «${String(state)}»`);
    }
    // projectId — опционален (W22-003, аддитивно): присутствует → непустая строка.
    if (input.projectId !== undefined && (typeof input.projectId !== 'string' || input.projectId.trim() === '')) {
      reasons.push('projectId: непустая строка или отсутствует');
    }
    if (reasons.length > 0) throw new FeedInputError(reasons);
    const at = this.now();
    const session: FeedSession = {
      id: input.id as string,
      title: input.title as string,
      state: state as SessionState,
      updatedAt: at,
      ...(input.projectId !== undefined ? { projectId: input.projectId as string } : {}),
    };
    this.sessions.set(session.id, session);
    this.push({ sessionId: session.id, kind: 'upsert', detail: { title: session.title, state: session.state }, at });
    return { ...session };
  }

  /** Явный переход состояния; 'read' допустим только из 'unread'. */
  transition(sessionId: string, state: SessionState): FeedSession {
    const s = this.mustGet(sessionId);
    if (typeof state !== 'string' || !(SESSION_STATES as readonly string[]).includes(state)) {
      throw new FeedInputError([`state: неизвестное состояние «${String(state)}»`]);
    }
    if (state === 'read' && s.state !== 'unread') throw new ReadNotUnreadError(sessionId, s.state);
    const at = this.now();
    const next: FeedSession = { ...s, state, updatedAt: at };
    this.sessions.set(sessionId, next);
    this.push({
      sessionId,
      kind: state === 'read' ? 'read' : 'transition',
      detail: { from: s.state, to: state },
      at,
    });
    return { ...next };
  }

  markFailed(sessionId: string, reason?: string): FeedSession {
    const s = this.mustGet(sessionId);
    const at = this.now();
    const next: FeedSession = { ...s, state: 'failed', updatedAt: at };
    this.sessions.set(sessionId, next);
    this.push({ sessionId, kind: 'failed', detail: { from: s.state, reason }, at });
    return { ...next };
  }

  markNeedsInput(sessionId: string, question?: string): FeedSession {
    const s = this.mustGet(sessionId);
    const at = this.now();
    const next: FeedSession = { ...s, state: 'needs-input', updatedAt: at };
    this.sessions.set(sessionId, next);
    this.push({ sessionId, kind: 'needs-input', detail: { from: s.state, question }, at });
    return { ...next };
  }

  /** Событие роутера (MX-002 failover) — видимость без изменения состояния. */
  applyRouterEvent(sessionId: string, event: RouterEvent): FeedEvent {
    this.mustGet(sessionId);
    const type = (event as { type?: unknown } | null)?.type;
    if (typeof type !== 'string' || !(ROUTER_EVENT_TYPES as readonly string[]).includes(type)) {
      throw new FeedInputError(['event: неизвестный тип RouterEvent']);
    }
    return this.push({
      sessionId,
      kind: 'router',
      detail: { ...(event as unknown as Record<string, unknown>) },
      at: this.now(),
    });
  }

  /** Детерминированный снимок: сортировка по id; копии записей (вход не мутируется). */
  snapshot(): FeedSession[] {
    return [...this.sessions.values()]
      .sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0))
      .map((s) => ({ ...s }));
  }

  /** Хвост журнала: события с seq > заданного (копии). */
  eventsSince(seq: number): FeedEvent[] {
    return this.events
      .filter((e) => e.seq > seq)
      .map((e) => ({ ...e, ...(e.detail ? { detail: { ...e.detail } } : {}) }));
  }

  private mustGet(sessionId: string): FeedSession {
    const s = this.sessions.get(sessionId);
    if (!s) throw new SessionNotFoundError(sessionId);
    return s;
  }

  private push(e: Omit<FeedEvent, 'seq'>): FeedEvent {
    const ev: FeedEvent = { ...e, seq: ++this.seq };
    this.events.push(ev);
    if (this.events.length > this.cap) this.events.splice(0, this.events.length - this.cap);
    return { ...ev };
  }
}

/**
 * Мост ModelRouter → фид: onEvent подставляется в opts.onEvent роутера,
 * onExhausted вызывается при RouterExhaustedError. FEED_SESSION_NOT_FOUND
 * проглатывается — фид не должен ронять роутер (сессия не зарегистрирована —
 * события просто не видны). Прочие ошибки пробрасываются (fail-loud).
 */
export function routerFeedBridge(feed: SessionFeed, sessionId: string): {
  onEvent: (e: RouterEvent) => void;
  onExhausted: (err: unknown) => void;
} {
  const swallowNotFound = (fn: () => void) => {
    try {
      fn();
    } catch (e) {
      if (!(e instanceof SessionNotFoundError)) throw e;
    }
  };
  return {
    onEvent: (e) => swallowNotFound(() => feed.applyRouterEvent(sessionId, e)),
    onExhausted: (err) => swallowNotFound(() => feed.markFailed(sessionId, err instanceof Error ? err.message : String(err))),
  };
}
