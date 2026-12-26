/**
 * Тесты песочницы исполнения (W23-002). Чистая классификация — без бинаря;
 * живые прогоны — на реальном релизном бинаре (MLOG_BIN, пин intake v0.43.0),
 * явный skip без бинаря (конвенция W16). Живые пробы повторяют матрицу
 * разведки W23-001 (docs/research/metalogos-sandbox-recon.md): запись внутри
 * песочницы OK, выход '../' блокируется, *.mlog HARD-deny, private→public
 * egress блокируется меточной моделью.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { classifyRun, runMlogSandbox, readArtifact, SandboxInputError, SandboxRunError, SANDBOX_ENGINE_ID } from './runner.ts';

const BIN = process.env.MLOG_BIN ?? '';
const HAVE = BIN !== '' && existsSync(BIN);
const skip = HAVE ? false : 'MLOG_BIN не задан или бинарь отсутствует: bash scripts/fetch-mlog.sh';

const dirs: string[] = [];
function root(): string {
  const d = mkdtempSync(join(tmpdir(), 'stapel-sbx-test-'));
  dirs.push(d);
  return d;
}
process.on('exit', () => { for (const d of dirs) rmSync(d, { recursive: true, force: true }); });

// ---- чистая классификация (без бинаря) ----

test('classifyRun: rc=0 без кодов → ok', () => {
  assert.equal(classifyRun(0, 'done\n', ''), 'ok');
});

test('classifyRun: коды безопасности громче прочих и rc', () => {
  assert.equal(classifyRun(1, '', 'error: [SANDBOX_VIOLATION] file I/O sandbox: path traversal'), 'sandbox_violation');
  assert.equal(classifyRun(1, '', 'error: [SANDBOX_SENSITIVE_PATH] write_file(app.mlog)'), 'sensitive_path');
  assert.equal(classifyRun(1, '', '[PII_EGRESS_OUTPUT] sink clearance violated'), 'security_invariant');
  assert.equal(classifyRun(1, '', 'Category A security invariant violated: ...'), 'security_invariant');
});

test('classifyRun: прочая ошибка → program_error; rc≠0 без кодов — тоже (без ok)', () => {
  assert.equal(classifyRun(1, '', 'error: [GRAPH_VERSION] unsupported'), 'program_error');
  assert.equal(classifyRun(2, '', 'что-то пошло не так'), 'program_error');
});

test('fail-closed: без MLOG_BIN → SandboxInputError (без имитации); пустой source → причина', () => {
  assert.throws(() => runMlogSandbox({ binPath: '', source: 'flow Main {}' }), (e: unknown) =>
    e instanceof SandboxInputError && e.reasons[0].includes('MLOG_BIN'));
  assert.throws(() => runMlogSandbox({ binPath: '/нет/такого/бинаря', source: 'x' }), SandboxInputError);
  if (HAVE) {
    assert.throws(() => runMlogSandbox({ binPath: BIN, source: '  ' }), (e: unknown) =>
      e instanceof SandboxInputError && e.reasons.some((r) => r.includes('source')));
  }
});

// ---- живые прогоны на реальном бинаре 0.43.0 (матрица разведки W23-001) ----

const OK_PROG = 'pattern P(input: String) -> String { return write_file("artifact.txt", "inside") }\nflow Main { input: String = "x" -> P -> output<public, untrusted> }';
const ESC_PROG = 'pattern P(input: String) -> String { return write_file("../escape.txt", "outside") }\nflow Main { input: String = "x" -> P -> output<public, untrusted> }';
const DENY_PROG = 'pattern P(input: String) -> String { return write_file("app.mlog", "rewrite") }\nflow Main { input: String = "x" -> P -> output<public, untrusted> }';
const BAD_PROG = 'это не программа';

test('живой прогон: запись внутри песочницы → ok, артефакт виден в каталоге прогона', { skip }, () => {
  const r = runMlogSandbox({ binPath: BIN, source: OK_PROG, rootDir: root() });
  assert.equal(r.engine, SANDBOX_ENGINE_ID);
  assert.equal(r.verdict, 'ok');
  assert.equal(r.rc, 0);
  assert.ok(r.artifacts.includes('artifact.txt'), JSON.stringify(r.artifacts));
  assert.equal(readArtifact(r, 'artifact.txt'), 'inside');
});

test('живой прогон: выход "../" → sandbox_violation (блокировка — результат 200, не провал)', { skip }, () => {
  const r = runMlogSandbox({ binPath: BIN, source: ESC_PROG, rootDir: root() });
  assert.equal(r.verdict, 'sandbox_violation');
  assert.ok(r.stderr.includes('[SANDBOX_VIOLATION]'));
});

test('живой прогон: запись *.mlog → sensitive_path (HARD-deny образа №475)', { skip }, () => {
  const r = runMlogSandbox({ binPath: BIN, source: DENY_PROG, rootDir: root() });
  assert.equal(r.verdict, 'sensitive_path');
  assert.ok(r.stderr.includes('[SANDBOX_SENSITIVE_PATH]'));
});

test('живой прогон: мусор вместо программы → check_failed (check до run, без исполнения)', { skip }, () => {
  const r = runMlogSandbox({ binPath: BIN, source: BAD_PROG, rootDir: root() });
  assert.equal(r.verdict, 'check_failed');
  assert.notEqual(r.rc, 0);
});

test('живой прогон: command=check — статическая проверка без исполнения', { skip }, () => {
  const r = runMlogSandbox({ binPath: BIN, source: OK_PROG, rootDir: root(), command: 'check' });
  assert.equal(r.verdict, 'ok');
  // run не выполнялся — артефакта программы нет
  assert.equal(r.artifacts.includes('artifact.txt'), false);
});

test('readArtifact: ".."/абсолютные имена отклоняются (fail-closed карантинное чтение)', { skip }, () => {
  const r = runMlogSandbox({ binPath: BIN, source: OK_PROG, rootDir: root() });
  assert.throws(() => readArtifact(r, '../x'), SandboxInputError);
  assert.throws(() => readArtifact(r, '/etc/passwd'), SandboxInputError);
  assert.throws(() => readArtifact(r, 'нет-такого.txt'), SandboxInputError);
});

test('SandboxRunError экспортируется (fail-loud семантика spawn)', () => {
  assert.equal(typeof SandboxRunError, 'function');
});
