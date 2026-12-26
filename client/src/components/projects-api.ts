/**
 * API проектов (L1, W22-003): тонкий клиент реестра проектов оркестратора
 * (W22-001). Чистая логика + инъектируемый транспорт (паттерн feed.ts):
 * fail-closed — сеть/не-200 → 'unreachable', 401 → 'unauthenticated',
 * мусор в теле → 'invalid'; App не падает и остаётся на defaultGraph.
 * Cookie stapel_sid доходит credentials:'include' (same-origin через
 * dev-proxy /projects, семантика W19-008). Клиент не граница безопасности:
 * граф перепроверяется loadGraph (схема machine-graph-v1) на стороне App.
 */
import type { FeedResponse } from './feed.ts';

export interface ProjectMeta {
  projectId: string;
  name: string;
  hasCustomRouter: boolean;
  createdAt: number;
  updatedAt: number;
}

export type ProjectsFetch<T> =
  | { ok: true; value: T }
  | { ok: false; reason: 'unreachable' | 'unauthenticated' | 'invalid' };

export type ProjectsFetcher = (url: string, init?: { method?: string; body?: string }) => Promise<FeedResponse>;

/** Транспорт по умолчанию: cookie-сессия обязательна (паттерн defaultFeedFetcher). */
export const defaultProjectsFetcher: ProjectsFetcher = (url, init) =>
  fetch(url, {
    credentials: 'include',
    ...(init?.method ? { method: init.method } : {}),
    ...(init?.body !== undefined
      ? { headers: { 'content-type': 'application/json' }, body: init.body }
      : {}),
  });

async function request<T>(
  url: string,
  fetcher: ProjectsFetcher,
  init: { method?: string; body?: string } | undefined,
  parse: (raw: unknown) => T | null,
): Promise<ProjectsFetch<T>> {
  let res: FeedResponse;
  try {
    res = await fetcher(url, init);
  } catch {
    return { ok: false, reason: 'unreachable' };
  }
  if (res.status === 401) return { ok: false, reason: 'unauthenticated' };
  if (!res.ok) return { ok: false, reason: 'invalid' }; // 400/404/413/500 — честный отказ сервера
  let raw: unknown;
  try {
    raw = await res.json();
  } catch {
    return { ok: false, reason: 'invalid' };
  }
  const value = parse(raw);
  return value === null ? { ok: false, reason: 'invalid' } : { ok: true, value };
}

function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === 'object' && v !== null && !Array.isArray(v);
}

/** Fail-closed разбор ProjectMeta (контракт W22-001); мусор → null. */
export function parseProjectMeta(raw: unknown): ProjectMeta | null {
  if (!isRecord(raw)) return null;
  const { projectId, name, hasCustomRouter, createdAt, updatedAt } = raw;
  if (typeof projectId !== 'string' || projectId.trim() === '') return null;
  if (typeof name !== 'string' || name.trim() === '') return null;
  if (typeof hasCustomRouter !== 'boolean') return null;
  if (typeof createdAt !== 'number' || !Number.isFinite(createdAt) || createdAt < 0) return null;
  if (typeof updatedAt !== 'number' || !Number.isFinite(updatedAt) || updatedAt < 0) return null;
  return { projectId, name, hasCustomRouter, createdAt, updatedAt };
}

/** GET /projects → список мет; любой мусор в списке → 'invalid' (частичного импорта нет). */
export function listProjects(url = '/projects', fetcher: ProjectsFetcher = defaultProjectsFetcher): Promise<ProjectsFetch<ProjectMeta[]>> {
  return request(url, fetcher, undefined, (raw) => {
    if (!isRecord(raw) || !Array.isArray(raw.projects)) return null;
    const projects: ProjectMeta[] = [];
    for (const item of raw.projects) {
      const meta = parseProjectMeta(item);
      if (!meta) return null;
      projects.push(meta);
    }
    return projects;
  });
}

/** POST /projects {name} → мета созданного проекта. */
export function createProject(name: string, url = '/projects', fetcher: ProjectsFetcher = defaultProjectsFetcher): Promise<ProjectsFetch<ProjectMeta>> {
  return request(url, fetcher, { method: 'POST', body: JSON.stringify({ name }) }, (raw) => {
    if (!isRecord(raw) || raw.ok !== true) return null;
    return parseProjectMeta(raw.project);
  });
}

/** GET /projects/:id/graph → неизвестный граф (валидирует App через loadGraph). */
export function fetchProjectGraph(projectId: string, url = '/projects', fetcher: ProjectsFetcher = defaultProjectsFetcher): Promise<ProjectsFetch<unknown>> {
  const path = `${url}/${encodeURIComponent(projectId)}/graph`;
  return request(path, fetcher, undefined, (raw) => {
    if (!isRecord(raw) || typeof raw.projectId !== 'string') return null;
    return raw.graph === undefined ? null : raw.graph;
  });
}

/** Клиентская валидация имени (UX; сервер перепроверяет): непустая строка ≤ 120. */
export function validateProjectName(name: string): string | null {
  if (typeof name !== 'string' || name.trim() === '') return 'Имя проекта: непустая строка';
  if (name.trim().length > 120) return 'Имя проекта: не длиннее 120 символов';
  return null;
}
