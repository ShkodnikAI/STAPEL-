import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { proposePattern, approvePattern, cleanRoomCheck, CLEAN_ROOM_LEGAL, type PatternProposal } from './patterns.ts';

const fresh = () => mkdtempSync(join(tmpdir(), 'stapel-patterns-'));
const P = (over: Partial<PatternProposal> = {}): PatternProposal => ({
  id: 'retry-ladder',
  name: 'RetryLadder',
  origin: { repo: 'https://example.com/x', commit: 'abc123', file: 'src/llm.rs', license: 'MIT' },
  description: 'Повтор с экспоненциальной задержкой и потолком попыток',
  provides: ['pattern Retry(call, max)'],
  ...over,
});

test('карточка: provenance, clean-room legal, pending-human-approval; индекс обновлён', () => {
  const root = fresh();
  const { file, entry } = proposePattern(root, P());
  const card = readFileSync(join(root, file), 'utf-8');
  assert.ok(card.includes('origin_repo: https://example.com/x'));
  assert.ok(card.includes('origin_commit: abc123'));
  assert.ok(card.includes('origin_license: MIT'));
  assert.ok(card.includes('status: pending-human-approval'));
  assert.ok(card.includes(CLEAN_ROOM_LEGAL));
  const idx = JSON.parse(readFileSync(join(root, '_index.json'), 'utf-8'));
  assert.equal(idx.patterns.length, 1);
  assert.equal(entry.status, 'pending-human-approval');
  assert.ok(entry.origin.includes('abc123:src/llm.rs'));
});

test('clean-room: дословная чужая строка в карточке → CLEAN_ROOM_VIOLATION', () => {
  const foreign = 'fn secret_sauce_impl(x: u32) -> u32 { x * 42 + 7 }\n';
  assert.throws(() => cleanRoomCheck('description: "fn secret_sauce_impl(x: u32) -> u32 { x * 42 + 7 }"', foreign), /CLEAN_ROOM_VIOLATION/);
  const root = fresh();
  assert.throws(() => proposePattern(root, P({ description: 'fn secret_sauce_impl(x: u32) -> u32 { x * 42 + 7 }' }), foreign), /CLEAN_ROOM_VIOLATION/);
});

test('clean-room: собственное описание проходит проверку против чужого кода', () => {
  const foreign = 'fn secret_sauce_impl(x: u32) -> u32 { x * 42 + 7 }\n';
  const root = fresh();
  const { file } = proposePattern(root, P(), foreign);
  assert.ok(readFileSync(join(root, file), 'utf-8').includes('RetryLadder'));
});

test('регистрация без human approval → HUMAN_APPROVAL_REQUIRED', () => {
  const root = fresh();
  proposePattern(root, P());
  assert.throws(() => approvePattern(root, 'retry-ladder', { by: '', at: '' }), /HUMAN_APPROVAL_REQUIRED/);
});

test('регистрация с approval: индекс и карточка → approved-by-human', () => {
  const root = fresh();
  proposePattern(root, P());
  approvePattern(root, 'retry-ladder', { by: 'owner', at: '2026-12-06' });
  const idx = JSON.parse(readFileSync(join(root, '_index.json'), 'utf-8'));
  assert.equal(idx.patterns[0].status, 'approved-by-human');
  assert.ok(idx.patterns[0].legal.includes('approved by owner at 2026-12-06'));
  assert.ok(readFileSync(join(root, 'retry-ladder.yaml'), 'utf-8').includes('status: approved-by-human'));
});

test('МУСОР → антипаттерн-карточка anti-<id> с verdict МУСОР', () => {
  const root = fresh();
  const { file, entry } = proposePattern(root, P({ id: 'god-object', anti: true }));
  assert.equal(file, 'anti-god-object.yaml');
  assert.equal(entry.id, 'anti-god-object');
  const card = readFileSync(join(root, file), 'utf-8');
  assert.ok(card.includes('anti_pattern: true'));
  assert.ok(card.includes('verdict: МУСОР'));
});
