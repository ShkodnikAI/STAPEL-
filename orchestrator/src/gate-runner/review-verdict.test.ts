import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
import {
  classifyReviewOutput, ReviewBase, CLEAN_SENTINEL, SYNTHESIS_LIMIT_BYTES,
  type Finding,
} from './review-verdict.ts';

test('classify: явный сентинел → CLEAN (trim, case-insensitive)', () => {
  assert.deepEqual(classifyReviewOutput('No findings.'), { kind: 'CLEAN' });
  assert.deepEqual(classifyReviewOutput('  no FINDINGS. \n'), { kind: 'CLEAN' });
});

test('classify: пустой/пробельный ответ → FAILED (молчание ≠ CLEAN)', () => {
  for (const raw of ['', '   ', '\n\t\n']) {
    const v = classifyReviewOutput(raw);
    assert.equal(v.kind, 'FAILED');
    assert.equal(v.reason, 'EMPTY_REVIEW_OUTPUT');
  }
});

test('classify: иной текст → FINDINGS, включая "{}" и похожие на сентинел строки', () => {
  for (const raw of ['{}', 'No findings', 'No findings. Except one.', 'LGTM', 'замечаний нет']) {
    const v = classifyReviewOutput(raw);
    assert.equal(v.kind, 'FINDINGS', raw);
    assert.ok(v.synthesis);
  }
});

test('classify: хвост ограничен 64 KiB', () => {
  const big = 'x'.repeat(SYNTHESIS_LIMIT_BYTES + 1000) + 'TAIL';
  const v = classifyReviewOutput(big);
  assert.equal(v.kind, 'FINDINGS');
  assert.ok(Buffer.byteLength(v.synthesis!, 'utf8') <= SYNTHESIS_LIMIT_BYTES);
  assert.ok(v.synthesis!.endsWith('TAIL'));
});

test('ReviewBase: advance только на CLEAN; FINDINGS/FAILED базу не двигают', () => {
  const rb = new ReviewBase('base0');
  assert.equal(rb.advance('c1', { kind: 'FINDINGS', synthesis: 'bug' }), false);
  assert.equal(rb.getBase(), 'base0');
  assert.equal(rb.advance('c1', { kind: 'FAILED', reason: 'EMPTY_REVIEW_OUTPUT' }), false);
  assert.equal(rb.getBase(), 'base0');
  assert.equal(rb.advance('c1', { kind: 'CLEAN' }), true);
  assert.equal(rb.getBase(), 'c1');
});

test('ReviewBase: override требует причину, базу не двигает, скрывает отклонённые', () => {
  const rb = new ReviewBase('base0');
  assert.throws(() => rb.override([{ findingId: 'f1', reason: '  ' }]), /OVERRIDE_REASON_REQUIRED/);
  rb.override([{ findingId: 'f1', reason: 'ложное срабатывание: тест покрывает' }]);
  assert.equal(rb.getBase(), 'base0');
  const findings: Finding[] = [{ id: 'f1', text: 'old' }, { id: 'f2', text: 'new' }];
  assert.deepEqual(rb.filterFindings(findings), [{ id: 'f2', text: 'new' }]);
  assert.equal(rb.declinedReasons().get('f1'), 'ложное срабатывание: тест покрывает');
});

test('ReviewBase: advance очищает отклонённые findings', () => {
  const rb = new ReviewBase();
  rb.override([{ findingId: 'f1', reason: 'принято владельцем' }]);
  rb.advance('c2', { kind: 'CLEAN' });
  assert.equal(rb.declinedReasons().size, 0);
  assert.deepEqual(rb.filterFindings([{ id: 'f1', text: 'old' }]), [{ id: 'f1', text: 'old' }]);
});

// --- Гейт 04 как subprocess: реальные файлы, реальные exit codes ---

const gate = join(process.cwd(), '..', '.gates', '04_ai_review.py');
const repoRoot = join(process.cwd(), '..');

function runGate(args: string[], env: Record<string, string> = {}) {
  return spawnSync('python3', [gate, ...args], {
    cwd: repoRoot,
    encoding: 'utf-8',
    env: { ...process.env, STAPEL_AI_REVIEW_OUTPUT: '', ...env },
  });
}

test('гейт 04: без ревьювера → явный SKIP exit 0; аргументы манифеста терпятся', () => {
  const r = runGate(['--role=reviewer', '--check=charters']);
  assert.equal(r.status, 0);
  assert.match(r.stdout, /SKIP/);
});

test('гейт 04: CLEAN/FAILED/FINDINGS/нет файла → 0/1/1/1', () => {
  const dir = mkdtempSync(join(tmpdir(), 'stapel-review-'));
  try {
    const clean = join(dir, 'clean.txt');
    writeFileSync(clean, '  No findings.\n');
    assert.equal(runGate([], { STAPEL_AI_REVIEW_OUTPUT: clean }).status, 0);

    const empty = join(dir, 'empty.txt');
    writeFileSync(empty, '   \n');
    const rEmpty = runGate([], { STAPEL_AI_REVIEW_OUTPUT: empty });
    assert.equal(rEmpty.status, 1);
    assert.match(rEmpty.stdout, /FAILED/);

    const findings = join(dir, 'findings.txt');
    writeFileSync(findings, 'race condition in retry loop');
    const rFind = runGate(['--output-file=' + findings]);
    assert.equal(rFind.status, 1);
    assert.match(rFind.stdout, /FINDINGS/);
    assert.match(rFind.stdout, /race condition/);

    const rMissing = runGate(['--output-file=' + join(dir, 'nope.txt')]);
    assert.equal(rMissing.status, 1);
    assert.match(rMissing.stdout, /FAILED/);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('гейт 04: сентинел case-insensitive, "{}" → FINDINGS', () => {
  const dir = mkdtempSync(join(tmpdir(), 'stapel-review-'));
  try {
    const f = join(dir, 'out.txt');
    writeFileSync(f, 'NO FINDINGS.');
    assert.equal(runGate(['--output-file=' + f]).status, 0);
    writeFileSync(f, '{}');
    assert.equal(runGate(['--output-file=' + f]).status, 1);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
