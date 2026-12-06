---
{
  "id": "W01-004",
  "wave_id": "W01_M1",
  "priority": "P0",
  "status": "DONE",
  "requires": ["W01-001"],
  "tags": ["schemas", "contracts"],
  "target_files": [
    { "path": "orchestrator/src/schemas/validator.ts", "action": "CREATE" },
    { "path": "orchestrator/src/schemas/validator.test.ts", "action": "CREATE" },
    { "path": "orchestrator/package.json", "action": "MODIFY" },
    { "path": "orchestrator/package-lock.json", "action": "CREATE" }
  ],
  "forbidden_files": ["workers/billing-worker/**", "client/src/schemas/**"],
  "context_refs": ["client/src/schemas/ticket-v1.json", "client/src/schemas/machine-graph-v1.json"],
  "acceptance_criteria": [
    "Наряд с id 'M-02' отклоняется с SCHEMA_VALIDATION_FAILED",
    "Граф с неизвестным type узла отклоняется",
    "Валидные примеры из ТЗ (Раздел 1.3) проходят",
    "Негативные тесты: отсутствующий budget, лишнее поле, max_attempts > 5"
  ],
  "rollback_strategy": "git restore orchestrator/src/schemas orchestrator/package.json orchestrator/package-lock.json",
  "budget": { "max_tokens": 6000, "max_cost_usd": 0.08, "max_attempts": 3 },
  "human_approval": false,
  "model_role": "coder",
  "agent_report": {
    "summary": "validator.ts: подмножество draft-07 (type/const/enum/pattern/minimum/maximum/required/additionalProperties/items/minItems), ошибка SCHEMA_VALIDATION_FAILED. 7 тестов node:test через tsx — все зелёные, включая негативные (M-02, budget, лишнее поле, max_attempts>5, неизвестный type узла). devDeps typescript+tsx добавлены по открытому amendment; lock-файл закоммичен, ML-пакетов 0.",
    "commands_run": [
      "npm install --save-dev typescript tsx (orchestrator)",
      "npx tsx --test src/schemas/validator.test.ts — 7/7 pass",
      "node: скан lock-файла на ML-пакеты — 0",
      "bash .gates/01_syntax_check.sh",
      "bash .gates/05_docs_links.sh"
    ],
    "needs_info_questions": []
  }
}
---

# Наряд W01-004: валидатор JSON-схем

## Цель
Валидатор контрактов (граф машины, наряд) на стороне оркестратора.

## Amendment (2026-12-06, planner, ДО старта, открыто)
В target_files добавлены orchestrator/package.json (MODIFY) и
orchestrator/package-lock.json (CREATE). Обоснование: Node 20 не исполняет
TypeScript без зависимостей; devDependencies typescript + tsx нужны для
прогона тестов (node:test). Зависимости не ML, запрет оркестратора не нарушен.
Lock-файл коммитится как артефакт проверки «нет ML-пакетов».

## Правила
- Менять только target_files; выход за них — отклонение наряда до мержа.
- Не хватает данных — STOP + NEEDS_INFO, не импровизация.
- Завершение — status REVIEW + отчёт.

## Отчёт
agent_report: null (заполняется при REVIEW/DONE).
