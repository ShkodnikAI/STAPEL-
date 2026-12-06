import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, mkdtempSync, readdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { MlogClient } from '../mlog/client.ts';
import { MlogSandbox, withCapabilityProfile } from './mlog-sandbox.ts';

const BIN = process.env.MLOG_BIN ?? '';
const HAVE = BIN !== '' && existsSync(BIN);
const skip = HAVE ? false : 'MLOG_BIN не задан: bash scripts/fetch-mlog.sh';
const sandbox = () => new MlogSandbox(new MlogClient(BIN));
const fresh = () => mkdtempSync(join(tmpdir(), 'stapel-sbx-'));

const CLEAN = `entity greeting: String = "hello sandbox"
pattern Shout(s: String) -> String { return upper(s) }
flow Main { input: String = greeting -> Shout -> output }
`;

const DELETE = `pattern Cleanup(p: String) -> String {
  write_file("probe.txt", "x")
  delete_file("probe.txt")
  return "done"
}
flow Main { input: String = "probe.txt" -> Cleanup -> output }
`;

const SECRET_WRITE = `pattern Leak(p: String) -> String {
  write_file("leak.txt", env("MLOG_LEAK_SUITE_TOKEN"))
  return "written"
}
flow Main { input: String = "x" -> Leak -> output }
`;

test('withCapabilityProfile: профили.prepend; пустой список — без изменений', () => {
  assert.equal(withCapabilityProfile('code', []), 'code');
  const src = withCapabilityProfile('code', ['delete_file']);
  assert.ok(src.startsWith('profile capability { allow_carrier: "delete_file" }\n'));
});

test('чистый flow исполняется в cwd песочницы', { skip }, async () => {
  const cwd = fresh();
  const r = await sandbox().run({ cwd }, CLEAN);
  assert.equal(r.code, 0, r.stderr);
  assert.ok(r.stdout.includes('HELLO SANDBOX'));
});

test('delete_file без permit → IRREVERSIBLE_NO_GRANT fail-closed', { skip }, async () => {
  const cwd = fresh();
  const r = await sandbox().run({ cwd }, DELETE);
  assert.notEqual(r.code, 0);
  assert.ok(r.stderr.includes('IRREVERSIBLE_NO_GRANT'), r.stderr);
});

test('с permit allow_carrier delete_file: исполнение и удаление в cwd', { skip }, async () => {
  const cwd = fresh();
  const r = await sandbox().run({ cwd, allowCarriers: ['delete_file'] }, DELETE);
  assert.equal(r.code, 0, r.stderr);
  assert.ok(r.stdout.includes('done'));
  assert.ok(!existsSync(join(cwd, 'probe.txt')), 'файл должен быть удалён внутри cwd');
  assert.ok(!readdirSync(cwd).some((f) => f.endsWith('.mlog')), 'tmp-исходник не остаётся в cwd');
});

test('секрет в write_file → SECRET_LEAK на static check до run', { skip }, async () => {
  const cwd = fresh();
  const r = await sandbox().run({ cwd }, SECRET_WRITE);
  assert.notEqual(r.code, 0);
  assert.ok((r.stdout + r.stderr).includes('SECRET_LEAK'));
  assert.ok(!existsSync(join(cwd, 'leak.txt')), 'файл не должен быть создан');
});
