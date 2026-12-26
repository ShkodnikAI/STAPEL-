/**
 * HTTP-сервис реестра проектов (L2, W22-001). Тонкая обёртка node:http;
 * runtime-зависимостей нет. GET /health открыт; прочие роуты требуют валидную
 * cookie-сессию stapel_sid (SessionStore W17-001 через sessionStoreAuth фида —
 * auth-код не меняется): без сессии → 401 UNAUTHENTICATED.
 * Роуты: GET /projects → {projects: ProjectMeta[]}; POST /projects {name, graph?}
 * → 201 {ok, project}; GET /projects/:id → {project}; GET /projects/:id/graph →
 * {projectId, graph}. Чужой/несуществующий проект → 404 PROJECT_NOT_FOUND
 * (без утечки факта существования). Коды: PROJECTS_INVALID_INPUT → 400,
 * PROJECTS_PERSIST_LOAD_FAILED / PROJECTS_PERSIST_SAVE_FAILED → 500 с путём
 * (fail-closed/fail-loud, семантика фида); невалидный JSON → 400, тело > 1 MiB
 * → 413, неизвестный путь → 404, неверный метод → 405.
 */
import { createServer, type IncomingMessage, type ServerResponse } from 'node:http';
import type { AddressInfo } from 'node:net';
import {
  ProjectRegistry, ProjectInputError, ProjectNotFoundError,
  ProjectsPersistLoadError, ProjectsPersistSaveError, projectMeta,
} from './registry.ts';
import { sessionStoreAuth, type FeedAuth } from '../sessions/server.ts';

export { sessionStoreAuth, type FeedAuth };

export interface ProjectsServerOpts {
  auth: FeedAuth;
  registry: ProjectRegistry;
  port?: number;
  /** Конвенция preview.ts: 0.0.0.0; для тестов — 127.0.0.1. */
  host?: string;
}

export interface ProjectsServerHandle {
  port: number;
  close(): Promise<void>;
}

const MAX_BODY = 1_048_576; // 1 MiB

function send(res: ServerResponse, code: number, body: unknown): void {
  res.writeHead(code, { 'content-type': 'application/json; charset=utf-8' });
  res.end(JSON.stringify(body));
}

/** Тело читается до конца (drain), но свыше лимита не накапливается → 413. */
function readBody(req: IncomingMessage): Promise<{ body: string; tooLarge: boolean }> {
  return new Promise((resolve, reject) => {
    let size = 0;
    let tooLarge = false;
    const chunks: Buffer[] = [];
    req.on('data', (d: Buffer) => {
      size += d.length;
      if (size > MAX_BODY) {
        tooLarge = true;
        chunks.length = 0;
      } else if (!tooLarge) {
        chunks.push(d);
      }
    });
    req.on('end', () => resolve({ body: Buffer.concat(chunks).toString('utf8'), tooLarge }));
    req.on('error', reject);
  });
}

/** Разбор пути /projects/:id[/graph]; null — не наш роут. */
export function parseProjectPath(pathname: string): { id: string; graph: boolean } | null {
  const m = /^\/projects\/([^/]+)(\/graph)?$/.exec(pathname);
  if (!m) return null;
  return { id: decodeURIComponent(m[1]), graph: m[2] === '/graph' };
}

export async function startProjectsServer(opts: ProjectsServerOpts): Promise<ProjectsServerHandle> {
  const { auth, registry } = opts;

  const server = createServer(async (req, res) => {
    try {
      const url = new URL(req.url ?? '/', 'http://localhost');
      const path = url.pathname;
      if (path === '/health') {
        if (req.method !== 'GET') return send(res, 405, { error: 'METHOD_NOT_ALLOWED' });
        return send(res, 200, { status: 'ok', service: 'projects' });
      }
      const ownerId = auth.resolveUser(req);
      if (!ownerId) return send(res, 401, { error: 'UNAUTHENTICATED' });

      if (path === '/projects') {
        if (req.method === 'GET') {
          try {
            return send(res, 200, { projects: registry.list(ownerId) });
          } catch (e) {
            if (e instanceof ProjectsPersistLoadError) return send(res, 500, { error: e.code, path: e.path });
            throw e;
          }
        }
        if (req.method === 'POST') {
          const { body, tooLarge } = await readBody(req);
          if (tooLarge) return send(res, 413, { error: 'BODY_TOO_LARGE' });
          let input: unknown;
          try {
            input = JSON.parse(body);
          } catch {
            return send(res, 400, { error: 'INVALID_JSON' });
          }
          try {
            const record = registry.create(ownerId, (input ?? {}) as { name?: unknown; graph?: unknown });
            return send(res, 201, { ok: true, project: projectMeta(record) });
          } catch (e) {
            if (e instanceof ProjectInputError) return send(res, 400, { error: e.code, reasons: e.reasons });
            if (e instanceof ProjectsPersistSaveError) return send(res, 500, { error: e.code, path: e.path });
            throw e;
          }
        }
        return send(res, 405, { error: 'METHOD_NOT_ALLOWED' });
      }

      const target = parseProjectPath(path);
      if (target) {
        if (req.method !== 'GET') return send(res, 405, { error: 'METHOD_NOT_ALLOWED' });
        try {
          if (target.graph) {
            return send(res, 200, { projectId: target.id, graph: registry.graphOf(ownerId, target.id) });
          }
          const project = registry.get(ownerId, target.id);
          if (!project) throw new ProjectNotFoundError(target.id);
          return send(res, 200, { project: projectMeta(project) });
        } catch (e) {
          if (e instanceof ProjectNotFoundError) return send(res, 404, { error: e.code, projectId: e.projectId });
          if (e instanceof ProjectsPersistLoadError) return send(res, 500, { error: e.code, path: e.path });
          throw e;
        }
      }
      return send(res, 404, { error: 'NOT_FOUND' });
    } catch {
      return send(res, 500, { error: 'INTERNAL' });
    }
  });
  await new Promise<void>((r) => server.listen(opts.port ?? 0, opts.host ?? '0.0.0.0', r));
  const actual = (server.address() as AddressInfo).port;
  return {
    port: actual,
    close: () => new Promise<void>((r) => server.close(() => r())),
  };
}
