---
{
  "id": "W19-003",
  "wave_id": "W19",
  "priority": "P2",
  "status": "DONE",
  "requires": [],
  "tags": [
    "schemas",
    "validator",
    "dedup"
  ],
  "target_files": [
    {
      "path": "packages/validator/**",
      "action": "CREATE"
    },
    {
      "path": "client/src/schemas/validator.ts",
      "action": "MODIFY"
    },
    {
      "path": "orchestrator/src/schemas/validator.ts",
      "action": "MODIFY"
    },
    {
      "path": "orchestrator/src/schemas/validator.test.ts",
      "action": "MODIFY"
    },
    {
      "path": "client/src/schemas/validator.test.ts",
      "action": "CREATE"
    }
  ],
  "forbidden_files": [
    "client/src/schemas/machine-graph-v1.json",
    "client/src/schemas/ticket-v1.json",
    "orchestrator/src/auth/**",
    "orchestrator/src/sessions/**",
    "workers/**",
    ".gates/**",
    "docs/**",
    "marketing/**"
  ],
  "context_refs": [
    "client/src/schemas/validator.ts",
    "orchestrator/src/schemas/validator.ts",
    "client/src/schemas/ticket-v1.json",
    "docs/limitations.md"
  ],
  "acceptance_criteria": [
    "Единая реализация валидатора: пакет без runtime-зависимостей и без сборки (подключается как исходник; размещение по Разделу 5 ТЗ — уровни L1/L2 не смешиваются)",
    "client и orchestrator используют общую реализацию через тонкие локальные обёртки; публичные API обёрток не ломаются",
    "Поведение валидации не меняется: существующие тесты зелёные без ослабления (orchestrator 7/7; клиентские проверки — в client/src/schemas/validator.test.ts)",
    "Схемы machine-graph-v1 / ticket-v1 не меняются; lock-файлы не тянут ML-пакетов; tsc client и orchestrator чистый"
  ],
  "rollback_strategy": "git restore client/src/schemas/validator.ts orchestrator/src/schemas/validator.ts orchestrator/src/schemas/validator.test.ts && git clean -fd packages/validator client/src/schemas/validator.test.ts",
  "budget": {
    "max_tokens": 20000,
    "max_cost_usd": 0.25,
    "max_attempts": 3
  },
  "human_approval": false,
  "model_role": "coder",
  "agent_report": {
    "summary": "Дубль валидатора устранён: единая реализация в packages/validator/src/validator.ts (без runtime-зависимостей и без сборки, подключается как исходник); client/src/schemas/validator.ts и orchestrator/src/schemas/validator.ts — тонкие обёртки с прежним публичным API (validate/assertValid/SchemaValidationError + типы ValidationIssue/Schema).",
    "changed_files": [
      "packages/validator/src/validator.ts",
      "packages/validator/README.md",
      "client/src/schemas/validator.ts",
      "client/src/schemas/validator.test.ts",
      "client/package.json",
      "orchestrator/src/schemas/validator.ts"
    ],
    "verification": "orchestrator suite 258 pass/0 fail/18 skip (validator.test.ts 7/7 без изменений); client suite 61 pass/0 fail (новый client/src/schemas/validator.test.ts, 4 теста); tsc client чистый; vite build ok; схемы ticket-v1/machine-graph-v1 и lock-файлы не менялись.",
    "notes": "Тело валидатора перенесено побайтово из пре-W19-003 orchestrator-реализации (поведение не менялось); уровни L1/L2 не смешиваются: обёртки — только реэкспорт общего пакета."
  }
}
---

## Контекст и DoD

Полный контекст, критерии приёмки, границы и бюджет — в issue #14
(<https://github.com/ShkodnikAI/STAPEL-/issues/14>); наряд исполнен по DoD без расширения объёма.

## Исполнение

Машиночитаемый отчёт — в frontmatter (`agent_report`): что сделано, чем проверено, примечания.
Статус DONE выставлен только после зелёных тестов и tsc (см. verification в отчёте).
