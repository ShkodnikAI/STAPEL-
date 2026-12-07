import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ATTENTION_PRIORITY, attentionQueue, markRead, needsAttention, nextAttention, type SessionInfo } from './attention.ts';

const sessions: SessionInfo[] = [
  { id: 's-unread', title: 'Результат готов', state: 'unread' },
  { id: 's-run', title: 'Работает', state: 'running' },
  { id: 's-fail', title: 'Упала', state: 'failed' },
  { id: 's-input', title: 'Вопрос агента', state: 'needs-input' },
  { id: 's-unreach', title: 'Нет связи', state: 'unreachable' },
  { id: 's-read', title: 'Прочитано', state: 'read' },
  { id: 's-done', title: 'Завершена', state: 'done' },
  { id: 's-fail-2', title: 'Тоже упала', state: 'failed' },
];

test('приоритет: failed > unreachable > needs-input > unread', () => {
  assert.deepEqual([...ATTENTION_PRIORITY], ['failed', 'unreachable', 'needs-input', 'unread']);
  const q = attentionQueue(sessions);
  assert.deepEqual(q.map((s) => s.id), ['s-fail', 's-fail-2', 's-unreach', 's-input', 's-unread']);
});

test('работающая/прочитанная/завершённая сессия внимания не требует', () => {
  assert.equal(needsAttention('running'), false);
  assert.equal(needsAttention('read'), false);
  assert.equal(needsAttention('done'), false);
  assert.equal(needsAttention('failed'), true);
  const q = attentionQueue(sessions);
  assert.ok(!q.some((s) => ['s-run', 's-read', 's-done'].includes(s.id)));
});

test('очередь детерминирована: равенство ранга → id по возрастанию; вход не мутируется', () => {
  const before = sessions.map((s) => s.id);
  const q1 = attentionQueue(sessions);
  const q2 = attentionQueue([...sessions].reverse());
  assert.deepEqual(q1.map((s) => s.id), q2.map((s) => s.id));
  assert.deepEqual(sessions.map((s) => s.id), before);
  assert.deepEqual(attentionQueue([]), []);
});

test('nextAttention: одна команда к следующему, исключая текущую', () => {
  const first = nextAttention(sessions);
  assert.equal(first?.id, 's-fail');
  const second = nextAttention(sessions, 's-fail');
  assert.equal(second?.id, 's-fail-2');
  const last = nextAttention(sessions, 's-unread');
  assert.equal(last?.id, 's-fail'); // текущей нет в очереди выше — берём голову
});

test('nextAttention: пустая очередь или только текущая → null', () => {
  assert.equal(nextAttention([]), null);
  assert.equal(nextAttention([{ id: 'only', title: 'x', state: 'failed' }], 'only'), null);
  assert.equal(nextAttention([{ id: 'r', title: 'x', state: 'running' }]), null);
});

test('markRead снимает только unread', () => {
  assert.equal(markRead({ id: 'u', title: 'x', state: 'unread' }).state, 'read');
  assert.equal(markRead({ id: 'f', title: 'x', state: 'failed' }).state, 'failed');
  assert.equal(markRead({ id: 'n', title: 'x', state: 'unreachable' }).state, 'unreachable');
  assert.equal(markRead({ id: 'i', title: 'x', state: 'needs-input' }).state, 'needs-input');
});

test('markRead: прочтение failed-сессии не убирает её из очереди; вход не мутируется', () => {
  const s: SessionInfo = { id: 'f', title: 'x', state: 'failed' };
  const after = markRead(s);
  assert.equal(s.state, 'failed');
  assert.notEqual(after, s);
  assert.equal(attentionQueue([after]).length, 1);
  const u: SessionInfo = { id: 'u', title: 'x', state: 'unread' };
  assert.equal(attentionQueue([markRead(u)]).length, 0);
  assert.equal(u.state, 'unread');
});
