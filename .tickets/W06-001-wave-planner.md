---
{
  "id": "W06-001",
  "wave_id": "W06_M5",
  "priority": "P0",
  "status": "DONE",
  "requires": ["W03-002", "W05-002"],
  "tags": ["waves", "planner", "anti-heroism"],
  "target_files": [
    { "path": "orchestrator/src/waves/planner.ts", "action": "CREATE" },
    { "path": "orchestrator/src/waves/planner.test.ts", "action": "CREATE" }
  ],
  "forbidden_files": ["workers/billing-worker/**", "client/**"],
  "context_refs": ["PROJECT_BRIEF.md", "docs/METALOGOS_EXTENSIONS.md"],
  "acceptance_criteria": [
    "planWave: топологический порядок по requires внутри волны; цикл → WAVE_CYCLE loud",
    "Внешние requires не DONE → blocked REQUIRES_NOT_DONE; неизвестные → REQUIRES_UNKNOWN; DONE волны пропускаются",
    "Последовательный порядок (параллелизм запрещён до отдельного решения M9)",
    "budgetPrecheck: BudgetGuard до старта наряда (анти-героизм)",
    "Валидация wave-подмножества схемы наряда; полная ticket-v1 проверка остаётся за гейтами (граница уровней L1/L2)"
  ],
  "rollback_strategy": "git restore orchestrator/src/waves/planner.ts orchestrator/src/waves/planner.test.ts",
  "budget": { "max_tokens": 8000, "max_cost_usd": 0.10, "max_attempts": 3 },
  "human_approval": false,
  "model_role": "coder",
  "agent_report": {
    "summary": "planWave: топологический порядок по requires, WAVE_CYCLE loud, внешние requires не DONE → REQUIRES_NOT_DONE, неизвестные → REQUIRES_UNKNOWN, DONE пропускаются; последовательный порядок (параллелизм до M9 запрещён); budgetPrecheck через BudgetGuard до старта (анти-героизм); wave-подмножество схемы валидируется, полная ticket-v1 — за гейтами (граница L1/L2). 8 тестов + tsc. Не зависит от доработки платформы: адаптер до MX-003.",
    "commands_run": [
      "npx tsx --test src/waves/planner.test.ts — 8/8 pass (pipefail)",
      "npx tsc --noEmit -p orchestrator — OK"
    ],
    "needs_info_questions": []
  }
}
---

# Наряд W06-001: планировщик волн (DAG + анти-героизм)

## Цель
M5 без зависимости от доработки платформы (команда владельца): планировщик волн —
слой Стапеля поверх существующих BudgetGuard/validator; runtime-API в Metalogos —
MX-003 (задание владельцу), до него этот адаптер легитимен и помечен в аудите.

## Зависимости
Нет новых npm: node-stdlib + модули L2 (schemas/validator, budget/ledger).

## Отчёт
agent_report: null (заполняется при REVIEW/DONE).
