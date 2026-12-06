import { test } from 'node:test';
import assert from 'node:assert/strict';
import { UserStore, hashPassword, verifyPassword, DuplicateRegistrationError } from './users.ts';
import { SessionStore, serializeSessionCookie, clearSessionCookie, parseSessionCookie } from './session.ts';

const PASSWORD = 'super-secret-123';

test('хеш scrypt: формат и верификация', () => {
  const h = hashPassword(PASSWORD);
  assert.match(h, /^scrypt\$16384\$8\$1\$[0-9a-f]{32}\$[0-9a-f]{128}$/);
  assert.equal(verifyPassword(PASSWORD, h), true);
  assert.equal(verifyPassword('wrong-password', h), false);
});

test('негатив: неверный пароль → null, без утечки plaintext', () => {
  const store = new UserStore();
  store.register('user@example.com', PASSWORD);
  assert.equal(store.verify('user@example.com', 'wrong-password'), null);
  const rec = store.byEmail('user@example.com')!;
  assert.ok(!rec.passwordHash.includes(PASSWORD));
});

test('негатив: повторная регистрация → DUPLICATE_REGISTRATION, сообщение без plaintext', () => {
  const store = new UserStore();
  store.register('user@example.com', PASSWORD);
  assert.throws(
    () => store.register('user@example.com', 'another-password'),
    (e: unknown) => e instanceof DuplicateRegistrationError && e.code === 'DUPLICATE_REGISTRATION' && !e.message.includes(PASSWORD),
  );
});

test('неизвестный email → null (без исключения)', () => {
  const store = new UserStore();
  assert.equal(store.verify('nobody@example.com', PASSWORD), null);
});

test('сессия: create/get, logout инвалидирует на сервере', () => {
  const sessions = new SessionStore();
  const s = sessions.create('user-1');
  assert.equal(sessions.get(s.id)?.userId, 'user-1');
  assert.equal(sessions.invalidate(s.id), true);
  assert.equal(sessions.get(s.id), null);
  assert.equal(sessions.invalidate(s.id), false);
});

test('просроченная сессия недействительна', () => {
  const sessions = new SessionStore();
  const s = sessions.create('user-1', -1000);
  assert.equal(sessions.get(s.id), null);
});

test('invalidateAllForUser убирает все сессии пользователя', () => {
  const sessions = new SessionStore();
  sessions.create('user-1');
  sessions.create('user-1');
  sessions.create('user-2');
  assert.equal(sessions.invalidateAllForUser('user-1'), 2);
  assert.equal(sessions.size, 1);
});

test('cookie: HttpOnly + SameSite, parse roundtrip, clear Max-Age=0', () => {
  const cookie = serializeSessionCookie('abc123', { maxAgeSec: 3600, secure: true });
  assert.ok(cookie.includes('HttpOnly'));
  assert.ok(cookie.includes('SameSite=Lax'));
  assert.ok(cookie.includes('Secure'));
  assert.equal(parseSessionCookie(`other=1; ${cookie.split(';')[0]}`), 'abc123');
  assert.equal(parseSessionCookie(undefined), null);
  assert.ok(clearSessionCookie().includes('Max-Age=0'));
});
