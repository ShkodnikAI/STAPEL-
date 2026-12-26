/**
 * HTTP-семантика sandbox-worker (W23-002): /health открыт; POST /run — любой
 * вердикт песочницы → 200 (блокировка — результат); невалидный вход/нет
 * MLOG_BIN → 400 SANDBOX_INPUT_INVALID (fail-closed); не-JSON → 400,
 * >1 MiB → 413, метод → 405, путь → 404. Живой end-to-end — с MLOG_BIN
 * (явный skip без бинаря, конвенция W16).
 */
import { test, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { startSandboxServer, type SandboxServerHandle } from './server.ts';

const BIN = process.env.MLOG_BIN ?? '';
const HAVE = BIN !== '' && existsSync(BIN);
const skip = HAVE ? false : 'MLOG_BIN не задан или бинарь отсутствует: bash scripts/fetch-mlog.sh';

const dirs: string[] = [];
function root(): string {
  const d = mkdtempSync(join(tmpdir(), 'stapel-sbx-http-'));
  dirs.push(d);
  return d;
}
process.on('exit', () => { for (const d of dirs) rmSync(d, { recursive: true, force: true }); });

let handle: SandboxServerHandle | undefined;
let base = '';

async function start(binPath: string): Promise<void> {
  if (handle) await handle.close();
  handle = await startSandboxServer({ binPath, rootDir: root(), port: 0, host: '127.0.0.1' });
  base = `http://127.0.0.1:${handle.port}`;
}

afterEach(async () => {
  await handle?.close();
  handle = undefined;
});

const json = (res: Response): Promise<any> => res.json() as Promise<any>;
const post = (body: unknown) =>
  fetch(base + '/run', { method: 'POST', headers: { 'content-type': 'application/json' }, body: typeof body === 'string' ? body : JSON.stringify(body) });

test('GET /health → 200 {status, worker, engine}', async () => {
  await start(HAVE ? BIN : '');
  const res = await fetch(base + '/health');
  assert.equal(res.status, 200);
  assert.deepEqual(await json(res), { status: 'ok', worker: 'sandbox', engine: 'mlog-sandbox' });
});

test('POST /run без MLOG_BIN → 400 SANDBOX_INPUT_INVALID (fail-closed по HTTP, без имитации)', async () => {
  await start('/нет/такого/бинаря');
  const res = await post({ source: 'flow Main { }' });
  assert.equal(res.status, 400);
  const body = await json(res);
  assert.equal(body.error, 'SANDBOX_INPUT_INVALID');
  assert.ok(body.reasons[0].includes('MLOG_BIN') || body.reasons[0].includes('бинарь'));
});

test('POST /run с невалидным телом → 400; не-JSON → 400 INVALID_JSON; массив → 400', async () => {
  await start(HAVE ? BIN : '/нет/бинаря');
  const noSource = await post({});
  assert.equal(noSource.status, 400);
  assert.equal((await json(noSource)).error, 'SANDBOX_INPUT_INVALID');
  const notJson = await post('{oops');
  assert.equal(notJson.status, 400);
  assert.equal((await json(notJson)).error, 'INVALID_JSON');
  const arr = await post('[]');
  assert.equal(arr.status, 400);
});

test('метод/путь: GET /run → 405; /unknown → 404', async () => {
  await start(HAVE ? BIN : '/нет/бинаря');
  const m = await fetch(base + '/run');
  assert.equal(m.status, 405);
  const u = await fetch(base + '/unknown');
  assert.equal(u.status, 404);
});

test('живой end-to-end: ok-программа → 200 verdict ok; блокировка → 200 verdict sandbox_violation', { skip }, async () => {
  await start(BIN);
  const okRes = await post({ source: 'pattern P(input: String) -> String { return write_file("a.txt", "v") }\nflow Main { input: String = "x" -> P -> output<public, untrusted> }' });
  assert.equal(okRes.status, 200);
  const ok = await json(okRes);
  assert.equal(ok.verdict, 'ok');
  assert.equal(ok.engine, 'mlog-sandbox');
  assert.ok(ok.artifacts.includes('a.txt'));

  const escRes = await post({ source: 'pattern P(input: String) -> String { return write_file("../e.txt", "v") }\nflow Main { input: String = "x" -> P -> output<public, untrusted> }' });
  assert.equal(escRes.status, 200); // блокировка — результат песочницы, не ошибка сервиса
  const esc = await json(escRes);
  assert.equal(esc.verdict, 'sandbox_violation');
});

test('живой end-to-end: command=check → 200, run не исполняется', { skip }, async () => {
  await start(BIN);
  const res = await post({ source: 'pattern P(input: String) -> String { return write_file("c.txt", "v") }\nflow Main { input: String = "x" -> P -> output<public, untrusted> }', command: 'check' });
  assert.equal(res.status, 200);
  const body = await json(res);
  assert.equal(body.verdict, 'ok');
  assert.equal(body.artifacts.includes('c.txt'), false);
});
