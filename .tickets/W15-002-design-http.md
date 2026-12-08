---
{
  "id": "W15-002",
  "wave_id": "W15",
  "priority": "P1",
  "status": "DONE",
  "requires": [],
  "tags": [
    "design",
    "http",
    "worker"
  ],
  "target_files": [
    {
      "path": "workers/design-worker/src/server.ts",
      "action": "CREATE"
    },
    {
      "path": "workers/design-worker/src/server.test.ts",
      "action": "CREATE"
    },
    {
      "path": "workers/design-worker/src/main.ts",
      "action": "CREATE"
    },
    {
      "path": "workers/design-worker/package.json",
      "action": "MODIFY"
    },
    {
      "path": "workers/design-worker/README.md",
      "action": "MODIFY"
    }
  ],
  "forbidden_files": [
    "workers/design-worker/src/design.ts",
    "workers/design-worker/src/design.test.ts",
    "workers/gtm-worker/**",
    "workers/autopsy-worker/**",
    "workers/docs-worker/**",
    "workers/billing-worker/**",
    "orchestrator/**",
    "client/**",
    ".gates/**",
    "docs/**"
  ],
  "context_refs": [
    "workers/design-worker/src/design.ts",
    "workers/design-worker/README.md",
    "orchestrator/src/sandbox/preview.ts",
    "docs/limitations.md"
  ],
  "acceptance_criteria": [
    "startDesignServer (node:http, без runtime-зависимостей): GET /health → 200; POST /normalize → normalizeDesign(body)",
    "Коды ответов детерминированы: OK → 200, REJECTED → 422, NEEDS_INFO → 400; невалидный JSON → 400 INVALID_JSON; тело > 1 MiB → 413; неизвестный путь → 404; неверный метод → 405",
    "main.ts — entry (npm start, PORT/HOST env; host по умолчанию 0.0.0.0 — конвенция preview.ts); design.ts не меняется",
    "server.test.ts: реальные HTTP-прогоны на порту 0 (health/OK/REJECTED/NEEDS_INFO/400/404/405/413); тесты добавлены в test script",
    "test/typecheck воркера зелёные; README описывает эндпоинты и коды"
  ],
  "rollback_strategy": "git restore workers/design-worker/package.json workers/design-worker/README.md && rm -f workers/design-worker/src/server.ts workers/design-worker/src/server.test.ts workers/design-worker/src/main.ts",
  "budget": {
    "max_tokens": 8000,
    "max_cost_usd": 0.1,
    "max_attempts": 3
  },
  "human_approval": false,
  "model_role": "coder",
  "agent_report": {
    "summary": "HTTP-сервис design-worker: startDesignServer (node:http, без runtime-зависимостей) — GET /health, POST /normalize (OK 200 / REJECTED 422 / NEEDS_INFO 400); лимит тела 1 MiB → 413, невалидный JSON → 400, 404/405; main.ts (npm start, PORT 8781/HOST 0.0.0.0). design.ts не тронут; README описывает эндпоинты.",
    "commands_run": [
      "npm --prefix workers/design-worker test (18/18, server 8/8)",
      "npx tsc --noEmit (design-worker, чистый)"
    ]
  }
}
---

# Наряд W15-002: HTTP-сервис design-worker (L3)

## Цель
Закрыть долг M10-001 (limitations #25): нормализатор доступен по HTTP.
Тонкая обёртка node:http над normalizeDesign; изоляция воркера сохраняется
(свои зависимости, чужие уровни не импортируются).

## Объём
workers/design-worker/src/server.* + main.ts + test script + README.
Адаптеры конкретных дизайн-движков — отдельные наряды (не здесь).
Параллельно с W15-001/003/004. Docs — W15-005.

## Отчёт
См. agent_report во frontmatter.
