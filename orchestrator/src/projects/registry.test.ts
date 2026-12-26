import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import {
  ProjectRegistry, persistentProjectRegistry, openProjectsStore, projectSlug, projectsFileName, transliterate,
  parseProjectsState, projectMeta,
  ProjectInputError, ProjectNotFoundError, ProjectsPersistLoadError,
  DEFAULT_PROJECT_ID, PROJECTS_PERSIST_VERSION,
  type ProjectsState,
} from './registry.ts';

const repo = join(dirname(fileURLToPath(import.meta.url)), '..', '..', '..');
const graphSchema = JSON.parse(readFileSync(join(repo, 'client/src/schemas/machine-graph-v1.json'), 'utf8'));
const defaultGraph = JSON.parse(readFileSync(join(repo, 'docs/machine-graph.json'), 'utf8'));

const dirs: string[] = [];
function tmp(): string {
  const d = mkdtempSync(join(tmpdir(), 'stapel-projects-'));
  dirs.push(d);
  return d;
}
process.on('exit', () => { for (const d of dirs) rmSync(d, { recursive: true, force: true }); });

function makeRegistry(dir = tmp(), now = () => 1000): ProjectRegistry {
  return persistentProjectRegistry(dir, { graphSchema, defaultGraph, now });
}

test('засев: первый список владельца содержит проект по умолчанию stapel-mvp', () => {
  const r = makeRegistry();
  const list = r.list('owner-1');
  assert.equal(list.length, 1);
  assert.equal(list[0].projectId, DEFAULT_PROJECT_ID);
  assert.equal(list[0].hasCustomRouter, false);
});

test('засев фиксируется файлом сразу (персистентность переживает процесс)', () => {
  const dir = tmp();
  const r1 = makeRegistry(dir);
  r1.list('owner-1');
  const r2 = makeRegistry(dir); // новый процесс-эквивалент
  assert.equal(r2.list('owner-1').length, 1);
  const raw = JSON.parse(readFileSync(join(dir, 'owner-1.json'), 'utf8'));
  assert.equal(raw.version, PROJECTS_PERSIST_VERSION);
  assert.equal(raw.projects[0].projectId, DEFAULT_PROJECT_ID);
});

test('create: валидное имя → проект со слагом; graph опционально (дефолт)', () => {
  const r = makeRegistry();
  const p = r.create('owner-1', { name: 'Second Project!' });
  assert.equal(p.projectId, 'second-project');
  assert.deepEqual(p.graph, defaultGraph);
  assert.equal(p.router, null);
  assert.equal(r.list('owner-1').length, 2);
});

test('create: коллизия слагов разрешается числовым суффиксом (детерминированно)', () => {
  const r = makeRegistry();
  const a = r.create('owner-1', { name: 'demo' });
  const b = r.create('owner-1', { name: 'Demo!' });
  assert.equal(a.projectId, 'demo');
  assert.equal(b.projectId, 'demo-2');
  assert.equal(projectSlug('', new Set()), 'project');
  assert.equal(projectSlug('x', new Set(['x', 'x-2'])), 'x-3');
});

test('create: пустое имя → PROJECTS_INVALID_INPUT (fail-closed, без записи)', () => {
  const r = makeRegistry();
  assert.throws(() => r.create('owner-1', { name: '  ' }), (e: unknown) =>
    e instanceof ProjectInputError && e.reasons.some((s) => s.includes('name')));
  assert.equal(r.list('owner-1').length, 1);
});

test('create: невалидный граф → PROJECTS_INVALID_INPUT с причинами схемы', () => {
  const r = makeRegistry();
  assert.throws(() => r.create('owner-1', { name: 'bad', graph: { version: 'не-v1' } }),
    (e: unknown) => e instanceof ProjectInputError && e.reasons.some((s) => s.startsWith('graph:')));
});

test('create: валидный кастомный граф принимается (схема machine-graph-v1)', () => {
  const r = makeRegistry();
  const custom = structuredClone(defaultGraph);
  custom.metadata.project_name = 'custom-machine';
  const p = r.create('owner-1', { name: 'custom', graph: custom });
  assert.deepEqual(r.graphOf('owner-1', p.projectId), custom);
});

test('изоляция владельцев: чужой projectId → null / ProjectNotFoundError', () => {
  const r = makeRegistry();
  r.create('owner-1', { name: 'private' });
  assert.equal(r.get('owner-2', 'private'), null);
  assert.throws(() => r.graphOf('owner-2', 'private'), ProjectNotFoundError);
  assert.throws(() => r.graphOf('owner-1', 'net-takogo'), ProjectNotFoundError);
});

