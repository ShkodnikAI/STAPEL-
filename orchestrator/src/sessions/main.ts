/**
 * Entry HTTP-сервиса фида сессий (L2, W17-002): npm run start:sessions.
 * PORT (по умолчанию 8784) и HOST (по умолчанию 0.0.0.0) — из окружения.
 * Фид in-memory: перезапуск процесса очищает реестр (персистентность фида —
 * отдельный наряд, раскрыто в limitations).
 */
import { SessionFeed } from './feed.ts';
import { startSessionServer } from './server.ts';

const port = Number(process.env.PORT ?? 8784);
const host = process.env.HOST ?? '0.0.0.0';
const feed = new SessionFeed();
const handle = await startSessionServer({ feed, port, host });
console.log(`sessions HTTP: http://${host}:${handle.port} (GET /health, GET /sessions, GET /events?since=N, POST /sessions, POST /sessions/transition, POST /sessions/router-event)`);
