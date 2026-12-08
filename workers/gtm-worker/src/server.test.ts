import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { startGtmServer, type GtmServerHandle } from './server.ts';
import type { GtmClaim } from './gtm.ts';

const claims: GtmClaim[] = [
  { claim: 'Экспорт графа machine-graph-v1 из холста', evidence: 'client/src/canvas/graph-utils.ts', verified_by: 'W02-001' },
];
const evidenceSet = new Set(claims.map((c) => c.evidence));
const claimLine = `- ${claims[0].claim} — evidence: \`${claims[0].evidence}\` (verified: ${claims[0].verified_by})`;

let handle: GtmServerHandle;
let base: string;

before(async () => {
  handle = await startGtmServer({ exists: (p) => evidenceSet.has(p), port: 0, host: '127.0.0.1' });
  base = `http://127.0.0.1:${handle.port}`;
});

after(async () => {
  await handle.close();
});

// res.json() в DOM-типах — unknown; форма ответа проверяется ассертами ниже.
const json = (res: Response): Promise<any> => res.json() as Promise<any>;

const post = (path: string, body: string) =>
  fetch(base + path, { method: 'POST', headers: { 'content-type': 'application/json' }, body });

test('GET /health → 200 ok', async () => {
  const res = await fetch(base + '/health');
  assert.equal(res.status, 200);
  assert.deepEqual(await json(res), { status: 'ok', worker: 'gtm' });
});

test('POST /build: verified claims → 200 OK, файлы только marketing/**', async () => {
  const res = await post('/build', JSON.stringify({ product: 'Stapel', claims }));
  assert.equal(res.status, 200);
  const body = await json(res);
  assert.equal(body.status, 'OK');
  assert.deepEqual(body.files.map((f: any) => f.path), ['marketing/landing.md', 'marketing/seo.json']);
  assert.ok(body.files[0].content.includes(claimLine));
});

test('POST /build: несуществующий evidence → 422 REJECTED', async () => {
  const bad: GtmClaim[] = [{ claim: 'X', evidence: 'no/such/file.ts', verified_by: 'W15-003' }];
  const res = await post('/build', JSON.stringify({ product: 'Stapel', claims: bad }));
  assert.equal(res.status, 422);
  const body = await json(res);
  assert.equal(body.status, 'REJECTED');
  assert.ok(body.errors[0].includes('не существует'));
});

test('POST /build: hype без метрики → 422 REJECTED', async () => {
  const hype: GtmClaim[] = [{ claim: 'Это просто работает', evidence: claims[0].evidence, verified_by: 'W15-003' }];
  const res = await post('/build', JSON.stringify({ product: 'Stapel', claims: hype }));
  assert.equal(res.status, 422);
  const body = await json(res);
  assert.ok(body.errors[0].includes('hype'));
});

test('POST /build: пустые claims → 400 NEEDS_INFO', async () => {
  const res = await post('/build', JSON.stringify({ product: 'Stapel', claims: [] }));
  assert.equal(res.status, 400);
  const body = await json(res);
  assert.equal(body.status, 'NEEDS_INFO');
});

test('POST /check: честный лендинг → 200 violations []', async () => {
  const res = await post('/check', JSON.stringify({ markdown: `# T\n\n${claimLine}\n`, claims }));
  assert.equal(res.status, 200);
  assert.deepEqual(await json(res), { violations: [] });
});

test('POST /check: hype и строка без цитаты → violations с номерами строк', async () => {
  const markdown = `# T\n\n${claimLine}\nЭто просто работает\n- утверждение без цитаты`;
  const res = await post('/check', JSON.stringify({ markdown, claims }));
  assert.equal(res.status, 200);
  const body = await json(res);
  assert.equal(body.violations.length, 2);
  assert.ok(body.violations[0].includes('строка 4'));
  assert.ok(body.violations[1].includes('строка 5'));
});

test('POST /check: невалидная форма → 400 INVALID_INPUT', async () => {
  const res = await post('/check', JSON.stringify({ markdown: 42, claims: 'нет' }));
  assert.equal(res.status, 400);
  const body = await json(res);
  assert.equal(body.error, 'INVALID_INPUT');
  assert.equal(body.questions.length, 2);
});

test('POST /build: null-элемент claims → 400 NEEDS_INFO (fail-closed, не 500)', async () => {
  const res = await post('/build', JSON.stringify({ product: 'Stapel', claims: [null] }));
  assert.equal(res.status, 400);
  const body = await json(res);
  assert.equal(body.status, 'NEEDS_INFO');
});

test('невалидный JSON → 400; неизвестный путь → 404; неверный метод → 405', async () => {
  const a = await post('/build', '{не json');
  assert.equal(a.status, 400);
  assert.deepEqual(await json(a), { error: 'INVALID_JSON' });
  const b = await fetch(base + '/nope');
  assert.equal(b.status, 404);
  const c = await fetch(base + '/build');
  assert.equal(c.status, 405);
  const d = await post('/health', '{}');
  assert.equal(d.status, 405);
});

test('тело > 1 MiB → 413 BODY_TOO_LARGE', async () => {
  const res = await post('/build', 'x'.repeat(1_048_577));
  assert.equal(res.status, 413);
  assert.deepEqual(await json(res), { error: 'BODY_TOO_LARGE' });
});
