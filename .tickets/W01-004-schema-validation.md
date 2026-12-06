---
{
  "id": "W01-004",
  "wave_id": "W01_M1",
  "priority": "P0",
  "status": "PENDING",
  "requires": [
    "W01-001"
  ],
  "tags": [
    "schemas",
    "contracts"
  ],
  "target_files": [
    {
      "path": "orchestrator/src/schemas/validator.ts",
      "action": "CREATE"
    },
    {
      "path": "orchestrator/src/schemas/validator.test.ts",
      "action": "CREATE"
    }
  ],
  "forbidden_files": [
    "workers/billing-worker/**",
    "client/src/schemas/**"
  ],
  "context_refs": [
    "client/src/schemas/ticket-v1.json",
    "client/src/schemas/machine-graph-v1.json"
  ],
  "acceptance_criteria": [
    "Наряд с id 'M-02' отклоняется с SCHEMA_VALIDATION_FAILED",
    "Граф с неизвестным type узла отклоняется",
    "Валидные примеры из ТЗ (Раздел 1.3) проходят"
  ],
  "rollback_strategy": "git restore orchestrator/src/schemas",
  "budget": {
    "max_tokens": 6000,
    "max_cost_usd": 0.08,
    "max_attempts": 3
  },
  "human_approval": false,
  "model_role": "coder",
  "agent_report": null
}
---

# Наряд W01-004: W01-004-schema-validation

## Цель
Валидатор JSON-схем контрактов (граф машины, наряд) на стороне оркестратора.

## Правила
- Менять только target_files; выход за них — отклонение наряда до мержа.
- Не хватает данных — STOP + NEEDS_INFO, не импровизация.
- Завершение — status REVIEW + отчёт (что изменено, чем проверено, что осталось).

## Отчёт
agent_report: null (заполняется при REVIEW/DONE).
