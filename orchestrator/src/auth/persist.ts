/**
 * Персистентность auth (L2, W17-001): JSON-файлы, атомарная запись
 * (tmp + fsync + rename — конвенция markdown.ts/journal.ts). Fail-closed на
 * загрузке: повреждённый файл или запись неверной формы → PERSIST_LOAD_FAILED
 * с путём, частичного состояния нет; отсутствующий файл → пустое хранилище.
 * Пароли на диск не попадают: в файле только scrypt-хеш (users.ts).
 * Runtime-зависимостей нет (node:fs/node:path).
 */
import { readFileSync, writeFileSync, renameSync, openSync, fsyncSync, closeSync, mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { UserStore, type UserRecord } from './users.ts';
import { SessionStore, type Session } from './session.ts';

export class PersistLoadError extends Error {
  readonly code = 'PERSIST_LOAD_FAILED';
  constructor(public path: string, reason: string) {
    super(`PERSIST_LOAD_FAILED: ${path}: ${reason}`);
    this.name = 'PersistLoadError';
  }
}

export interface JsonFileStore<T> {
  /** Загрузка: нет файла → parse(undefined); повреждённый файл/записи → PersistLoadError. */
  load(): T;
  /** Атомарная запись: tmp + fsync + rename. */
  save(value: T): void;
  readonly path: string;
}

export function jsonFileStore<T>(path: string, parse: (raw: unknown) => T): JsonFileStore<T> {
  const full = resolve(path);
  return {
    path: full,
    load() {
      let text: string;
      try {
        text = readFileSync(full, 'utf8');
      } catch (e) {
        if ((e as NodeJS.ErrnoException).code === 'ENOENT') return parse(undefined);
        throw new PersistLoadError(full, (e as Error).message);
      }
      let raw: unknown;
      try {
        raw = JSON.parse(text);
      } catch (e) {
        throw new PersistLoadError(full, 'файл не JSON: ' + (e as Error).message);
      }
      try {
        return parse(raw);
      } catch (e) {
        if (e instanceof PersistLoadError) throw e;
        throw new PersistLoadError(full, (e as Error).message);
      }
    },
    save(value: T) {
      mkdirSync(dirname(full), { recursive: true });
      const tmp = `${full}.tmp`;
      const fd = openSync(tmp, 'w');
      try {
        writeFileSync(fd, JSON.stringify(value, null, 2) + '\n');
        fsyncSync(fd);
      } finally {
        closeSync(fd);
      }
      renameSync(tmp, full);
    },
  };
}

const SCRYPT_RE = /^scrypt\$\d+\$\d+\$\d+\$[0-9a-f]+\$[0-9a-f]+$/;

/** Fail-closed валидация записей пользователей; undefined → пустой список. */
export function parseUserRecords(raw: unknown): UserRecord[] {
  if (raw === undefined) return [];
  if (!Array.isArray(raw)) throw new Error('ожидается массив записей пользователей');
  const seenEmail = new Set<string>();
  const seenId = new Set<string>();
  return raw.map((item, i) => {
    if (typeof item !== 'object' || item === null || Array.isArray(item)) {
      throw new Error(`пользователь ${i}: запись не объект`);
    }
    const r = item as Record<string, unknown>;
    if (typeof r.id !== 'string' || r.id.trim() === '') throw new Error(`пользователь ${i}: пустой id`);
    if (typeof r.email !== 'string' || r.email !== r.email.trim().toLowerCase() || !r.email.includes('@')) {
      throw new Error(`пользователь ${i}: email не нормализован или неверен`);
    }
    if (typeof r.passwordHash !== 'string' || !SCRYPT_RE.test(r.passwordHash)) {
      throw new Error(`пользователь ${i}: passwordHash не scrypt-хеш`);
    }
    if (typeof r.createdAt !== 'string' || Number.isNaN(Date.parse(r.createdAt))) {
      throw new Error(`пользователь ${i}: createdAt не ISO-дата`);
    }
    if (seenEmail.has(r.email)) throw new Error(`пользователь ${i}: дубликат email «${r.email}»`);
    if (seenId.has(r.id)) throw new Error(`пользователь ${i}: дубликат id «${r.id}»`);
    seenEmail.add(r.email);
    seenId.add(r.id);
    return { id: r.id, email: r.email, passwordHash: r.passwordHash, createdAt: r.createdAt };
  });
}

/** Fail-closed валидация записей сессий; undefined → пустой список. Просроченные НЕ отбрасывает — это делает открывающий код (с записью файла). */
export function parseSessionRecords(raw: unknown): Session[] {
  if (raw === undefined) return [];
  if (!Array.isArray(raw)) throw new Error('ожидается массив записей сессий');
  const seen = new Set<string>();
  return raw.map((item, i) => {
    if (typeof item !== 'object' || item === null || Array.isArray(item)) {
      throw new Error(`сессия ${i}: запись не объект`);
    }
    const s = item as Record<string, unknown>;
    if (typeof s.id !== 'string' || s.id.trim() === '') throw new Error(`сессия ${i}: пустой id`);
    if (typeof s.userId !== 'string' || s.userId.trim() === '') throw new Error(`сессия ${i}: пустой userId`);
    if (typeof s.createdAt !== 'number' || !Number.isFinite(s.createdAt)) throw new Error(`сессия ${i}: createdAt не число`);
    if (typeof s.expiresAt !== 'number' || !Number.isFinite(s.expiresAt)) throw new Error(`сессия ${i}: expiresAt не число`);
    if (seen.has(s.id)) throw new Error(`сессия ${i}: дубликат id «${s.id}»`);
    seen.add(s.id);
    return { id: s.id, userId: s.userId, createdAt: s.createdAt, expiresAt: s.expiresAt };
  });
}

/**
 * Пользователи с персистентностью: seed из файла + onChange → атомарная запись.
 * Повреждённый файл → PersistLoadError (fail-closed: процесс не стартует с пустой базой).
 */
export function openPersistentUserStore(path: string): UserStore {
  const store = jsonFileStore<UserRecord[]>(path, parseUserRecords);
  return new UserStore({ seed: store.load(), onChange: (records) => store.save([...records]) });
}

/**
 * Сессии с персистентностью. Просроченные отбрасываются детерминированно при
 * загрузке, файл сразу перезаписывается без них (now инъектируется для тестов).
 * W19-008: файл — источник истины МЕЖДУ процессами (auth-сервис и сервис фида
 * держат отдельные SessionStore): get() сверяет mtime файла и перечитывает
 * записи при изменении (cross-process свежесть; отключается crossProcess:false).
 * Ошибка чтения/stat пробрасывается (fail-closed).
 */
export function openPersistentSessionStore(
  path: string,
  opts: { now?: () => number; crossProcess?: boolean } = {},
): SessionStore {
  const now = opts.now ?? Date.now;
  const store = jsonFileStore<Session[]>(path, parseSessionRecords);
  const loaded = store.load();
  const alive = loaded.filter((s) => s.expiresAt > now());
  if (alive.length !== loaded.length) store.save(alive);
  // mtime в песочнице/некоторых ФС квантован (две записи подряд дают одинаковые
  // наносекунды — проверено прогоном), поэтому свежесть = перечитывание файла
  // на каждый get(): корректность межпроцессного состояния важнее скорости
  // (файл сессий мал; отказ чтения пробрасывается fail-closed).
  const refresh = opts.crossProcess === false
    ? undefined
    : (): readonly Session[] => store.load();
  return new SessionStore({
    seed: alive,
    onChange: (records) => store.save([...records]),
    refresh,
  });
}
