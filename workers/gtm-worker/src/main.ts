/**
 * Entry HTTP-сервиса gtm-worker (W15-003): npm start.
 * PORT (по умолчанию 8782) и HOST (по умолчанию 0.0.0.0) — из окружения.
 * exists wired к ФС с guard корня: traversal отклоняется, только файлы.
 * Корень — STAPEL_REPO_ROOT или репозиторий (../../.. от этого файла).
 */
import { existsSync, statSync } from 'node:fs';
import { join, resolve, sep } from 'node:path';
import { startGtmServer } from './server.ts';

const root = resolve(process.env.STAPEL_REPO_ROOT ?? join(import.meta.dirname, '..', '..', '..'));

const exists = (path: string): boolean => {
  if (typeof path !== 'string' || path === '' || path.split(/[\\/]/).includes('..')) return false;
  const target = resolve(root, path);
  if (target !== root && !target.startsWith(root + sep)) return false;
  try {
    return existsSync(target) && statSync(target).isFile();
  } catch {
    return false;
  }
};

const port = Number(process.env.PORT ?? 8782);
const host = process.env.HOST ?? '0.0.0.0';
const handle = await startGtmServer({ exists, port, host });
console.log(`gtm-worker HTTP: http://${host}:${handle.port} (GET /health, POST /build, POST /check); evidence root: ${root}`);
