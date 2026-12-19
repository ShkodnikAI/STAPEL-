import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { startDesignServer, type DesignServerHandle } from './server.ts';

let handle: DesignServerHandle;
let base: string;

before(async () => {
  handle = await startDesignServer({ port: 0, host: '127.0.0.1' });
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
  assert.deepEqual(await json(res), { status: 'ok', worker: 'design' });
});

test('POST /normalize: палитра → 200 OK, HEX канонизирован', async () => {
  const res = await post('/normalize', JSON.stringify({
    engine: 'test-engine',
    colors: { primary: '#d3a444', bg: '#1a1a1a' },
    components: [{ name: 'Button', tokens: ['brass'] }],
  }));
  assert.equal(res.status, 200);
  const body = await json(res);
  assert.equal(body.status, 'OK');
  assert.equal(body.tokens.brass, '#D3A444');
  assert.equal(body.components[0].name, 'Button');
});

test('POST /normalize: off-palette → 422 REJECTED (brand guard)', async () => {
  const res = await post('/normalize', JSON.stringify({ engine: 'e', colors: { x: '#FF0000' } }));
  assert.equal(res.status, 422);
  const body = await json(res);
  assert.equal(body.status, 'REJECTED');
  assert.ok(body.errors[0].includes('вне палитры'));
});

test('POST /normalize: без engine → 400 NEEDS_INFO', async () => {
  const res = await post('/normalize', JSON.stringify({ colors: {} }));
  assert.equal(res.status, 400);
  const body = await json(res);
  assert.equal(body.status, 'NEEDS_INFO');
  assert.ok(body.questions.length > 0);
});

test('POST /normalize: невалидный JSON → 400 INVALID_JSON', async () => {
  const res = await post('/normalize', '{не json');
  assert.equal(res.status, 400);
  assert.deepEqual(await json(res), { error: 'INVALID_JSON' });
});

test('неизвестный путь → 404', async () => {
  const res = await fetch(base + '/nope');
  assert.equal(res.status, 404);
  assert.deepEqual(await json(res), { error: 'NOT_FOUND' });
});

test('неверный метод → 405 (GET /normalize, POST /health)', async () => {
  const a = await fetch(base + '/normalize');
  assert.equal(a.status, 405);
  const b = await post('/health', '{}');
  assert.equal(b.status, 405);
});

test('тело > 1 MiB → 413 BODY_TOO_LARGE', async () => {
  const res = await post('/normalize', 'x'.repeat(1_048_577));
  assert.equal(res.status, 413);
  assert.deepEqual(await json(res), { error: 'BODY_TOO_LARGE' });
});

// ---- W18-005: POST /adapt (адаптеры движков) ----

test('POST /adapt: референсный движок → 200 OK, токены палитры и карта компонентов', async () => {
  const res = await post('/adapt', JSON.stringify({ engine: 'reference-local', payload: { sections: 2 } }));
  assert.equal(res.status, 200);
  const body = await json(res);
  assert.equal(body.status, 'OK');
  assert.equal(body.tokens.brass, '#D3A444');
  assert.equal(body.tokens['brass-ink'], '#A87F2F');
  assert.deepEqual(body.components.map((c: any) => c.name), ['AppShell', 'BrandMark', 'SectionPanel-1', 'SectionPanel-2', 'Wordmark']);
});

test('POST /adapt: payload по умолчанию (без sections) → детерминированные 3 секции', async () => {
  const res = await post('/adapt', JSON.stringify({ engine: 'reference-local' }));
  assert.equal(res.status, 200);
  const body = await json(res);
  assert.equal(body.components.filter((c: any) => c.name.startsWith('SectionPanel')).length, 3);
});

test('POST /adapt: неизвестный движок → 400 NEEDS_INFO с именем движка', async () => {
  const res = await post('/adapt', JSON.stringify({ engine: 'super-ai-gen', payload: {} }));
  assert.equal(res.status, 400);
  const body = await json(res);
  assert.equal(body.status, 'NEEDS_INFO');
  assert.ok(body.questions[0].includes('super-ai-gen'));
});

test('POST /adapt: off-palette в payload → 422 REJECTED (brand guard нормализатора)', async () => {
  const res = await post('/adapt', JSON.stringify({ engine: 'reference-local', payload: { colors: { custom: '#FF0000' } } }));
  assert.equal(res.status, 422);
  const body = await json(res);
  assert.equal(body.status, 'REJECTED');
  assert.ok(body.errors.some((e: string) => e.includes('вне палитры')));
});

test('POST /adapt: мусорный payload и тело не-объект → 400 NEEDS_INFO; невалидный JSON → 400; >1 MiB → 413; GET → 405', async () => {
  const garbage = await post('/adapt', JSON.stringify({ engine: 'reference-local', payload: 'мусор' }));
  assert.equal(garbage.status, 400);
  assert.equal((await json(garbage)).status, 'NEEDS_INFO');
  const nonObject = await post('/adapt', '[1,2,3]');
  assert.equal(nonObject.status, 400);
  assert.equal((await json(nonObject)).status, 'NEEDS_INFO');
  const badJson = await post('/adapt', '{не json');
  assert.equal(badJson.status, 400);
  assert.deepEqual(await json(badJson), { error: 'INVALID_JSON' });
  const huge = await post('/adapt', JSON.stringify({ engine: 'reference-local', payload: { colors: { x: 'y'.repeat(1_048_577) } } }));
  assert.equal(huge.status, 413);
  const method = await fetch(base + '/adapt');
  assert.equal(method.status, 405);
});
