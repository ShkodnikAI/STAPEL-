---
{
  "id": "W17-003",
  "wave_id": "W17",
  "priority": "P1",
  "status": "DONE",
  "requires": [
    "W17-002"
  ],
  "tags": [
    "client",
    "feed",
    "attention",
    "tech-debt"
  ],
  "target_files": [
    {
      "path": "client/src/components/feed.ts",
      "action": "CREATE"
    },
    {
      "path": "client/src/components/feed.test.ts",
      "action": "CREATE"
    },
    {
      "path": "client/src/app.tsx",
      "action": "MODIFY"
    },
    {
      "path": "client/vite.config.ts",
      "action": "MODIFY"
    },
    {
      "path": "client/package.json",
      "action": "MODIFY"
    }
  ],
  "forbidden_files": [
    "orchestrator/**",
    "workers/**",
    ".gates/**",
    "marketing/**",
    "client/src/components/attention.ts",
    "client/src/components/session-store.ts"
  ],
  "context_refs": [
    "client/src/components/attention.ts",
    "client/src/components/session-store.ts",
    "orchestrator/src/sessions/feed.ts",
    "docs/DESIGN_SPECS.md"
  ],
  "acceptance_criteria": [
    "feed.ts — чистая логика без runtime-зависимостей, транспорт инъектируется: pollFeed(url, fetcher) → {ok:true, snapshot} | {ok:false, reason:'unreachable'|'invalid'}; сетевая ошибка и не-JSON не роняют App",
    "parseFeedSnapshot fail-closed: объект {sessions: [...], seq: number}, валидация сессий переиспользует parseSessions (частичного импорта нет); любая ошибка → errors, snapshot null",
    "mergeFeedSessions(local, feed): фид авторитетен для state; локальный 'read' не перезаписывается фидовым 'unread' (overlay прочтения); локальные-only сессии сохраняются; вход не мутируется; выход детерминирован (фид-порядок, затем локальные-only по id)",
    "app.tsx: опрос VITE_FEED_URL (по умолчанию относительный /api/sessions) каждые 5 секунд только в браузере; индикатор «фид: live/off» в палитре DESIGN_SPECS (steel/brass); AttentionQueue получает mergeFeedSessions; открытие фидовой сессии создаёт локальный read-overlay; в localStorage сохраняется только локальное состояние (saveSessions не меняется)",
    "vite.config.ts: dev-proxy /api → ORCH_SESSIONS_URL (по умолчанию http://127.0.0.1:8784) c rewrite префикса — браузер ходит только относительными URL (preview-среда)",
    "attention.ts и session-store.ts НЕ тронуты; их тесты зелёные без изменений; feed.test.ts добавлен в npm test; client tsc чистый; client suite зелёный"
  ],
  "rollback_strategy": "git restore client/src/app.tsx client/vite.config.ts client/package.json && git clean -fd client/src/components/feed.ts client/src/components/feed.test.ts",
  "budget": {
    "max_tokens": 20000,
    "max_cost_usd": 0.25,
    "max_attempts": 3
  },
  "human_approval": false,
  "model_role": "coder",
  "agent_report": {
    "summary": "DONE: client feed.ts — pollFeed (транспорт инъектируется; сеть/не-200 → unreachable, мусор → invalid), parseFeedSnapshot (fail-closed, переиспользует parseSessions), mergeFeedSessions (фид авторитетен; локальный read — overlay против фидового unread; локальные-only сохраняются; вход не мутируется). app.tsx: опрос VITE_FEED_URL (дефолт /api/sessions) каждые 5 секунд, индикатор «фид: live/off» (палитра DESIGN_SPECS), AttentionQueue на слитом списке, read-overlay при открытии фидовой сессии, localStorage — только локальное состояние. vite dev-proxy /api → ORCH_SESSIONS_URL (127.0.0.1:8784) с rewrite. attention.ts/session-store.ts не тронуты.",
    "commands_run": [
      "npm test (client) — 39/39 (feed.test 8/8 новых)",
      "npx tsc --noEmit (client) — чисто",
      "npx vite build — зелёный (dist/assets/index-*.js 299.75 kB)"
    ]
  }
}
---

# Наряд W17-003: живой фид сессий в App (L1)

## Контекст
limitations #28: интеграция AttentionQueue в app.tsx выполнена, но живой фид
состояния сессий от оркестратора НЕ подключён — данные локальные/импортированные.
Контракт фида задаёт W17-002 (GET /sessions {sessions, seq}).

## Границы
- SSE/long-polling не вводятся — опрос раз в 5 секунд (детерминированно, тестируемо).
- Браузерный рендер агентом не проверяется (limitations #15) — проверяются
  чистая логика (feed.test), tsc и сборка vite.
- AuthGate-подключение фида (сессии конкретного пользователя) — отдельный наряд:
  фид v1 глобальный, без разделения по пользователям (раскрывается в limitations).
