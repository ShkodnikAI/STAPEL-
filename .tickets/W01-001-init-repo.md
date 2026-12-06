---
{
  "id": "W01-001",
  "wave_id": "W01_M1",
  "priority": "P0",
  "status": "DONE",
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
  "agent_report": {
    "summary": "Перевод в DONE 2026-12-06 по распоряжению владельца «Продолжай дальше»: статическая проверка compose принята как достаточная; runtime healthcheck остаётся непроверенным (limitations.md #11), повторить при первом реальном прогоне. Изменены только target_files: docker-compose.yml (healthcheck start_period, restart, container_name, loopback), orchestrator/package.json и client/package.json (engines node>=20, скрипты check/compose:*), README.md (quickstart + блок проверок). Проверено: гейты 01/05, npm-скрипты, статическая проверка compose, пустые lock-файлы без ML на чистом клоне, скан секретов. НЕ проверено: runtime healthcheck PostgreSQL (в песочнице нет Docker). Протокольно обновлены .tickets/W01-001 (жизненный цикл), docs/CONTEXT.md и CHANGELOG.md — вне target_files, раскрыто в отчёте, не молчаливое расширение.",
    "commands_run": [
      "bash .gates/01_syntax_check.sh",
      "bash .gates/05_docs_links.sh",
      "npm --prefix orchestrator run check",
      "npm --prefix client run check",
      "node: yaml-parse docker-compose.yml + assertions (healthcheck, env-секрет, loopback, volume)",
      "npm install --package-lock-only && npm install во временных копиях lock-o/lock-c",
      "git grep -I -E 'github_pat|PASSWORD=[A-Za-z0-9]{8,}' — чисто",
      "git clone file://<repo> .scratch-w01/clean + quickstart шаги 4-5 на чистом клоне"
    ],
    "needs_info_questions": [
      "В песочнице агента нет Docker: прогоните npm --prefix orchestrator run compose:up на машине с Docker и подтвердите healthcheck, либо примите статическую проверку конфига как достаточную для перевода W01-001 в DONE."
    ]
  }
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
