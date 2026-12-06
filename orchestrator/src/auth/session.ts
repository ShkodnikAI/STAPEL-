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

export class SessionStore {
  private sessions = new Map<string, Session>();

  create(userId: string, ttlMs = 3_600_000): Session {
    const now = Date.now();
    const session: Session = {
      id: randomBytes(24).toString('hex'),
      userId,
      createdAt: now,
      expiresAt: now + ttlMs,
    };
    this.sessions.set(session.id, session);
    return session;
  }

  get(id: string): Session | null {
    const s = this.sessions.get(id);
    if (!s) return null;
    if (Date.now() > s.expiresAt) {
      this.sessions.delete(id);
      return null;
    }
    return s;
  }

  /** Logout: серверная инвалидация. */
  invalidate(id: string): boolean {
    return this.sessions.delete(id);
  }

  invalidateAllForUser(userId: string): number {
    let n = 0;
    for (const [id, s] of this.sessions) if (s.userId === userId) n += this.sessions.delete(id) ? 1 : 0;
    return n;
  }

  get size(): number {
    return this.sessions.size;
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
