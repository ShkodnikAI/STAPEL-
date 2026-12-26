/**
 * Entry HTTP-сервиса реестра проектов (L2, W22-001): npm run start:projects.
 * PORT (по умолчанию 8785) и HOST (по умолчанию 0.0.0.0) — из окружения;
 * каталог данных STAPEL_PROJECTS_DIR (по умолчанию .data/projects, вне git).
 * Схема machine-graph-v1 и дефолтный граф читаются из репозитория (единственный
 * источник — client/src/schemas и docs/machine-graph.json, без копий).
 * Повреждённые файлы хранилища → PROJECTS_PERSIST_LOAD_FAILED (fail-closed).
 */
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { openPersistentSessionStore } from '../auth/persist.ts';
import { persistentProjectRegistry } from './registry.ts';
import { startProjectsServer, sessionStoreAuth } from './server.ts';

const repoRoot = join(dirname(fileURLToPath(import.meta.url)), '..', '..', '..');
const port = Number(process.env.PORT ?? 8785);
const host = process.env.HOST ?? '0.0.0.0';
const dir = process.env.STAPEL_PROJECTS_DIR ?? join('.data', 'projects');
const authDir = process.env.STAPEL_AUTH_DIR ?? join('.data', 'auth');

const graphSchema = JSON.parse(readFileSync(join(repoRoot, 'client/src/schemas/machine-graph-v1.json'), 'utf8'));
const defaultGraph = JSON.parse(readFileSync(join(repoRoot, 'docs/machine-graph.json'), 'utf8'));

const sessions = openPersistentSessionStore(join(authDir, 'sessions.json'));
const registry = persistentProjectRegistry(dir, { graphSchema, defaultGraph });
const handle = await startProjectsServer({ auth: sessionStoreAuth(sessions), registry, port, host });
console.log(`projects HTTP: http://${host}:${handle.port} (GET /health, GET|POST /projects, GET /projects/:id[/graph]); данные: ${dir}`);
