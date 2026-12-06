---
{
  "id": "W01-005",
  "wave_id": "W01_M1",
  "priority": "P0",
  "status": "PENDING",
  "requires": [
    "W01-004"
  ],
  "tags": [
    "gates",
    "ci"
  ],
  "target_files": [
    {
      "path": ".gates/01_syntax_check.sh",
      "action": "MODIFY"
    },
    {
      "path": "orchestrator/src/gate-runner/runner.ts",
      "action": "CREATE"
    }
  ],
  "forbidden_files": [
    "workers/billing-worker/**",
    "orchestrator/src/auth/**"
  ],
  "context_refs": [
    "PROJECT_BRIEF.md",
    ".gates/manifest.yaml"
  ],
  "acceptance_criteria": [
    "Runner исполняет манифест и пробрасывает exit codes гейтов",
    "Сломанный JSON в target_files → наряд FAILED, stderr возвращается агенту",
    "Число попыток ограничено budget.max_attempts, затем эскалация человеку"
  ],
  "rollback_strategy": "git restore .gates/01_syntax_check.sh orchestrator/src/gate-runner",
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

# Наряд W01-005: W01-005-first-gate

## Цель
Первый CI-гейт: runner манифеста + реальный синтаксический гейт.

## Правила
- Менять только target_files; выход за них — отклонение наряда до мержа.
- Не хватает данных — STOP + NEEDS_INFO, не импровизация.
- Завершение — status REVIEW + отчёт (что изменено, чем проверено, что осталось).

## Отчёт
agent_report: null (заполняется при REVIEW/DONE).
