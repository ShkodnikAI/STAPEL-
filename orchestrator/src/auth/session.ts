/**
 * Сессии (L2, скелет M1). Cookie: HttpOnly + SameSite=Lax (+Secure на https).
 * Logout инвалидирует сессию на сервере. Хранилище in-memory (скелет).
 */
import { randomBytes } from 'node:crypto';

export const SESSION_COOKIE = 'stapel_sid';

export interface Session {
  id: string;
  userId: string;
  createdAt: number;
  expiresAt: number;
}

export interface SessionStoreOpts {
  /** Засев сессиями из персистентного хранилища (W17-001); просроченные отбрасывает открывающий код. */
  seed?: readonly Session[];
  /** Вызывается после каждой мутации — крючок персистентности (атомарная запись файла). */
  onChange?: (sessions: readonly Session[]) => void;
}

export class SessionStore {
  private sessions = new Map<string, Session>();
  private onChange?: (sessions: readonly Session[]) => void;

  constructor(opts: SessionStoreOpts = {}) {
    this.onChange = opts.onChange;
    for (const s of opts.seed ?? []) this.sessions.set(s.id, s);
  }

  create(userId: string, ttlMs = 3_600_000): Session {
    const now = Date.now();
    const session: Session = {
      id: randomBytes(24).toString('hex'),
      userId,
      createdAt: now,
      expiresAt: now + ttlMs,
    };
    this.sessions.set(session.id, session);
    this.emitChange();
    return session;
  }

  get(id: string): Session | null {
    const s = this.sessions.get(id);
    if (!s) return null;
    if (Date.now() > s.expiresAt) {
      this.sessions.delete(id);
      this.emitChange();
      return null;
    }
    return s;
  }

  /** Logout: серверная инвалидация. */
  invalidate(id: string): boolean {
    const ok = this.sessions.delete(id);
    if (ok) this.emitChange();
    return ok;
  }

  invalidateAllForUser(userId: string): number {
    let n = 0;
    for (const [id, s] of this.sessions) if (s.userId === userId) n += this.sessions.delete(id) ? 1 : 0;
    if (n > 0) this.emitChange();
    return n;
  }

  /** Текущие записи (для персистентности, W17-001); новый массив. */
  records(): Session[] {
    return [...this.sessions.values()];
  }

  get size(): number {
    return this.sessions.size;
  }

  private emitChange(): void {
    this.onChange?.(this.records());
  }
}

export function serializeSessionCookie(id: string, opts: { maxAgeSec: number; secure?: boolean }): string {
  const base = `${SESSION_COOKIE}=${id}; HttpOnly; SameSite=Lax; Path=/; Max-Age=${opts.maxAgeSec}`;
  return opts.secure ? `${base}; Secure` : base;
}

export function clearSessionCookie(): string {
  return `${SESSION_COOKIE}=; HttpOnly; SameSite=Lax; Path=/; Max-Age=0`;
}

export function parseSessionCookie(header: string | undefined): string | null {
  if (!header) return null;
  const m = header.match(new RegExp(`(?:^|;\\s*)${SESSION_COOKIE}=([^;]+)`));
  return m ? m[1] : null;
}
