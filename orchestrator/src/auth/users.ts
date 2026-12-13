/**
 * Пользователи (L2, скелет M1). Пароли — только memory-hard хеш scrypt (node:crypto).
 * Plaintext не логируется и не попадает в сообщения ошибок.
 * Хранилище in-memory (скелет); персистентность — отдельным нарядом (limitations.md).
 */
import { scryptSync, randomBytes, timingSafeEqual } from 'node:crypto';

const N = 16384;
const R = 8;
const P = 1;
const KEYLEN = 64;

export class DuplicateRegistrationError extends Error {
  readonly code = 'DUPLICATE_REGISTRATION';
  constructor() {
    super('registration failed: email already registered');
    this.name = 'DuplicateRegistrationError';
  }
}

export interface UserRecord {
  id: string;
  email: string;
  passwordHash: string;
  createdAt: string;
}

export function hashPassword(password: string): string {
  const salt = randomBytes(16);
  const dk = scryptSync(password, salt, KEYLEN, { N, r: R, p: P });
  return `scrypt$${N}$${R}$${P}$${salt.toString('hex')}$${dk.toString('hex')}`;
}

export function verifyPassword(password: string, stored: string): boolean {
  const parts = stored.split('$');
  if (parts.length !== 6 || parts[0] !== 'scrypt') return false;
  const [, n, r, p, saltHex, hashHex] = parts;
  const salt = Buffer.from(saltHex, 'hex');
  const expected = Buffer.from(hashHex, 'hex');
  const dk = scryptSync(password, salt, expected.length, { N: Number(n), r: Number(r), p: Number(p) });
  return dk.length === expected.length && timingSafeEqual(dk, expected);
}

// Выравнивание времени ответа для несуществующих email (защита от enumeration по таймингу).
const DUMMY_HASH = hashPassword('timing-equalization-dummy');

export interface UserStoreOpts {
  /** Засев записями из персистентного хранилища (W17-001); записи валидируются хранилищем до конструирования. */
  seed?: readonly UserRecord[];
  /** Вызывается после каждой мутации — крючок персистентности (атомарная запись файла). */
  onChange?: (users: readonly UserRecord[]) => void;
}

export class UserStore {
  private users = new Map<string, UserRecord>();
  private onChange?: (users: readonly UserRecord[]) => void;

  constructor(opts: UserStoreOpts = {}) {
    this.onChange = opts.onChange;
    for (const u of opts.seed ?? []) this.users.set(u.email, u);
  }

  register(email: string, password: string): UserRecord {
    const key = email.trim().toLowerCase();
    if (this.users.has(key)) throw new DuplicateRegistrationError();
    const record: UserRecord = {
      id: randomBytes(8).toString('hex'),
      email: key,
      passwordHash: hashPassword(password),
      createdAt: new Date().toISOString(),
    };
    this.users.set(key, record);
    this.emitChange();
    return record;
  }

  verify(email: string, password: string): UserRecord | null {
    const record = this.users.get(email.trim().toLowerCase());
    if (!record) {
      verifyPassword(password, DUMMY_HASH);
      return null;
    }
    return verifyPassword(password, record.passwordHash) ? record : null;
  }

  byEmail(email: string): UserRecord | null {
    return this.users.get(email.trim().toLowerCase()) ?? null;
  }

  byId(id: string): UserRecord | null {
    for (const u of this.users.values()) if (u.id === id) return u;
    return null;
  }

  /** Текущие записи (для персистентности, W17-001); новый массив. */
  records(): UserRecord[] {
    return [...this.users.values()];
  }

  get size(): number {
    return this.users.size;
  }

  private emitChange(): void {
    this.onChange?.(this.records());
  }
}
