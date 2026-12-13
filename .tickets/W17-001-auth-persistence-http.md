---
{
  "id": "W17-001",
  "wave_id": "W17",
  "priority": "P1",
  "status": "DONE",
  "requires": [],
  "tags": [
    "auth",
    "persistence",
    "http",
    "tech-debt"
  ],
  "target_files": [
    {
      "path": "orchestrator/src/auth/persist.ts",
      "action": "CREATE"
    },
    {
      "path": "orchestrator/src/auth/persist.test.ts",
      "action": "CREATE"
    },
    {
      "path": "orchestrator/src/auth/server.ts",
      "action": "CREATE"
    },
    {
      "path": "orchestrator/src/auth/server.test.ts",
      "action": "CREATE"
    },
    {
      "path": "orchestrator/src/auth/main.ts",
      "action": "CREATE"
    },
    {
      "path": "orchestrator/src/auth/users.ts",
      "action": "MODIFY"
    },
    {
      "path": "orchestrator/src/auth/session.ts",
      "action": "MODIFY"
    },
    {
      "path": "orchestrator/package.json",
      "action": "MODIFY"
    },
    {
      "path": ".gitignore",
      "action": "MODIFY"
    }
  ],
  "forbidden_files": [
    "orchestrator/src/sessions/**",
    "client/**",
    "workers/**",
    ".gates/**",
    "marketing/**",
    "docs/**"
  ],
  "context_refs": [
    "docs/limitations.md",
    "orchestrator/src/auth/users.ts",
    "orchestrator/src/auth/session.ts",
    "workers/design-worker/src/server.ts"
  ],
  "acceptance_criteria": [
    "Персистентность: JSON-файлы users/sessions, атомарная запись tmp+fsync+rename; перезапуск хранилища сохраняет пользователей и сессии; повреждённый файл → PERSIST_LOAD_FAILED с путём (fail-closed, частичного состояния нет); отсутствующий файл → пустое хранилище",
    "Пароли на диск не попадают: в файле только scrypt-хеш — проверено тестом по содержимому файла",
    "Просроченные сессии при загрузке отбрасываются (детерминированно, с записью файла)",
    "HTTP-сервис startAuthServer (node:http, без runtime-зависимостей): GET /health; POST /auth/register → 201 + Set-Cookie (дубликат → 409, слабый ввод → 400 с полями); POST /auth/login → 200 + Set-Cookie / 401; POST /auth/logout → идемпотентный 200 + клир cookie (серверная инвалидация); GET /auth/me → 200 {id,email} / 401",
    "Cookie-контракт из session.ts: HttpOnly + SameSite=Lax + Path=/ + Max-Age (+Secure опционально); чтение через parseSessionCookie",
    "Семантика design/gtm-сервисов: невалидный JSON → 400 INVALID_JSON, тело > 1 MiB → 413, неизвестный путь → 404, неверный метод → 405",
    "main.ts: PORT=8783 / HOST=0.0.0.0 из окружения, каталог данных STAPEL_AUTH_DIR (по умолчанию .data/auth); .data/ добавлен в .gitignore",
    "In-memory поведение по умолчанию сохранено: существующие auth.test.ts 8/8 зелёные без изменений; users.ts/session.ts расширяются аддитивно (seed + onChange + records)",
    "orchestrator/package.json: скрипты start:auth (tsx src/auth/main.ts) и test (tsx --test по glob src/**/*.test.ts)",
    "tsc оркестратора чистый; полный suite оркестратора зелёный"
  ],
  "rollback_strategy": "git restore orchestrator/src/auth orchestrator/package.json .gitignore && rm -rf .data",
  "budget": {
    "max_tokens": 24000,
    "max_cost_usd": 0.3,
    "max_attempts": 3
  },
  "human_approval": false,
  "model_role": "coder",
  "agent_report": {
    "summary": "DONE: персистентность auth (JSON-файлы, атомарная запись tmp+fsync+rename, fail-closed загрузка PERSIST_LOAD_FAILED) + HTTP-роуты startAuthServer (register 201/409/400, login 200/401, logout идемпотентный с серверной инвалидацией, me 200/401; cookie HttpOnly+SameSite=Lax; 413/400/404/405). UserStore/SessionStore расширены аддитивно (seed/onChange/records) — in-memory дефолт сохранён. Amendment (раскрыт): в скрипты package.json добавлен также start:sessions (указывает на main.ts наряда W17-002) и test (tsx --test по glob).",
    "commands_run": [
      "npx tsc --noEmit (orchestrator) — чисто",
      "npx tsx --test src/*/*.test.ts — 247/247 с MLOG_BIN (229 pass / 18 skip без бинаря); persist.test 11/11, server.test 12/12, auth.test 8/8 без изменений",
      "интеграционный smoke: POST /auth/register → 201 + cookie (HttpOnly; SameSite=Lax); GET /auth/me → 200; POST /auth/logout → 200; GET /auth/me → 401",
      "проверка файла users.json: только scrypt$16384$8$1$… хеш, plaintext пароля отсутствует"
    ]
  }
}
---

# Наряд W17-001: персистентность auth + HTTP-роуты

## Контекст
limitations #12: UserStore/SessionStore in-memory — перезапуск процесса теряет
пользователей и сессии; HTTP-роуты auth не реализованы (доменные модули +
cookie-контракт есть). Волна W17 (техдолг) выбрана владельцем 2026-12-13.

## Границы
- Клиентская сторона (AuthGate UI) — НЕ этот наряд (отдельный, limitations #13).
- Продакшн-закалка (TLS-терминация, rate-limit, подтверждение email) — НЕ этот наряд.
- Стиль HTTP-сервиса — как design-worker/server.ts (W15-002): node:http,
  детерминированные коды, лимит тела 1 MiB.
