import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, writeFileSync, chmodSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { dirname } from 'node:path';
import { loadManifest, runGate, runGates, verdict, attemptsExhausted, GateResult } from './runner.ts';

const here = dirname(fileURLToPath(import.meta.url));
const repo = join(here, '..', '..', '..');

test('манифест загружается: 11 гейтов профиля Продакшн', () => {
  const gates = loadManifest(repo);
  assert.equal(gates.length, 11);
  assert.ok(gates.some((g) => g.id === '08_docs_no_hype'));
  assert.ok(gates.some((g) => g.id === '11_gtm_honesty'));
  assert.ok(gates.every((g) => g.severity === 'BLOCKING' || g.severity === 'WARNING'));
});

test('гейт 01 на чистом дереве: exit 0', async () => {
  const r = await runGate(repo, loadManifest(repo)[0]);
  assert.equal(r.exitCode, 0);
  assert.equal(r.timedOut, false);
});

test('сломанный JSON в аргументах (target_files): exit 1, stderr содержит путь', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'stapel-gate-'));
  const bad = join(dir, 'bad.json');
  writeFileSync(bad, '{ broken');
  const r = await runGate(repo, loadManifest(repo)[0], { args: [bad] });
  assert.equal(r.exitCode, 1);
  assert.ok(r.stderr.includes('bad.json'), `stderr must carry evidence: ${r.stderr}`);
});

test('verdict: BLOCKING-провал = FAILED, WARNING-провал = PASS', () => {
  const mk = (severity: 'BLOCKING' | 'WARNING', exitCode: number | null, timedOut = false): GateResult =>
    ({ id: 'x', severity, exitCode, timedOut, stdout: '', stderr: '' });
  assert.equal(verdict([mk('BLOCKING', 1)]), 'FAILED');
  assert.equal(verdict([mk('BLOCKING', 0), mk('WARNING', 1)]), 'PASS');
  assert.equal(verdict([mk('BLOCKING', null, true)]), 'FAILED');
  assert.equal(verdict([]), 'PASS');
});

test('таймаут гейта: timedOut=true, BLOCKING => FAILED', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'stapel-slow-'));
  const slow = join(dir, 'slow.sh');
  writeFileSync(slow, '#!/bin/sh\nsleep 5\n');
  chmodSync(slow, 0o755);
  const r = await runGate(repo, { id: 'slow', script: slow, severity: 'BLOCKING', timeout_sec: 30 }, { timeoutSec: 1 });
  assert.equal(r.timedOut, true);
  assert.equal(verdict([r]), 'FAILED');
  assert.equal(r.code, 'slow_timeout', 'машинный код исхода (W20-003)');
});

test('runGates only: гейты 02/07 — реальные проверки (W18-001), на дереве репо PASS/SKIP без заглушек', async () => {
  const results = await runGates(repo, { only: ['02_lint', '07_formatting'] });
  assert.equal(results.length, 2);
  assert.ok(results.every((r) => !/ЗАГЛУШКА|skeleton/i.test(r.stdout)), 'пометки заглушек из вывода исчезли');
  // 02 (BLOCKING): дерево репо обязано проходить типы; без зависимостей — явный SKIP, не FAILED.
  const lint = results.find((r) => r.id === '02_lint')!;
  assert.equal(lint.exitCode, 0, `02_lint: ${lint.stdout}${lint.stderr}`);
  assert.match(lint.stdout, /02_lint: (projects_checked=[1-9]|SKIP)/);
  // 07 (WARNING): гейт реально сканирует дерево; находки не блокируют вердикт (проверено в gates-real.test.ts).
  const fmt = results.find((r) => r.id === '07_formatting')!;
  assert.match(fmt.stdout, /07_formatting: files_checked=[1-9]\d* findings=\d+/);
  assert.equal(verdict(results), 'PASS');
});

test('контракт попыток: budget.max_attempts исчерпан => эскалация', () => {
  assert.equal(attemptsExhausted({ max_attempts: 3 }, 2), false);
  assert.equal(attemptsExhausted({ max_attempts: 3 }, 3), true);
});
