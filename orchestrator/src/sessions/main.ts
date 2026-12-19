/**
 * Entry HTTP-сервиса фида сессий (L2, W17-002; W18-004: auth + персистентность):
 * npm run start:sessions. PORT (по умолчанию 8784) и HOST (по умолчанию 0.0.0.0)
 * — из окружения. Фид персональный: cookie stapel_sid проверяется через общий
 * с auth-сервером SessionStore (STAPEL_AUTH_DIR, по умолчанию .data/auth —
 * тот же каталог, что у npm run start:auth); без сессии → 401. Состояние фидов
 * — JSON по пользователям в STAPEL_FEED_DIR (по умолчанию .data/sessions, вне
 * git); seq монотонен после перезапуска. Повреждённые файлы → fail-closed:
 * PERSIST_LOAD_FAILED (auth) не стартует процесс; FEED_PERSIST_LOAD_FAILED
 * отдаётся 500 на запрос пользователя (путь в ответе).
 */
import { join } from 'node:path';
import { openPersistentSessionStore } from '../auth/persist.ts';
import { sessionStoreAuth, persistentUserFeeds, startSessionServer } from './server.ts';

const port = Number(process.env.PORT ?? 8784);
const host = process.env.HOST ?? '0.0.0.0';
const authDir = process.env.STAPEL_AUTH_DIR ?? join('.data', 'auth');
const feedDir = process.env.STAPEL_FEED_DIR ?? join('.data', 'sessions');
const sessions = openPersistentSessionStore(join(authDir, 'sessions.json'));
const handle = await startSessionServer({
  auth: sessionStoreAuth(sessions),
  users: persistentUserFeeds(feedDir),
  port,
  host,
});
console.log(`sessions HTTP: http://${host}:${handle.port} (GET /health; GET /sessions, GET /events?since=N, POST /sessions, POST /sessions/transition, POST /sessions/router-event — по cookie-сессии); фиды: ${feedDir}, auth: ${authDir}`);
