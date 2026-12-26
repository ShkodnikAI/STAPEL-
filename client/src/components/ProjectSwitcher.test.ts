/**
 * ProjectSwitcher.test.ts (W22-003): рендер-ЛОГИКА без DOM (контракт M1,
 * паттерн AuthGate.test): проекция switcherView, клиентская валидация имени,
 * fail-closed API-слой projects-api (инъектируемый транспорт — fake), наличие
 * JSX-компонента. Детерминизм: без сети, без Date.now в проверяемых путях.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { switcherView, ProjectSwitcher } from './ProjectSwitcher.tsx';
import {
  parseProjectMeta, listProjects, createProject, fetchProjectGraph, validateProjectName,
  type ProjectMeta, type ProjectsFetcher,
} from './projects-api.ts';

const meta = (over: Partial<ProjectMeta> = {}): ProjectMeta => ({
  projectId: 'p1', name: 'Проект 1', hasCustomRouter: false, createdAt: 1, updatedAt: 2, ...over,
});

/** Fake-транспорт: детерминированный ответ на URL (паттерн feed.test.ts). */
function fakeFetcher(responses: Record<string, { status?: number; body?: unknown; throws?: boolean }>): ProjectsFetcher {
  return async (url, init) => {
    const key = init?.method === 'POST' ? `POST ${url}` : url;
    const r = responses[key] ?? responses[url];
    if (!r) return { ok: false, status: 404, json: async () => ({ error: 'NOT_FOUND' }) };
    if (r.throws) throw new Error('network down');
    const status = r.status ?? 200;
    return { ok: status >= 200 && status < 300, status, json: async () => r.body };
  };
}

test('switcherView: список недоступен → unavailable с причиной', () => {
  const v = switcherView(null, null);
  assert.equal(v.kind, 'unavailable');
  assert.ok(v.errorText?.includes('недоступен'));
  const v2 = switcherView(null, 'своя причина');
  assert.equal(v2.errorText, 'своя причина');
});

test('switcherView: список → опции с подписью роутера; error пробрасывается', () => {
  const v = switcherView([meta(), meta({ projectId: 'p2', name: 'Второй', hasCustomRouter: true })], null);
  assert.equal(v.kind, 'list');
  assert.deepEqual(v.options, [
    { id: 'p1', label: 'Проект 1' },
    { id: 'p2', label: 'Второй · свои модели' },
  ]);
  assert.equal(v.errorText, null);
  assert.equal(switcherView([], 'ошибка').errorText, 'ошибка');
});

test('validateProjectName: пустое/длинное → причина; валидное → null', () => {
  assert.equal(validateProjectName('  '), 'Имя проекта: непустая строка');
  assert.equal(validateProjectName('x'.repeat(121))?.startsWith('Имя проекта: не длиннее'), true);
  assert.equal(validateProjectName('новый'), null);
});

test('parseProjectMeta: полный контракт; мусор → null (fail-closed)', () => {
  assert.deepEqual(parseProjectMeta(meta()), meta());
  assert.equal(parseProjectMeta(null), null);
  assert.equal(parseProjectMeta({ ...meta(), projectId: '' }), null);
  assert.equal(parseProjectMeta({ ...meta(), hasCustomRouter: 'да' }), null);
  assert.equal(parseProjectMeta({ ...meta(), createdAt: -1 }), null);
});

test('listProjects: 200 → список; мусор в списке → invalid (частичного импорта нет)', async () => {
  const ok = await listProjects('/projects', fakeFetcher({ '/projects': { body: { projects: [meta()] } } }));
  assert.deepEqual(ok, { ok: true, value: [meta()] });
  const bad = await listProjects('/projects', fakeFetcher({ '/projects': { body: { projects: [meta(), { х: 1 }] } } }));
  assert.deepEqual(bad, { ok: false, reason: 'invalid' });
});

test('listProjects: сеть → unreachable; 401 → unauthenticated; 500 → invalid', async () => {
  assert.deepEqual(
    await listProjects('/projects', fakeFetcher({ '/projects': { throws: true } })),
    { ok: false, reason: 'unreachable' });
  assert.deepEqual(
    await listProjects('/projects', fakeFetcher({ '/projects': { status: 401, body: { error: 'UNAUTHENTICATED' } } })),
    { ok: false, reason: 'unauthenticated' });
  assert.deepEqual(
    await listProjects('/projects', fakeFetcher({ '/projects': { status: 500, body: {} } })),
    { ok: false, reason: 'invalid' });
});

test('createProject: POST {name} → 201 мета; отказ сервера → invalid', async () => {
  const fetcher = fakeFetcher({ 'POST /projects': { status: 201, body: { ok: true, project: meta({ projectId: 'novyj' }) } } });
  const res = await createProject('новый', '/projects', fetcher);
  assert.deepEqual(res, { ok: true, value: meta({ projectId: 'novyj' }) });
  const rejected = await createProject('', '/projects', fakeFetcher({ 'POST /projects': { status: 400, body: { error: 'PROJECTS_INVALID_INPUT' } } }));
  assert.deepEqual(rejected, { ok: false, reason: 'invalid' });
});

test('fetchProjectGraph: URL кодирует projectId; 200 → граф; 404 → invalid', async () => {
  const seen: string[] = [];
  const fetcher: ProjectsFetcher = async (url) => {
    seen.push(url);
    return { ok: true, status: 200, json: async () => ({ projectId: 'a b', graph: { id: 'g' } }) };
  };
  const res = await fetchProjectGraph('a b', '/projects', fetcher);
  assert.deepEqual(res, { ok: true, value: { id: 'g' } });
  assert.deepEqual(seen, ['/projects/a%20b/graph']);
  const nf = await fetchProjectGraph('x', '/projects', fakeFetcher({ '/projects/x/graph': { status: 404, body: { error: 'PROJECT_NOT_FOUND' } } }));
  assert.deepEqual(nf, { ok: false, reason: 'invalid' });
});

test('JSX-компонент ProjectSwitcher экспортируется (рендер проверяет владелец в превью)', () => {
  assert.equal(typeof ProjectSwitcher, 'function');
});
