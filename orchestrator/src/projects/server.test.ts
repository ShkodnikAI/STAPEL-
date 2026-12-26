import { test, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { SessionStore } from '../auth/session.ts';
import { sessionStoreAuth, startProjectsServer, parseProjectPath, type ProjectsServerHandle } from './server.ts';
import { persistentProjectRegistry } from './registry.ts';

const repo = join(dirname(fileURLToPath(import.meta.url)), '..', '..', '..');
const graphSchema = JSON.parse(readFileSync(join(repo, 'client/src/schemas/machine-graph-v1.json'), 'utf8'));
const defaultGraph = JSON.parse(readFileSync(join(repo, 'docs/machine-graph.json'), 'utf8'));

const dirs: string[] = [];
function tmp(): string {
  const d = mkdtempSync(join(tmpdir(), 'stapel-projects-server-'));
  dirs.push(d);
  return d;
}
process.on('exit', () => { for (const d of dirs) rmSync(d, { recursive: true, force: true }); });

let sessions: SessionStore;
let handle: ProjectsServerHandle | undefined;
let base: string;
let cookie1: string;
let cookie2: string;

beforeEach(async () => {
  sessions = new SessionStore();
  cookie1 = `stapel_sid=${sessions.create('owner-1').id}`;
  cookie2 = `stapel_sid=${sessions.create('owner-2').id}`;
  const registry = persistentProjectRegistry(tmp(), { graphSchema, defaultGraph, now: () => 7 });
  handle = await startProjectsServer({ auth: sessionStoreAuth(sessions), registry, port: 0, host: '127.0.0.1' });
  base = `http://127.0.0.1:${handle.port}`;
});

afterEach(async () => {
  await handle?.close();
  handle = undefined;
});

const json = (res: Response): Promise<any> => res.json() as Promise<any>;
const get = (path: string, cookie: string | null = cookie1) =>
  fetch(base + path, cookie ? { headers: { cookie } } : {});
const post = (path: string, body: unknown, cookie: string | null = cookie1) =>
  fetch(base + path, {
    method: 'POST',
    headers: { 'content-type': 'application/json', ...(cookie ? { cookie } : {}) },
    body: typeof body === 'string' ? body : JSON.stringify(body),
  });

test('GET /health открыт: 200 {status, service} без cookie', async () => {
  const res = await get('/health', null);
  assert.equal(res.status, 200);
  assert.deepEqual(await json(res), { status: 'ok', service: 'projects' });
});

test('GET /projects без cookie → 401 UNAUTHENTICATED', async () => {
  const res = await get('/projects', null);
  assert.equal(res.status, 401);
  assert.deepEqual(await json(res), { error: 'UNAUTHENTICATED' });
});

test('GET /projects с cookie → список с проектом по умолчанию (мета без графов)', async () => {
  const res = await get('/projects');
  assert.equal(res.status, 200);
  const body = await json(res);
  assert.equal(body.projects.length, 1);
  assert.equal(body.projects[0].projectId, 'stapel-mvp');
  assert.equal('graph' in body.projects[0], false);
});

test('POST /projects → 201 {ok, project}; проект виден в списке', async () => {
  const res = await post('/projects', { name: 'alpha' });
  assert.equal(res.status, 201);
  const body = await json(res);
  assert.equal(body.ok, true);
  assert.equal(body.project.projectId, 'alpha');
  const list = await json(await get('/projects'));
  assert.deepEqual(list.projects.map((p: any) => p.projectId), ['stapel-mvp', 'alpha']);
});

test('POST /projects с кастомным графом → 201; GET /projects/:id/graph его возвращает', async () => {
  const custom = structuredClone(defaultGraph);
  custom.metadata.project_name = 'custom';
  const created = await json(await post('/projects', { name: 'beta', graph: custom }));
  assert.equal(created.project.projectId, 'beta');
  const res = await get('/projects/beta/graph');
  assert.equal(res.status, 200);
  const body = await json(res);
  assert.equal(body.projectId, 'beta');
  assert.deepEqual(body.graph, custom);
});

test('POST /projects с невалидным входом → 400 PROJECTS_INVALID_INPUT (причины)', async () => {
  const res = await post('/projects', { name: '' });
  assert.equal(res.status, 400);
  const body = await json(res);
  assert.equal(body.error, 'PROJECTS_INVALID_INPUT');
  assert.ok(Array.isArray(body.reasons) && body.reasons.length > 0);
});

test('POST /projects с невалидным графом → 400 PROJECTS_INVALID_INPUT', async () => {
  const res = await post('/projects', { name: 'bad', graph: { version: 'мусор' } });
  assert.equal(res.status, 400);
  assert.equal((await json(res)).error, 'PROJECTS_INVALID_INPUT');
});

test('чужой проект → 404 PROJECT_NOT_FOUND (без утечки существования)', async () => {
  await post('/projects', { name: 'secret' }, cookie1);
  for (const path of ['/projects/secret', '/projects/secret/graph']) {
    const res = await get(path, cookie2);
    assert.equal(res.status, 404);
    assert.equal((await json(res)).error, 'PROJECT_NOT_FOUND');
  }
  // у owner-2 своего 'secret' нет
  const list2 = await json(await get('/projects', cookie2));
  assert.equal(list2.projects.length, 1);
});

test('несуществующий проект → 404; GET своего → 200 мета', async () => {
  const res = await get('/projects/net-takogo');
  assert.equal(res.status, 404);
  assert.equal((await json(res)).error, 'PROJECT_NOT_FOUND');
  const ok = await json(await get('/projects/stapel-mvp'));
  assert.equal(ok.project.projectId, 'stapel-mvp');
});

test('POST /projects не-JSON → 400 INVALID_JSON; тело > 1 MiB → 413', async () => {
  const bad = await post('/projects', '{oops');
  assert.equal(bad.status, 400);
  assert.equal((await json(bad)).error, 'INVALID_JSON');
  const big = await post('/projects', { name: 'x'.repeat(1_100_000) });
  assert.equal(big.status, 413);
  assert.equal((await json(big)).error, 'BODY_TOO_LARGE');
});

test('неверный метод → 405; неизвестный путь → 404 NOT_FOUND', async () => {
  const del = await fetch(base + '/projects', { method: 'DELETE', headers: { cookie: cookie1 } });
  assert.equal(del.status, 405);
  const unknown = await get('/unknown');
  assert.equal(unknown.status, 404);
  assert.equal((await json(unknown)).error, 'NOT_FOUND');
});

test('parseProjectPath: /projects/:id и /projects/:id/graph; прочее → null', () => {
  assert.deepEqual(parseProjectPath('/projects/abc'), { id: 'abc', graph: false });
  assert.deepEqual(parseProjectPath('/projects/a-b/graph'), { id: 'a-b', graph: true });
  assert.deepEqual(parseProjectPath('/projects/a%20b'), { id: 'a b', graph: false });
  assert.equal(parseProjectPath('/projects'), null);
  assert.equal(parseProjectPath('/projects/a/b'), null);
});

test('изоляция владельцев: проекты owner-1 не видны owner-2 и наоборот', async () => {
  await post('/projects', { name: 'p1' }, cookie1);
  await post('/projects', { name: 'p2' }, cookie2);
  const l1 = await json(await get('/projects', cookie1));
  const l2 = await json(await get('/projects', cookie2));
  assert.deepEqual(l1.projects.map((p: any) => p.projectId), ['stapel-mvp', 'p1']);
  assert.deepEqual(l2.projects.map((p: any) => p.projectId), ['stapel-mvp', 'p2']);
});
