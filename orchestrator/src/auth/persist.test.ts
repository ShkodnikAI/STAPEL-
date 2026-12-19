import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, writeFileSync, readdirSync, mkdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import {
  jsonFileStore, parseUserRecords, parseSessionRecords,
  openPersistentUserStore, openPersistentSessionStore, PersistLoadError,
} from './persist.ts';

const PASSWORD = 'super-secret-123';

function tmpFile(name: string): string {
  return join(mkdtempSync(join(tmpdir(), 'stapel-persist-')), name);
}

test('нет файла → пустое хранилище, регистрация создаёт файл', () => {
  const path = tmpFile('users.json');
  const store = openPersistentUserStore(path);
  assert.equal(store.size, 0);
  store.register('user@example.com', PASSWORD);
  const text = readFileSync(path, 'utf8');
  assert.ok(text.includes('user@example.com'));
});

test('round-trip: пользователи переживают перезапуск хранилища', () => {
  const path = tmpFile('users.json');
  const first = openPersistentUserStore(path);
  first.register('a@example.com', PASSWORD);
  first.register('b@example.com', 'another-secret-9');
  const second = openPersistentUserStore(path);
  assert.equal(second.size, 2);
  assert.equal(second.verify('a@example.com', PASSWORD)?.email, 'a@example.com');
  assert.equal(second.verify('b@example.com', PASSWORD), null);
});

test('пароли на диск не попадают: в файле только scrypt-хеш', () => {
  const path = tmpFile('users.json');
  const store = openPersistentUserStore(path);
  store.register('user@example.com', PASSWORD);
  const text = readFileSync(path, 'utf8');
  assert.ok(!text.includes(PASSWORD));
  assert.match(text, /scrypt\$16384\$8\$1\$[0-9a-f]{32}\$[0-9a-f]{128}/);
});

test('fail-closed: повреждённый JSON → PERSIST_LOAD_FAILED с путём', () => {
  const path = tmpFile('users.json');
  writeFileSync(path, '{ не json');
  assert.throws(
    () => openPersistentUserStore(path),
    (e: unknown) => e instanceof PersistLoadError && e.code === 'PERSIST_LOAD_FAILED' && e.path.includes('users.json'),
  );
});

test('fail-closed: запись неверной формы (hash не scrypt) → PERSIST_LOAD_FAILED', () => {
  const path = tmpFile('users.json');
  writeFileSync(path, JSON.stringify([{ id: 'x', email: 'a@b.co', passwordHash: 'plaintext-pass', createdAt: '2026-12-13T00:00:00.000Z' }]));
  assert.throws(() => openPersistentUserStore(path), (e: unknown) => e instanceof PersistLoadError);
});

test('parseUserRecords: дубликат email и ненормализованный email отклоняются', () => {
  const rec = { id: 'x1', email: 'a@b.co', passwordHash: 'scrypt$16384$8$1$aa$bb', createdAt: '2026-12-13T00:00:00.000Z' };
  assert.throws(() => parseUserRecords([{ ...rec }, { ...rec, id: 'x2' }]), /дубликат email/);
  assert.throws(() => parseUserRecords([{ ...rec, email: 'A@B.CO' }]), /не нормализован/);
  assert.deepEqual(parseUserRecords(undefined), []);
});

test('сессии: round-trip, invalidate персистентен', () => {
  const path = tmpFile('sessions.json');
  const first = openPersistentSessionStore(path);
  const s = first.create('user-1');
  const second = openPersistentSessionStore(path);
  assert.equal(second.get(s.id)?.userId, 'user-1');
  second.invalidate(s.id);
  const third = openPersistentSessionStore(path);
  assert.equal(third.get(s.id), null);
  assert.equal(third.size, 0);
});

test('просроченные сессии отбрасываются при загрузке, файл перезаписывается', () => {
  const path = tmpFile('sessions.json');
  mkdirSync(join(path, '..'), { recursive: true });
  writeFileSync(path, JSON.stringify([
    { id: 's-expired', userId: 'u1', createdAt: 0, expiresAt: 100 },
    { id: 's-alive', userId: 'u1', createdAt: 0, expiresAt: 10_000 },
  ]));
  const reopened = openPersistentSessionStore(path, { now: () => 1_000 });
  assert.equal(reopened.size, 1);
  assert.deepEqual(JSON.parse(readFileSync(path, 'utf8')).map((s: { id: string }) => s.id), ['s-alive']);
});

test('атомарность: после save не остаётся .tmp, вложенный каталог создаётся', () => {
  const path = join(mkdtempSync(join(tmpdir(), 'stapel-persist-')), 'deep', 'nested', 'users.json');
  const store = jsonFileStore<unknown[]>(path, (raw) => (raw === undefined ? [] : (raw as unknown[])));
  store.save([{ a: 1 }]);
  assert.deepEqual(JSON.parse(readFileSync(path, 'utf8')), [{ a: 1 }]);
  const files = readdirSync(join(path, '..'));
  assert.ok(!files.some((f) => f.endsWith('.tmp')), 'временный файл остался: ' + files.join(','));
});

test('parseSessionRecords: неверные поля и дубликат id отклоняются', () => {
  const ok = { id: 's1', userId: 'u1', createdAt: 1, expiresAt: 2 };
  assert.deepEqual(parseSessionRecords(undefined), []);
  assert.deepEqual(parseSessionRecords([ok]), [ok]);
  assert.throws(() => parseSessionRecords([ok, ok]), /дубликат id/);
  assert.throws(() => parseSessionRecords([{ ...ok, expiresAt: 'soon' }]), /expiresAt не число/);
  assert.throws(() => parseSessionRecords('не массив'), /массив записей сессий/);
});

test('get() просроченной сессии синхронизирует файл (onChange)', () => {
  const path = tmpFile('sessions.json');
  const store = openPersistentSessionStore(path);
  const s = store.create('user-1', -1000); // уже просрочена (приём auth.test.ts)
  assert.equal(JSON.parse(readFileSync(path, 'utf8')).length, 1); // create записал её
  assert.equal(store.get(s.id), null);
  assert.deepEqual(JSON.parse(readFileSync(path, 'utf8')), []); // get удалил и синхронизировал файл
});

test('W19-008: cross-process свежесть сессий — второй store видит create и invalidate первого', () => {
  const dir = mkdtempSync(join(tmpdir(), 'stapel-sess-xproc-'));
  const path = join(dir, 'sessions.json');
  const a = openPersistentSessionStore(path);
  const b = openPersistentSessionStore(path);
  const s = a.create('user-x');
  assert.ok(b.get(s.id), 'store B видит сессию, созданную store A (файл-источник истины)');
  assert.equal(a.invalidate(s.id), true);
  assert.equal(b.get(s.id), null, 'invalidate в A видно в B (logout через auth-процесс)');
});

test('W19-008: crossProcess:false — прежнее поведение без перечитывания', () => {
  const dir = mkdtempSync(join(tmpdir(), 'stapel-sess-xproc-'));
  const path = join(dir, 'sessions.json');
  const a = openPersistentSessionStore(path, { crossProcess: false });
  const b = openPersistentSessionStore(path, { crossProcess: false });
  const s = a.create('user-y');
  assert.equal(b.get(s.id), null, 'без cross-process карта локальна (семантика W17-001)');
});
