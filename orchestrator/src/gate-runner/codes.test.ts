/**
 * codes.test.ts (W20-003): детерминизм машинных кодов gate-runner —
 * маппинг исходов, формат кода, коды вердикта; subprocess-прогоны runGate
 * на фикстурах ok/skip/fail/timeout (spawn_error — только юнитом: bash
 * присутствует в среде всегда, запуск не состоялся — событие error процесса).
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, writeFileSync, chmodSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadManifest, runGate, GateResult } from './runner.ts';
import { GATE_OUTCOMES, deriveGateOutcome, gateCode, verdictCode, VERDICT_CODES } from './codes.ts';

const here = dirname(fileURLToPath(import.meta.url));
const repo = join(here, '..', '..', '..');

const mk = (over: Partial<GateResult>): { exitCode: number | null; timedOut: boolean; stdout: string } => ({
  exitCode: 0,
  timedOut: false,
  stdout: '',
  ...over,
});

test('каталог исходов закрыт: 5 исходов, ok — отсутствие особого случая', () => {
  assert.deepEqual([...GATE_OUTCOMES], ['ok', 'fail', 'timeout', 'spawn_error', 'skip']);
});

test('маппинг исходов: timeout > spawn_error > fail > skip/ok (приоритет таймаута)', () => {
  assert.equal(deriveGateOutcome(mk({})), 'ok');
  assert.equal(deriveGateOutcome(mk({ stdout: '04_ai_review: SKIP — ревьювер не настроен' })), 'skip');
  assert.equal(deriveGateOutcome(mk({ exitCode: 1 })), 'fail');
  assert.equal(deriveGateOutcome(mk({ exitCode: 127 })), 'fail');
  assert.equal(deriveGateOutcome(mk({ exitCode: null })), 'spawn_error');
  assert.equal(deriveGateOutcome(mk({ exitCode: 0, timedOut: true })), 'timeout');
  assert.equal(deriveGateOutcome(mk({ exitCode: 1, timedOut: true })), 'timeout');
});

test('SKIP-маркер: только слово целиком, не подстрока', () => {
  assert.equal(deriveGateOutcome(mk({ stdout: 'skipped=0' })), 'ok');
  assert.equal(deriveGateOutcome(mk({ stdout: 'fixtures SKIP_NOT_A_MARKER' })), 'ok');
  assert.equal(deriveGateOutcome(mk({ stdout: 'пропуск: SKIP (явный, с причиной)' })), 'skip');
});

test('формат кода: <gate_id>_<outcome>, без пробелов; все коды манифеста детерминированы', () => {
  assert.equal(gateCode('04_ai_review', 'skip'), '04_ai_review_skip');
  for (const g of loadManifest(repo)) {
    for (const o of GATE_OUTCOMES) {
      const c = gateCode(g.id, o);
      assert.match(c, /^[0-9]{2}_[a-z0-9_]+_(ok|fail|timeout|spawn_error|skip)$/);
      assert.equal(gateCode(g.id, o), c, 'детерминизм');
    }
  }
});

test('коды вердикта: PASS/FAILED → gates_verdict_pass/failed (стабильный контракт)', () => {
  assert.equal(verdictCode('PASS'), 'gates_verdict_pass');
  assert.equal(verdictCode('FAILED'), 'gates_verdict_failed');
  assert.deepEqual(VERDICT_CODES, { PASS: 'gates_verdict_pass', FAILED: 'gates_verdict_failed' });
});

test('runGate ok-фикстура: code=<id>_ok', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'stapel-codes-ok-'));
  const ok = join(dir, 'ok.sh');
  writeFileSync(ok, '#!/bin/sh\necho done\n');
  chmodSync(ok, 0o755);
  const r = await runGate(repo, { id: 'codes_probe', script: ok, severity: 'WARNING' });
  assert.equal(r.exitCode, 0);
  assert.equal(r.code, 'codes_probe_ok');
});

test('runGate skip-фикстура: exit 0 + маркер SKIP → code=<id>_skip', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'stapel-codes-skip-'));
  const sk = join(dir, 'skip.sh');
  writeFileSync(sk, '#!/bin/sh\necho "codes_probe: SKIP — демонстрационный явный пропуск"\n');
  chmodSync(sk, 0o755);
  const r = await runGate(repo, { id: 'codes_probe', script: sk, severity: 'WARNING' });
  assert.equal(r.exitCode, 0);
  assert.equal(r.code, 'codes_probe_skip');
});

test('runGate fail-фикстура: exit ≠ 0 → code=<id>_fail', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'stapel-codes-fail-'));
  const bad = join(dir, 'bad.sh');
  writeFileSync(bad, '#!/bin/sh\necho boom >&2\nexit 3\n');
  chmodSync(bad, 0o755);
  const r = await runGate(repo, { id: 'codes_probe', script: bad, severity: 'WARNING' });
  assert.equal(r.exitCode, 3);
  assert.equal(r.code, 'codes_probe_fail');
});

test('runGate timeout-фикстура: SIGKILL по таймауту → code=<id>_timeout', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'stapel-codes-slow-'));
  const slow = join(dir, 'slow.sh');
  writeFileSync(slow, '#!/bin/sh\nsleep 5\n');
  chmodSync(slow, 0o755);
  const r = await runGate(repo, { id: 'codes_probe', script: slow, severity: 'WARNING', timeout_sec: 30 }, { timeoutSec: 1 });
  assert.equal(r.timedOut, true);
  assert.equal(r.code, 'codes_probe_timeout');
});
