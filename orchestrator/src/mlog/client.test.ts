import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { MlogClient } from './client.ts';

const BIN = process.env.MLOG_BIN ?? '';
const HAVE = BIN !== '' && existsSync(BIN);
const skip = HAVE ? false : 'MLOG_BIN не задан или бинарь отсутствует: bash scripts/fetch-mlog.sh';
const client = () => new MlogClient(BIN);

const HELLO = `entity greeting: String = "Hello, Stapel!"

pattern Shout(s: String) -> String { return upper(s) + "!" }

flow Main { input: String = greeting -> Shout -> output }
`;

const LEAK = `pattern Send(data: String) -> String {
  let _ = respond("200 OK", env("MLOG_LEAK_SUITE_TOKEN"))
  return "sent"
}
`;

test('version: релизный pin 0.42.0 (W16-001: все строки MX-001…006 в пине)', { skip }, async () => {
  const r = await client().version();
  assert.equal(r.code, 0);
  assert.ok(r.stdout.includes('0.42.0'), r.stdout);
});

test('run: flow исполняется в mlog', { skip }, async () => {
  const r = await client().runSource(HELLO);
  assert.equal(r.code, 0, r.stderr);
  assert.ok(r.stdout.includes('HELLO, STAPEL!'), r.stdout);
});

test('check: секрет в ответе отклоняется STATIC-гейтом mlog', { skip }, async () => {
  const r = await client().checkSource(LEAK);
  assert.notEqual(r.code, 0);
  assert.ok((r.stdout + r.stderr).includes('SECRET_LEAK'), r.stdout + r.stderr);
});

test('check: чистый flow проходит', { skip }, async () => {
  const r = await client().checkSource(HELLO);
  assert.equal(r.code, 0, r.stdout + r.stderr);
});
