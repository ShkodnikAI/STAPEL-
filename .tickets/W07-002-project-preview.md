---
{
  "id": "W07-002",
  "wave_id": "W07_M6",
  "priority": "P0",
  "status": "DONE",
  "requires": ["W07-001"],
  "tags": ["preview", "sandbox"],
  "target_files": [
    { "path": "orchestrator/src/sandbox/preview.ts", "action": "CREATE" },
    { "path": "orchestrator/src/sandbox/preview.test.ts", "action": "CREATE" }
  ],
  "forbidden_files": ["workers/billing-worker/**", "client/**"],
  "context_refs": ["PROJECT_BRIEF.md", "orchestrator/src/sandbox/mlog-sandbox.ts"],
  "acceptance_criteria": [
    "startPreview(root): статический сервер 0.0.0.0, index.html для каталогов, content-type по расширению",
    "Traversal за пределы root (в т.ч. encoded) → 403 FORBIDDEN_PATH; отсутствующее → 404",
    "close() освобождает порт; тесты против реального сервера на loopback"
  ],
  "rollback_strategy": "git restore orchestrator/src/sandbox/preview.ts orchestrator/src/sandbox/preview.test.ts",
  "budget": { "max_tokens": 6000, "max_cost_usd": 0.08, "max_attempts": 3 },
  "human_approval": false,
  "model_role": "coder",
  "agent_report": {
    "summary": "startPreview: статический сервер 0.0.0.0, index.html для каталогов, content-type по расширению; traversal (raw и encoded) → 403 FORBIDDEN_PATH; 404; close освобождает порт. 4 теста против реального сервера + tsc. Найденное при проверке раскрыто: WHATWG URL нормализовал dot-сегменты до guard (raw ../ давал 404 вместо 403) — путь берётся сырым из req.url и декодируется вручную; фикс до коммита, pipefail остановил первый красный прогон. Не зависит от MX-доработок.",
    "commands_run": [
      "npx tsx --test src/sandbox/preview.test.ts — 3/4 (красный traversal, цепочка остановлена pipefail)",
      "npx tsx --test src/sandbox/preview.test.ts — 4/4 pass после фикса",
      "npx tsc --noEmit -p orchestrator — OK"
    ],
    "needs_info_questions": []
  }
}
---

# Наряд W07-002: превью сгенерированных проектов

## Цель
M6 (превью): проект, собранный фабрикой, показывается владельцу локальным статическим
сервером с guard путей. Превью холста (vite, M2) остаётся отдельным.

## Зависимости
Нет новых npm: node-stdlib (http, fs).

## Отчёт
agent_report: null (заполняется при REVIEW/DONE).