test('setRouter: конфиг хранится непрозрачно, hasCustomRouter — true, updatedAt растёт', () => {
  let now = 1000;
  const r = makeRegistry(tmp(), () => now);
  now = 2000;
  const p = r.setRouter('owner-1', DEFAULT_PROJECT_ID, { mode: 'manual' });
  assert.deepEqual(p.router, { mode: 'manual' });
  assert.equal(p.updatedAt, 2000);
  assert.equal(r.list('owner-1')[0].hasCustomRouter, true);
  assert.throws(() => r.setRouter('owner-1', 'net-takogo', {}), ProjectNotFoundError);
});

test('fail-closed загрузка: повреждённый файл → PROJECTS_PERSIST_LOAD_FAILED с путём', () => {
  const dir = tmp();
  writeFileSync(join(dir, 'owner-1.json'), '{"version":1,ownerId:"owner-1",projects:[oops', 'utf8');
  const r = makeRegistry(dir);
  assert.throws(() => r.list('owner-1'), (e: unknown) =>
    e instanceof ProjectsPersistLoadError && e.path.endsWith('owner-1.json'));
});

test('fail-closed загрузка: чужой ownerId в файле → ошибка (подмена владельца невозможна)', () => {
  const dir = tmp();
  const state = { version: PROJECTS_PERSIST_VERSION, ownerId: 'other', projects: [] };
  writeFileSync(join(dir, 'owner-1.json'), JSON.stringify(state), 'utf8');
  const r = makeRegistry(dir);
  assert.throws(() => r.list('owner-1'), ProjectsPersistLoadError);
});

test('parseProjectsState: дубли projectId отклоняются; undefined → null (засев)', () => {
  const dup = {
    version: PROJECTS_PERSIST_VERSION, ownerId: 'o', projects: [
      { projectId: 'a', name: 'A', graph: defaultGraph, router: null, createdAt: 1, updatedAt: 1 },
      { projectId: 'a', name: 'B', graph: defaultGraph, router: null, createdAt: 1, updatedAt: 1 },
    ],
  };
  assert.throws(() => parseProjectsState(dup, 'o', graphSchema), /дубли/);
  assert.equal(parseProjectsState(undefined, 'o', graphSchema), null);
});

test('транслитерация: русское имя → читаемый слаг (детерминированно)', () => {
  assert.equal(transliterate('вторая машина'), 'vtoraya mashina');
  const r = makeRegistry();
  const p = r.create('owner-1', { name: 'Вторая Машина' });
  assert.equal(p.projectId, 'vtoraya-mashina');
  const q = r.create('owner-1', { name: 'Вторая машина!' });
  assert.equal(q.projectId, 'vtoraya-mashina-2');
});

test('projectsFileName: небезопасные символы → "_", пустой ownerId → ошибка', () => {
  assert.equal(projectsFileName('user/../x'), 'user____x.json');
  assert.throws(() => projectsFileName('  '), ProjectsPersistLoadError);
});

test('openProjectsStore: load/save round-trip через атомарную запись', () => {
  const dir = tmp();
  const store = openProjectsStore(dir, 'owner-1', graphSchema);
  assert.equal(store.load(), null);
  const state: ProjectsState = {
    version: PROJECTS_PERSIST_VERSION, ownerId: 'owner-1', projects: [
      { projectId: 'a', name: 'A', graph: defaultGraph, router: null, createdAt: 5, updatedAt: 5 },
    ],
  };
  store.save(state);
  assert.deepEqual(store.load(), state);
});

test('projectMeta: лёгкая мета без графа (ответ списка)', () => {
  const meta = projectMeta({
    projectId: 'a', name: 'A', graph: { huge: 'graph' }, router: null, createdAt: 1, updatedAt: 2,
  });
  assert.deepEqual(meta, { projectId: 'a', name: 'A', hasCustomRouter: false, createdAt: 1, updatedAt: 2 });
  assert.equal('graph' in meta, false);
});

test('дефолтный граф невалиден → отказ на старте реестра (fail-closed конструктора)', () => {
  assert.throws(() => new ProjectRegistry({
    graphSchema, defaultGraph: { version: 'мусор' }, storeFor: () => { throw new Error('не должно вызываться'); },
  }), /defaultGraph/);
});
