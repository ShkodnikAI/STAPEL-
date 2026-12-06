---
{
  "id": "W07-001",
  "wave_id": "W07_M6",
  "priority": "P0",
  "status": "DONE",
  "requires": ["W05-001"],
  "tags": ["sandbox", "metalogos", "security"],
  "target_files": [
    { "path": "orchestrator/src/sandbox/mlog-sandbox.ts", "action": "CREATE" },
    { "path": "orchestrator/src/sandbox/mlog-sandbox.test.ts", "action": "CREATE" }
  ],
  "forbidden_files": ["workers/billing-worker/**", "client/**"],
  "context_refs": ["PROJECT_BRIEF.md", "docs/METALOGOS_AUDIT.md"],
  "acceptance_criteria": [
    "Песочница = нативные гейты mlog: static check до run; capability-профиль allow_carrier для необратимых carriers",
    "delete_file без permit → IRREVERSIBLE_NO_GRANT fail-closed ДО действия (проверено реальным бинарем)",
    "С permit — исполнение в cwd проекта; секрет в write_file → SECRET_LEAK на static check",
    "Docker-песочница не используется (нет Docker в песочнице, limitations #11); WebContainers — позже"
  ],
  "rollback_strategy": "git restore orchestrator/src/sandbox/mlog-sandbox.ts orchestrator/src/sandbox/mlog-sandbox.test.ts",
  "budget": { "max_tokens": 7000, "max_cost_usd": 0.09, "max_attempts": 3 },
  "human_approval": false,
  "model_role": "coder",
  "agent_report": {
    "summary": "MlogSandbox: static check до run; capability-профиль allow_carrier; исполнение в cwd проекта. Реальным бинарем проверено: delete_file без permit → IRREVERSIBLE_NO_GRANT fail-closed до действия; с permit — исполнение и удаление в cwd; секрет в write_file → SECRET_LEAK на check, файл не создан; чистый flow исполняется. 5 тестов + tsc. Docker не используется (limitations #11). Не зависит от MX-доработок.",
    "commands_run": [
      "MLOG_BIN=… npx tsx --test src/sandbox/mlog-sandbox.test.ts — 5/5 pass (pipefail)",
      "npx tsc --noEmit -p orchestrator — OK"
    ],
    "needs_info_questions": []
  }
}
---

# Наряд W07-001: песочница на нативных гейтах Metalogos

## Цель
M6 (песочница) без зависимости от MX: песочница Стапеля = mlog capability/fs/secret
гейты + cwd проекта. Evidence: probe без permit → IRREVERSIBLE_NO_GRANT до действия;
с profile capability → исполнение и удаление файла в cwd.

## Зависимости
Нет новых npm: MlogClient (W05-001).

## Отчёт
agent_report: null (заполняется при REVIEW/DONE).
