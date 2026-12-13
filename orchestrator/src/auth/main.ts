/**
 * Entry HTTP-сервиса auth (L2, W17-001): npm run start:auth.
 * PORT (по умолчанию 8783) и HOST (по умолчанию 0.0.0.0) — из окружения;
 * каталог данных STAPEL_AUTH_DIR (по умолчанию .data/auth, вне git).
 * Повреждённые файлы хранилища → PERSIST_LOAD_FAILED: процесс не стартует
 * с пустой базой (fail-closed).
 */
import { join } from 'node:path';
import { openPersistentUserStore, openPersistentSessionStore } from './persist.ts';
import { startAuthServer } from './server.ts';

const port = Number(process.env.PORT ?? 8783);
const host = process.env.HOST ?? '0.0.0.0';
const dir = process.env.STAPEL_AUTH_DIR ?? join('.data', 'auth');
const users = openPersistentUserStore(join(dir, 'users.json'));
const sessions = openPersistentSessionStore(join(dir, 'sessions.json'));
const handle = await startAuthServer({ users, sessions, port, host, secureCookies: process.env.STAPEL_SECURE_COOKIES === '1' });
console.log(`auth HTTP: http://${host}:${handle.port} (GET /health, POST /auth/register|login|logout, GET /auth/me); данные: ${dir}`);
