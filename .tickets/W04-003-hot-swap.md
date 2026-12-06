---
{
  "id": "W04-003",
  "wave_id": "W04_M4",
  "priority": "P0",
  "status": "DONE",
  "requires": ["W04-002", "W03-001", "W03-002"],
  "tags": ["memory", "hot-swap", "resilience"],
  "target_files": [
    { "path": "orchestrator/src/memory/hot-swap.ts", "action": "CREATE" },
    { "path": "orchestrator/src/memory/hot-swap.test.ts", "action": "CREATE" }
  ],
  "forbidden_files": ["workers/billing-worker/**", "orchestrator/src/auth/**"],
  "context_refs": ["PROJECT_BRIEF.md", "orchestrator/src/memory/markdown.ts", "orchestrator/src/router/router.ts"],
  "acceptance_criteria": [
    "FactorySession.step: router.execute → ledger.record → журнал + секция состояния → cursor++",
    "pause(): снимок state.json (cursor, контекст, totals) на диск",
    "swap(router) + resume(): курсор восстановлен, контекст и журнал не потеряны, ledger накапливается сквозь swap",
    "После swap шаг продолжается на новом провайдере; resume без снимка → NO_SNAPSHOT"
  ],
  "rollback_strategy": "git restore orchestrator/src/memory/hot-swap.ts orchestrator/src/memory/hot-swap.test.ts",
  "budget": { "max_tokens": 6000, "max_cost_usd": 0.08, "max_attempts": 3 },
  "human_approval": false,
  "model_role": "coder",
  "agent_report": {
    "summary": "FactorySession: step = router.execute → ledger.record → журнал + секция состояния → cursor++; pause() пишет state.json (cursor/контекст/totals); swap(router)+resume() восстанавливает курсор, контекст и журнал целы, ledger сквозной; после swap задача продолжается на новом провайдере (в т.ч. через fallback отказавшего старого); resume без снимка → NO_SNAPSHOT. 4 теста; весь orchestrator 57/57, tsc чистый. Волна M4 закрыта (3/3).",
    "commands_run": [
      "npx tsx --test src/memory/hot-swap.test.ts — 4/4 pass",
      "npx tsc --noEmit -p orchestrator — OK",
      "полный прогон orchestrator: 57/57 pass"
    ],
    "needs_info_questions": []
  }
}
---

# Наряд W04-003: hot-swap провайдера без потери состояния

## Цель
ТЗ строка 197: пауза → смена модели/памяти/песочницы → продолжение с того же
места. Связка router + ledger + MarkdownMemory в сессию фабрики.

## Зависимости
Нет новых: node-stdlib + модули L2 (router, budget, memory).

## Отчёт
agent_report: null (заполняется при REVIEW/DONE).
