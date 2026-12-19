/**
 * Entry HTTP-сервиса design-worker (W15-002): npm start.
 * PORT (по умолчанию 8781) и HOST (по умолчанию 0.0.0.0) — из окружения.
 */
import { startDesignServer } from './server.ts';

const port = Number(process.env.PORT ?? 8781);
const host = process.env.HOST ?? '0.0.0.0';
const handle = await startDesignServer({ port, host });
console.log(`design-worker HTTP: http://${host}:${handle.port} (GET /health, POST /normalize, POST /adapt)`);
