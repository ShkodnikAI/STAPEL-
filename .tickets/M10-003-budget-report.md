---
{
  "id": "M10-003",
  "wave_id": "M10",
  "priority": "P1",
  "status": "DONE",
  "requires": [],
  "tags": [
    "budget",
    "analytics"
  ],
  "target_files": [
    {
      "path": "orchestrator/src/budget/report.ts",
      "action": "CREATE"
    },
    {
      "path": "orchestrator/src/budget/report.test.ts",
      "action": "CREATE"
    }
  ],
  "forbidden_files": [
    "orchestrator/src/budget/ledger.ts",
    "workers/**",
    "client/**",
    ".gates/**",
    "src/billing/**"
  ],
  "context_refs": [
    "orchestrator/src/budget/ledger.ts",
    "docs/PROJECT_BRIEF.md"
  ],
  "acceptance_criteria": [
    "Отчёт по бюджету поверх BudgetLedger.all(): группировка по волнам/тикетам/моделям, суммы токенов/стоимости/попыток, доля от бюджета",
    "Флаги: превышение max_cost_usd/max_tokens/max_attempts по тикету; пустой ledger → пустой отчёт без ошибок",
    "Детерминированный вывод (сортировка), Markdown-рендер для docs/budget-report.md",
    "Тесты: группировки, флаги превышений, пустой ledger, детерминизм; suite зелёный, tsc чистый",
    "ledger.ts не меняется — только чтение через публичный API"
  ],
  "rollback_strategy": "git restore orchestrator/src/budget/report.ts orchestrator/src/budget/report.test.ts",
  "budget": {
    "max_tokens": 6000,
    "max_cost_usd": 0.08,
    "max_attempts": 3
  },
  "human_approval": false,
  "model_role": "coder",
  "agent_report": {
    "summary": "buildBudgetReport/renderBudgetMarkdown поверх BudgetLedger: группировки по волнам/тикетам/моделям, доли, флаги превышений (семантика BudgetGuard), детерминированный Markdown. ledger.ts не изменён.",
    "commands_run": [
      "npx tsx --test src/budget/report.test.ts (6/6)",
      "orchestrator suite 172/172",
      "npx tsc --noEmit (чистый)"
    ]
  }
}
---

# Наряд M10-003: аналитика/бюджет — отчёт по волнам/тикетам/моделям

## Цель
Расширенный бюджет-отчёт поверх BudgetLedger для приёмки MVP («бюджет показан»).

## Объём
Только orchestrator/src/budget/report.ts + тест. ledger.ts read-only.
Параллельно с M10-001/002/004. Docs — M10-006.

## Отчёт
См. agent_report во frontmatter.
