import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawn, spawnSync } from 'node:child_process';
import { writeFileSync, readFileSync, mkdtempSync, existsSync } from 'node:fs';
import { createServer, type Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import {
  loadReviewBaseState, saveReviewBaseState, reviewBaseFromState, advanceReviewBaseFile,
  ReviewBaseLoadError, defaultReviewBaseState,
} from './review-base.ts';
import { collectDiff } from './llm-reviewer.ts';

const repoRoot = join(process.cwd(), '..');
const tsx = join(process.cwd(), 'node_modules', '.bin', 'tsx');

// --- Персистентность: round-trip, дефолт, fail-closed -------------------------

test('review-base: файла нет → дефолт (base null), это не ошибка', () => {
  const dir = mkdtempSync(join(tmpdir(), 'stapel-rb-'));
  const st = loadReviewBaseState(join(dir, 'absent.json'));
  assert.deepEqual(st, defaultReviewBaseState());
});

test('review-base: round-trip save/load сохраняет base и отклонённые', () => {
  const dir = mkdtempSync(join(tmpdir(), 'stapel-rb-'));
  const file = join(dir, 'base.json');
  const rb = reviewBaseFromState(defaultReviewBaseState());
  rb.override([{ findingId: 'f1', reason: 'принято владельцем' }]);
  rb.advance('c1', { kind: 'CLEAN' }); // advance очищает отклонённые (W13-001)
  rb.override([{ findingId: 'f2', reason: 'риск принят осознанно' }]);
  saveReviewBaseState(file, {
    base: rb.getBase(),
    declined: [...rb.declinedReasons().entries()].map(([id, reason]) => [id, reason] as [string, string]),
    updated_at: '2026-12-19T00:00:00.000Z',
    last_commit: 'c1',
    last_verdict: 'CLEAN',
  });
  const loaded = loadReviewBaseState(file);
  assert.equal(loaded.base, 'c1');
  assert.deepEqual(loaded.declined, [['f2', 'риск принят осознанно']]);
  const rb2 = reviewBaseFromState(loaded);
  assert.deepEqual(rb2.filterFindings([{ id: 'f2', text: 'x' }, { id: 'f3', text: 'y' }]), [{ id: 'f3', text: 'y' }]);
});

test('review-base: битый JSON → ReviewBaseLoadError (fail-closed)', () => {
  const dir = mkdtempSync(join(tmpdir(), 'stapel-rb-'));
  const file = join(dir, 'base.json');
  writeFileSync(file, '{не json', 'utf8');
  assert.throws(() => loadReviewBaseState(file), (e: unknown) =>
    e instanceof ReviewBaseLoadError && e.code === 'REVIEW_BASE_LOAD_FAILED' && e.filePath === file);
});

test('review-base: пустая причина override в файле → ошибка загрузки (инвариант W13-001)', () => {
  const dir = mkdtempSync(join(tmpdir(), 'stapel-rb-'));
  const file = join(dir, 'base.json');
  writeFileSync(file, JSON.stringify({ base: 'c1', declined: [['f1', '  ']], updated_at: '', last_commit: null, last_verdict: null }), 'utf8');
  assert.throws(() => loadReviewBaseState(file), ReviewBaseLoadError);
});

test('review-base: advance двигает базу только на CLEAN и персистит', () => {
  const dir = mkdtempSync(join(tmpdir(), 'stapel-rb-'));
  const file = join(dir, 'base.json');
  const a = advanceReviewBaseFile(file, 'c1', { kind: 'FINDINGS', synthesis: 'находка' });
  assert.equal(a.advanced, false);
  assert.equal(a.state.base, null);
  assert.equal(a.state.last_verdict, 'FINDINGS');
  const b = advanceReviewBaseFile(file, 'c2', { kind: 'CLEAN' });
  assert.equal(b.advanced, true);
  assert.equal(b.state.base, 'c2');
  const c = loadReviewBaseState(file);
  assert.equal(c.base, 'c2');
  assert.equal(c.last_commit, 'c2');
});

test('review-base CLI: show и advance через tsx', () => {
  const dir = mkdtempSync(join(tmpdir(), 'stapel-rb-'));
  const file = join(dir, 'base.json');
  const cli = join(process.cwd(), 'src', 'gate-runner', 'review-base.ts');
  const show = spawnSync(tsx, [cli, 'show', '--file=' + file], { encoding: 'utf-8' });
  assert.equal(show.status, 0);
  assert.equal(JSON.parse(show.stdout).base, null);
  writeFileSync(file, '{битый', 'utf8');
  const bad = spawnSync(tsx, [cli, 'show', '--file=' + file], { encoding: 'utf-8' });
  assert.notEqual(bad.status, 0);
  assert.match(bad.stderr, /REVIEW_BASE_LOAD_FAILED/);
  const adv = spawnSync(tsx, [cli, 'advance', '--file=' + file, '--commit=c9', '--verdict=CLEAN'], { encoding: 'utf-8' });
  assert.notEqual(adv.status, 0); // fail-closed: битая база не двигается
});

test('llm-reviewer: collectDiff от базы до HEAD и патч HEAD при null', () => {
  const head = spawnSync('git', ['rev-parse', 'HEAD'], { cwd: repoRoot, encoding: 'utf-8' }).stdout.trim();
  const sinceSelf = collectDiff(head, repoRoot);
  assert.equal(sinceSelf.trim(), '');
  const headPatch = collectDiff(null, repoRoot);
  assert.ok(headPatch.length > 0);
});

// --- Гейт 04 как subprocess: mock-ревьювер через ModelRouter ------------------

const gate = join(repoRoot, '.gates', '04_ai_review.py');
let mockContent = 'No findings.';
let server: Server | null = null;
let baseUrl = '';

test('setup: mock OpenAI-совместимый провайдер на localhost', async () => {
  server = createServer((req, res) => {
    let body = '';
    req.on('data', (c) => (body += c));
    req.on('end', () => {
      const parsed = JSON.parse(body || '{}') as { model?: string };
      assert.equal(req.headers.authorization, 'Bearer test-key');
      res.setHeader('Content-Type', 'application/json');
      res.end(JSON.stringify({
        choices: [{ message: { content: mockContent } }],
        usage: { prompt_tokens: 10, completion_tokens: 5 },
        model: parsed.model,
      }));
    });
  });
  await new Promise<void>((resolve) => server!.listen(0, '127.0.0.1', resolve));
  baseUrl = 'http://127.0.0.1:' + String((server.address() as AddressInfo).port);
});

interface GateRun { status: number | null; stdout: string; stderr: string }

/**
 * Асинхронный запуск гейта: spawnSync заблокировал бы event loop ЭТОГО процесса
 * и его mock-HTTP провайдер не смог бы ответить дочернему llm-reviewer.
 */
function runGateRouter(env: Record<string, string> = {}): Promise<GateRun> {
  return new Promise((resolve) => {
    const child = spawn('python3', [gate, '--role=reviewer'], {
      cwd: repoRoot,
      env: {
        ...process.env,
        STAPEL_AI_REVIEW_OUTPUT: '',
        STAPEL_AI_REVIEWER: 'router',
        STAPEL_REVIEW_PROVIDER_BASE_URL: baseUrl,
        STAPEL_REVIEW_API_KEY: 'test-key',
        STAPEL_REVIEW_MODEL: 'mock-review-1',
        STAPEL_REVIEW_TIMEOUT_MS: '15000',
        ...env,
      },
    });
    let stdout = '';
    let stderr = '';
    child.stdout.on('data', (c) => (stdout += c));
    child.stderr.on('data', (c) => (stderr += c));
    child.on('close', (status) => resolve({ status, stdout, stderr }));
  });
}

test('гейт 04 + router: сентинел от LLM → CLEAN exit 0', async () => {
  mockContent = '  No findings.\n';
  const r = await runGateRouter();
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.match(r.stdout, /CLEAN/);
});

test('гейт 04 + router: находки от LLM → FINDINGS exit 1 (fail-closed)', async () => {
  mockContent = 'race condition in retry loop';
  const r = await runGateRouter();
  assert.equal(r.status, 1);
  assert.match(r.stdout, /FINDINGS/);
  assert.match(r.stdout, /race condition/);
});

test('гейт 04 + router: пустой ответ LLM → FAILED exit 1', async () => {
  mockContent = '   \n';
  const r = await runGateRouter();
  assert.equal(r.status, 1);
  assert.match(r.stdout, /EMPTY_REVIEW_OUTPUT/);
});

test('гейт 04 + router: провайдер недоступен → FAILED exit 1 (транспорт ≠ CLEAN)', async () => {
  const r = await runGateRouter({ STAPEL_REVIEW_PROVIDER_BASE_URL: 'http://127.0.0.1:1' });
  assert.equal(r.status, 1);
  assert.match(r.stdout, /FAILED/);
});

test('гейт 04 + STAPEL_REVIEW_BASE: CLEAN двигает базу на HEAD, повторный прогон её читает', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'stapel-rb-gate-'));
  const file = join(dir, 'base.json');
  mockContent = 'No findings.';
  const r1 = await runGateRouter({ STAPEL_REVIEW_BASE: file });
  assert.equal(r1.status, 0, r1.stdout + r1.stderr);
  assert.match(r1.stdout, /BASE:/);
  const head = spawnSync('git', ['rev-parse', 'HEAD'], { cwd: repoRoot, encoding: 'utf-8' }).stdout.trim();
  const st = JSON.parse(readFileSync(file, 'utf8')) as { base: string; last_verdict: string };
  assert.equal(st.base, head);
  assert.equal(st.last_verdict, 'CLEAN');
  const r2 = await runGateRouter({ STAPEL_REVIEW_BASE: file });
  assert.equal(r2.status, 0, r2.stdout + r2.stderr);
});

test('гейт 04 + STAPEL_REVIEW_BASE: битая база → FAILED exit 1 (fail-closed загрузка)', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'stapel-rb-gate-'));
  const file = join(dir, 'base.json');
  writeFileSync(file, '}{', 'utf8');
  const r = await runGateRouter({ STAPEL_REVIEW_BASE: file });
  assert.equal(r.status, 1);
  assert.match(r.stdout, /REVIEW_BASE_LOAD_FAILED/);
});

test('гейт 04: без ревьювера и без базы → прежний явный SKIP exit 0', () => {
  const r = spawnSync('python3', [gate], {
    cwd: repoRoot, encoding: 'utf-8',
    env: { ...process.env, STAPEL_AI_REVIEW_OUTPUT: '', STAPEL_AI_REVIEWER: '', STAPEL_REVIEW_BASE: '' },
  });
  assert.equal(r.status, 0);
  assert.match(r.stdout, /SKIP/);
});

test('teardown: mock-сервер закрыт', async () => {
  assert.ok(server);
  await new Promise<void>((resolve) => server!.close(() => resolve()));
  assert.equal(existsSync(gate), true);
});
