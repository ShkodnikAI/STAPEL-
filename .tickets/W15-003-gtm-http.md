---
{
  "id": "W15-003",
  "wave_id": "W15",
  "priority": "P1",
  "status": "DONE",
  "requires": [],
  "tags": [
    "gtm",
    "http",
    "worker"
  ],
  "target_files": [
    {
      "path": "workers/gtm-worker/src/server.ts",
      "action": "CREATE"
    },
    {
      "path": "workers/gtm-worker/src/server.test.ts",
      "action": "CREATE"
    },
    {
      "path": "workers/gtm-worker/src/main.ts",
      "action": "CREATE"
    },
    {
      "path": "workers/gtm-worker/package.json",
      "action": "MODIFY"
    },
    {
      "path": "workers/gtm-worker/README.md",
      "action": "MODIFY"
    }
  ],
  "forbidden_files": [
    "workers/gtm-worker/src/gtm.ts",
    "workers/gtm-worker/src/gtm.test.ts",
    "workers/design-worker/**",
    "workers/autopsy-worker/**",
    "workers/docs-worker/**",
    "workers/billing-worker/**",
    "orchestrator/**",
    "client/**",
    ".gates/**",
    "docs/**",
    "marketing/**"
  ],
  "context_refs": [
    "workers/gtm-worker/src/gtm.ts",
    "workers/gtm-worker/README.md",
    "orchestrator/src/sandbox/preview.ts",
    "docs/limitations.md"
  ],
  "acceptance_criteria": [
    "startGtmServer (node:http, без runtime-зависимостей): GET /health → 200; POST /build → buildGtm(body, { exists }); POST /check → checkHonesty(markdown, claims)",
    "exists инъектируется (изоляция воркера от прямой ФС сохраняется); main.ts wires exists к ФС с guard корня (traversal отклоняется, только файлы)",
    "Коды ответов детерминированы: OK → 200, REJECTED → 422, NEEDS_INFO → 400; /check → 200 { violations } при валидном входе, невалидная форма → 400; невалидный JSON → 400; тело > 1 MiB → 413; 404/405 как у design-сервиса",
    "server.test.ts: реальные HTTP-прогоны на порту 0 с инъектированным exists (build OK/REJECTED/NEEDS_INFO, check, health, 400/404/405); тесты добавлены в test script",
    "gtm.ts не меняется; test/typecheck воркера зелёные; README описывает эндпоинты и коды"
  ],
  "rollback_strategy": "git restore workers/gtm-worker/package.json workers/gtm-worker/README.md && rm -f workers/gtm-worker/src/server.ts workers/gtm-worker/src/server.test.ts workers/gtm-worker/src/main.ts",
  "budget": {
    "max_tokens": 8000,
    "max_cost_usd": 0.1,
    "max_attempts": 3
  },
  "human_approval": false,
  "model_role": "coder",
  "agent_report": {
    "summary": "HTTP-сервис gtm-worker: startGtmServer — GET /health, POST /build (OK 200 / REJECTED 422 / NEEDS_INFO 400), POST /check (200 { violations }, невалидная форма → 400 INVALID_INPUT); exists инъектируется, main.ts — ФС с guard корня (traversal отклоняется); null-элемент claims → fail-closed NEEDS_INFO вместо 500; лимит 1 MiB, 400/404/405/413. gtm.ts не тронут.",
    "commands_run": [
      "npm --prefix workers/gtm-worker test (19/19, server 11/11)",
      "npx tsc --noEmit (gtm-worker, чистый)"
    ]
  }
}
---

# Наряд W15-003: HTTP-сервис gtm-worker (L3)

## Цель
Закрыть долг M10-002 (limitations #26): генератор лендинга и honesty-проверка
доступны по HTTP. Колбэк exists инъектируется; ФС-проводка только в main.ts
с guard корня. Запись файлов сервис НЕ делает — возвращает контент вызывающему.

## Объём
workers/gtm-worker/src/server.* + main.ts + test script + README.
Параллельно с W15-001/002/004. Docs — W15-005.

## Отчёт
См. agent_report во frontmatter.
