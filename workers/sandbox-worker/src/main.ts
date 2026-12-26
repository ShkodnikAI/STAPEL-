/**
 * Entry HTTP-сервиса sandbox-worker (L3, W23-002): npm start.
 * PORT (по умолчанию 8786) и HOST (по умолчанию 0.0.0.0) — из окружения;
 * MLOG_BIN — пин intake (scripts/fetch-mlog.sh); STAPEL_SANDBOX_DIR — корень
 * каталогов прогона (по умолчанию mkdtemp, вне git).
 */
import { startSandboxServer } from './server.ts';

const port = Number(process.env.PORT ?? 8786);
const host = process.env.HOST ?? '0.0.0.0';
const handle = await startSandboxServer({
  port,
  host,
  ...(process.env.STAPEL_SANDBOX_DIR ? { rootDir: process.env.STAPEL_SANDBOX_DIR } : {}),
});
console.log(`sandbox-worker HTTP: http://${host}:${handle.port} (GET /health, POST /run)`);
