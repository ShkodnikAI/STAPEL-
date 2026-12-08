import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  SESSIONS_STORAGE_KEY,
  parseSessions,
  serializeSessions,
  openSession,
  loadSessions,
  saveSessions,
  type SessionStorage,
} from './session-store.ts';
import type { SessionInfo } from './attention.ts';

const valid: SessionInfo[] = [
  { id: 's-1', title: 'Упала', state: 'failed' },
  { id: 's-2', title: 'Результат готов', state: 'unread' },
];

function fakeStorage(initial?: string): SessionStorage & { dump(): string | null } {
  let value: string | null = initial ?? null;
  return {
    getItem: (key) => (key === SESSIONS_STORAGE_KEY ? value : null),
    setItem: (key, v) => {
      if (key === SESSIONS_STORAGE_KEY) value = v;
    },
    dump: () => value,
  };
}

test('parseSessions: валидный массив → сессии без ошибок', () => {
  const res = parseSessions(valid);
  assert.deepEqual(res.errors, []);
  assert.deepEqual(res.sessions, valid);
});

test('parseSessions: не массив → fail-closed (пусто + причина)', () => {
  for (const raw of [null, undefined, {}, '[]', 42]) {
    const res = parseSessions(raw);
    assert.deepEqual(res.sessions, []);
    assert.equal(res.errors.length, 1);
  }
});

test('parseSessions: неизвестное состояние → весь импорт отклонён', () => {
  const res = parseSessions([...valid, { id: 's-3', title: 'X', state: 'sleeping' }]);
  assert.deepEqual(res.sessions, []);
  assert.ok(res.errors.some((e) => e.includes('неизвестное состояние')));
});

test('parseSessions: дубликат id отклоняется', () => {
  const res = parseSessions([...valid, { id: 's-1', title: 'Дубль', state: 'read' }]);
  assert.deepEqual(res.sessions, []);
  assert.ok(res.errors.some((e) => e.includes('дубликат id')));
});

test('parseSessions: пустые id/title и не-объект → причины по каждой записи', () => {
  const res = parseSessions([{ id: '', title: 'X', state: 'read' }, { id: 'a', title: ' ', state: 'read' }, 7]);
  assert.deepEqual(res.sessions, []);
  assert.equal(res.errors.length, 3);
});

test('serializeSessions: детерминирован (сортировка по id), вход не мутируется', () => {
  const input = [valid[1], valid[0]];
  const a = serializeSessions(input);
  const b = serializeSessions([...input].reverse());
  assert.equal(a, b);
  assert.deepEqual(JSON.parse(a), valid);
  assert.equal(input[0].id, 's-2');
});

test('openSession: снимает только unread; failed не сбрасывается; вход не мутируется', () => {
  const before = JSON.stringify(valid);
  const openedUnread = openSession(valid, 's-2');
  assert.equal(openedUnread.find((s) => s.id === 's-2')!.state, 'read');
  const openedFailed = openSession(valid, 's-1');
  assert.equal(openedFailed.find((s) => s.id === 's-1')!.state, 'failed');
  assert.equal(JSON.stringify(valid), before);
});

test('load/save: roundtrip через инъектируемое хранилище', () => {
  const storage = fakeStorage();
  saveSessions(storage, valid);
  assert.deepEqual(loadSessions(storage), valid);
  assert.ok(storage.dump()!.startsWith('['));
});

test('loadSessions: повреждённый JSON / невалидная форма / пустое хранилище → []', () => {
  assert.deepEqual(loadSessions(fakeStorage('{не json')), []);
  assert.deepEqual(loadSessions(fakeStorage('{"a":1}')), []);
  assert.deepEqual(loadSessions(fakeStorage()), []);
});

test('load/save: бросающее хранилище не роняет вызов', () => {
  const throwing: SessionStorage = {
    getItem: () => {
      throw new Error('denied');
    },
    setItem: () => {
      throw new Error('quota');
    },
  };
  assert.deepEqual(loadSessions(throwing), []);
  assert.doesNotThrow(() => saveSessions(throwing, valid));
});
