---
{
  "id": "W02-002",
  "wave_id": "W02_M2",
  "priority": "P1",
  "status": "DONE",
  "requires": ["W02-001"],
  "tags": ["ui", "preview", "infra"],
  "target_files": [
    { "path": "client/vite.config.ts", "action": "CREATE" },
    { "path": "client/index.html", "action": "CREATE" },
    { "path": "client/src/main.tsx", "action": "CREATE" },
    { "path": "client/src/app.tsx", "action": "CREATE" },
    { "path": "client/src/vite-env.d.ts", "action": "CREATE" },
    { "path": "client/package.json", "action": "MODIFY" },
    { "path": "client/package-lock.json", "action": "MODIFY" }
  ],
  "forbidden_files": ["workers/billing-worker/**", "orchestrator/src/**"],
  "context_refs": ["docs/DESIGN_SPECS.md", "docs/machine-graph.json"],
  "acceptance_criteria": [
    "vite build собирается без ошибок",
    "dev-сервер слушает 0.0.0.0:5173 и принимает preview-host (allowedHosts), / отдаёт HTML с root и module-script",
    "App связывает холст и инспектор: сохранение config обновляет граф в состоянии; экспорт отдаёт JSON machine-graph-v1",
    "server-render App не падает (smoke)"
  ],
  "rollback_strategy": "git restore client/vite.config.ts client/index.html client/src/main.tsx client/src/app.tsx client/package.json client/package-lock.json",
  "budget": { "max_tokens": 6000, "max_cost_usd": 0.08, "max_attempts": 3 },
  "human_approval": false,
  "model_role": "coder",
  "agent_report": {
    "summary": "Точка входа PWA: index.html, main.tsx (стили reactflow), app.tsx (холст + инспектор + экспорт machine-graph-v1, палитра DESIGN_SPECS), vite.config (0.0.0.0:5173, allowedHosts, fs.allow до корня репо). vite build OK (292 kB js / 95 kB gzip). Dev-сервер поднят как живое превью: / 200 с root+module-script, трансформации main/app/MachineCanvas 200, docs/machine-graph.json через @fs 200, preview-host header 200. tsc --noEmit OK после vite-env.d.ts (amendment раскрыт). Браузерный рендер агентом не проверяется — limitations #15, визуальный контроль у владельца.",
    "commands_run": [
      "npm install --save-dev vite (client)",
      "npm run build — OK",
      "npx tsx -e: server-render App smoke — OK",
      "npx tsc --noEmit — OK (после vite-env.d.ts)",
      "npm run test — 10/10",
      "node fetch: / 200 root+module; /src/main.tsx, app.tsx, MachineCanvas.tsx 200; @fs docs graph 200; preview-host 200"
    ],
    "needs_info_questions": []
  }
}
---

# Наряд W02-002: живое превью холста

## Цель
Точка входа PWA-клиента и dev-превью для владельца: холст + инспектор + экспорт графа.

## Amendment (2026-12-06, planner, ДО старта, открыто)
devDependency vite в client. Обоснование: dev-сервер и сборка превью; не ML.
server.fs.allow расширяется до корня репозитория: единственный источник истины
графа — docs/machine-graph.json, клиент импортирует его без копии.
Дополнение amendment (по ходу, открыто): client/src/vite-env.d.ts (CREATE) —
типы vite/client для side-effect импорта CSS; найден tsc --noEmit (TS2882).

## Ограничение (честно)
Браузерный рендер агентом не проверяется (нет браузера в песочнице): evidence —
vite build, curl /, server-render smoke; визуальный контроль — у владельца в превью.

## Отчёт
agent_report: null (заполняется при REVIEW/DONE).
