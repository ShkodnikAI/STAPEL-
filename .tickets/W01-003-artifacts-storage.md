---
{
  "id": "W01-003",
  "wave_id": "W01_M1",
  "priority": "P0",
  "status": "PENDING",
  "requires": [
    "W01-001"
  ],
  "tags": [
    "artifacts",
    "docs"
  ],
  "target_files": [
    {
      "path": "orchestrator/src/artifacts/store.ts",
      "action": "CREATE"
    },
    {
      "path": "workers/docs-worker/src/scaffold.ts",
      "action": "CREATE"
    }
  ],
  "forbidden_files": [
    "workers/billing-worker/**",
    "orchestrator/src/auth/**"
  ],
  "context_refs": [
    "docs/PROJECT_CHARTER.md",
    "PROJECT_BRIEF.md"
  ],
  "acceptance_criteria": [
    "Создание проекта генерирует docs/ со скелетом и перекрёстными ссылками",
    "Гейт 05_docs_links зелёный на сгенерированном дереве",
    "Артефакты коммитятся в репозиторий пользователя, а не в БД"
  ],
  "rollback_strategy": "git restore orchestrator/src/artifacts workers/docs-worker/src",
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

# Наряд W01-003: W01-003-artifacts-storage

## Цель
Хранилище артефактов: репозиторий проекта как единый источник истины.

## Правила
- Менять только target_files; выход за них — отклонение наряда до мержа.
- Не хватает данных — STOP + NEEDS_INFO, не импровизация.
- Завершение — status REVIEW + отчёт (что изменено, чем проверено, что осталось).

## Отчёт
agent_report: null (заполняется при REVIEW/DONE).
