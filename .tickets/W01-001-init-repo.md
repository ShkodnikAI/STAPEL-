---
{
  "id": "W01-001",
  "wave_id": "W01_M1",
  "priority": "P0",
  "status": "PENDING",
  "requires": [],
  "tags": [
    "infra",
    "init"
  ],
  "target_files": [
    {
      "path": "docker-compose.yml",
      "action": "MODIFY"
    },
    {
      "path": "orchestrator/package.json",
      "action": "MODIFY"
    },
    {
      "path": "client/package.json",
      "action": "MODIFY"
    },
    {
      "path": "README.md",
      "action": "MODIFY"
    }
  ],
  "forbidden_files": [
    "workers/billing-worker/**",
    "orchestrator/src/auth/**"
  ],
  "context_refs": [
    "docs/PROJECT_CHARTER.md",
    "docs/ROADMAP.md",
    "PROJECT_BRIEF.md"
  ],
  "acceptance_criteria": [
    "docker compose up postgres проходит healthcheck; секретов в репозитории нет",
    "Установка зависимостей client/orchestrator не тянет ML-пакеты (проверено lock-файлом)",
    "README quickstart воспроизведён на чистом окружении"
  ],
  "rollback_strategy": "git restore docker-compose.yml orchestrator/package.json client/package.json README.md",
  "budget": {
    "max_tokens": 4000,
    "max_cost_usd": 0.05,
    "max_attempts": 3
  },
  "human_approval": false,
  "model_role": "coder",
  "agent_report": null
}
---

# Наряд W01-001: W01-001-init-repo

## Цель
Инициализация репозитория и инфраструктуры: compose, скрипты пакетов, quickstart.

## Правила
- Менять только target_files; выход за них — отклонение наряда до мержа.
- Не хватает данных — STOP + NEEDS_INFO, не импровизация.
- Завершение — status REVIEW + отчёт (что изменено, чем проверено, что осталось).

## Отчёт
agent_report: null (заполняется при REVIEW/DONE).
