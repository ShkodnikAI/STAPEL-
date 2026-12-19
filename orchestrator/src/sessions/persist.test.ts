import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync, writeFileSync, readdirSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import {
  FEED_PERSIST_VERSION, FeedPersistLoadError, FeedPersistSaveError,
  feedFileName, parseFeedState, openFeedStore, type FeedPersistState,
} from './persist.ts';
import { SessionFeed } from './feed.ts';

const dirs: string[] = [];
function tmp(): string {
  const d = mkdtempSync(join(tmpdir(), 'feed-persist-'));
  dirs.push(d);
  return d;
}
process.on('exit', () => { for (const d of dirs) rmSync(d, { recursive: true, force: true }); });

const validState = (userId = 'user-1'): FeedPersistState => ({
  version: FEED_PERSIST_VERSION,
  userId,
  sessions: [{ id: 's1', title: 'Сборка', state: 'unread', updatedAt: 42 }],
  events: [{ seq: 1, at: 42, sessionId: 's1', kind: 'upsert', detail: { title: 'Сборка', state: 'unread' } }],
  seq: 1,
});

test('parseFeedState: undefined (нет файла) → пустое состояние пользователя', () => {
  assert.deepEqual(parseFeedState(undefined, 'user-1'), {
    version: FEED_PERSIST_VERSION, userId: 'user-1', sessions: [], events: [], seq: 0,
  });
});

test('parseFeedState: валидное состояние → точная копия', () => {
  const state = validState();
  assert.deepEqual(parseFeedState(JSON.parse(JSON.stringify(state)), 'user-1'), state);
});

test('parseFeedState fail-closed: версия, userId, форма записей, seq', () => {
  const base = JSON.parse(JSON.stringify(validState()));
  const cases: Array<[string, unknown, string]> = [
    ['не объект', 'мусор', 'состояние: объект'],
    ['старая версия', { ...base, version: 0 }, 'version'],
    ['чужой userId', { ...base, userId: 'user-2' }, 'userId'],
    ['sessions не массив', { ...base, sessions: {} }, 'sessions: массив'],
    ['events не массив', { ...base, events: 7 }, 'events: массив'],
    ['seq не целое', { ...base, seq: 1.5 }, 'seq: целое ≥ 0'],
    ['seq < max seq событий', { ...base, seq: 0 }, 'меньше максимального'],
    ['неизвестное state сессии', { ...base, sessions: [{ ...base.sessions[0], state: 'взломано' }] }, 'неизвестное состояние'],
    ['событие без sessionId', { ...base, events: [{ seq: 1, at: 1, kind: 'upsert' }] }, 'sessionId'],
    ['неизвестный kind', { ...base, events: [{ ...base.events[0], kind: 'hack' }] }, 'kind'],
    ['detail не объект', { ...base, events: [{ ...base.events[0], detail: 'x' }] }, 'detail'],
  ];
  for (const [name, raw, needle] of cases) {
    assert.throws(() => parseFeedState(raw, 'user-1'), (e: Error) => e.message.includes(needle), `кейс «${name}»`);
  }
});

test('feedFileName: детерминированная санитизация; пустой userId отклоняется', () => {
  assert.equal(feedFileName('user-1'), 'user-1.json');
  assert.equal(feedFileName('../../etc/passwd'), '______etc_passwd.json');
  assert.equal(feedFileName('a/b c'), 'a_b_c.json');
  assert.throws(() => feedFileName('  '), FeedPersistLoadError);
});

test('openFeedStore: round-trip save→load; атомарность (нет .tmp мусора, файл — валидный JSON)', () => {
  const dir = tmp();
  const store = openFeedStore(dir, 'user-1');
  assert.deepEqual(store.load(), { version: FEED_PERSIST_VERSION, userId: 'user-1', sessions: [], events: [], seq: 0 });
  store.save(validState());
  assert.deepEqual(store.load(), validState());
  assert.deepEqual(readdirSync(dir), ['user-1.json']);
  assert.doesNotThrow(() => JSON.parse(readFileSync(store.path, 'utf8')));
});

test('openFeedStore: повреждённый файл → FeedPersistLoadError c кодом и путём', () => {
  const dir = tmp();
  writeFileSync(join(dir, 'user-1.json'), '{ не json');
  const store = openFeedStore(dir, 'user-1');
  assert.throws(() => store.load(), (e: unknown) => {
    assert.ok(e instanceof FeedPersistLoadError);
    assert.equal(e.code, 'FEED_PERSIST_LOAD_FAILED');
    assert.ok(e.message.includes(store.path));
    return true;
  });
});

test('перезапуск: exportState → save → load → новый SessionFeed; seq монотонен и продолжается', () => {
  const dir = tmp();
  const feedA = new SessionFeed({ now: () => 42 });
  feedA.upsert({ id: 's1', title: 'Первая' });
  feedA.upsert({ id: 's2', title: 'Вторая', state: 'unread' });
  assert.equal(feedA.currentSeq, 2);
  openFeedStore(dir, 'user-1').save({ version: FEED_PERSIST_VERSION, userId: 'user-1', ...feedA.exportState() });

  // «Перезапуск процесса»: новое хранилище + новый фид из загруженного состояния.
  const state = openFeedStore(dir, 'user-1').load();
  const feedB = new SessionFeed({ now: () => 43, restore: state });
  assert.equal(feedB.currentSeq, 2);
  assert.deepEqual(feedB.snapshot(), feedA.snapshot());
  const s3 = feedB.upsert({ id: 's3', title: 'Третья' });
  assert.equal(s3.updatedAt, 43);
  assert.equal(feedB.currentSeq, 3); // seq не сбросился
  assert.deepEqual(feedB.eventsSince(2).map((e) => e.seq), [3]);
});

test('restore защищается: события сверх cap → хвост; seq ≥ max seq событий', () => {
  const events = Array.from({ length: 5 }, (_, i) => ({ seq: i + 1, at: 1, sessionId: 's', kind: 'upsert' as const }));
  const feed = new SessionFeed({ cap: 2, restore: { sessions: [], events, seq: 1 } });
  assert.equal(feed.eventsSince(0).length, 2); // хвост cap=2
  assert.equal(feed.currentSeq, 5); // max(1, 5)
});

test('exportState: глубокие копии — мутация результата не влияет на фид', () => {
  const feed = new SessionFeed({ now: () => 42 });
  feed.upsert({ id: 's1', title: 'Первая' });
  const state = feed.exportState();
  state.sessions[0].title = 'МУСОР';
  state.events[0].sessionId = 'МУСОР';
  state.seq = 999;
  assert.equal(feed.snapshot()[0].title, 'Первая');
  assert.equal(feed.eventsSince(0)[0].sessionId, 's1');
  assert.equal(feed.currentSeq, 1);
});

test('FeedPersistSaveError: код и путь (конструируется, используется сервером)', () => {
  const e = new FeedPersistSaveError('/tmp/x.json', 'диск отвалился');
  assert.equal(e.code, 'FEED_PERSIST_SAVE_FAILED');
  assert.ok(e.message.includes('/tmp/x.json'));
});
