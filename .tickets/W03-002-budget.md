---
{
  "id": "W03-002",
  "wave_id": "W03_M3",
  "priority": "P0",
  "status": "DONE",
  "requires": ["W03-001"],
  "tags": ["budget", "observability"],
  "target_files": [
    { "path": "orchestrator/src/budget/ledger.ts", "action": "CREATE" },
    { "path": "orchestrator/src/budget/prices.json", "action": "CREATE" },
    { "path": "orchestrator/src/budget/budget.test.ts", "action": "CREATE" }
  ],
  "forbidden_files": ["workers/billing-worker/**", "orchestrator/src/auth/**"],
  "context_refs": ["PROJECT_BRIEF.md", "docs/PROJECT_CHARTER.md"],
  "acceptance_criteria": [
    "Учёт на наряд/волну/проект: input/output токены, стоимость, число попыток",
    "Стоимость считается по таблице цен; локальные модели — 0; неизвестная модель — default",
    "Budget Guard: превышение max_tokens / max_cost_usd / max_attempts → exceeded с причиной (пауза + эскалация)",
    "В пределах лимитов — exceeded false"
  ],
  "rollback_strategy": "git restore orchestrator/src/budget",
  "budget": { "max_tokens": 6000, "max_cost_usd": 0.08, "max_attempts": 3 },
  "human_approval": false,
  "model_role": "coder",
  "agent_report": {
    "summary": "BudgetLedger: учёт input/output токенов, стоимости, попыток на наряд/волну/проект; costFor по prices.json (локальные 0, неизвестная модель — default). BudgetGuard: max_tokens/max_cost_usd/max_attempts → exceeded с причиной (пауза+эскалация). 6 тестов — зелёные. prices.json — конфигурация-заглушка (_note), реальные тарифы — решение владельца.",
    "commands_run": [
      "npx tsx --test src/budget/budget.test.ts — 6/6 pass"
    ],
    "needs_info_questions": []
  }
}
---

# Наряд W03-002: учёт бюджета и Budget Guard

## Цель
Наблюдаемость и анти-героизм (ТЗ §13): ledger попыток + guard лимитов наряда.

## Честно
prices.json — конфигурация-заглушка с иллюстративными ценами (поле _note);
реальные тарифы подтверждает владелец отдельным решением. Локальные модели — 0.

## Зависимости
Нет новых: node-stdlib + импорт types router (внутри L2).

## Отчёт
agent_report: null (заполняется при REVIEW/DONE).
