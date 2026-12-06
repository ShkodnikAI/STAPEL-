---
{
  "id": "W05-001",
  "wave_id": "W05_REBASE",
  "priority": "P0",
  "status": "DONE",
  "requires": ["W04-003"],
  "tags": ["metalogos", "rebase", "runtime"],
  "target_files": [
    { "path": "scripts/fetch-mlog.sh", "action": "CREATE" },
    { "path": "orchestrator/src/mlog/client.ts", "action": "CREATE" },
    { "path": "orchestrator/src/mlog/client.test.ts", "action": "CREATE" },
    { "path": "docs/METALOGOS_AUDIT.md", "action": "CREATE" },
    { "path": "docs/METALOGOS_EXTENSIONS.md", "action": "MODIFY" }
  ],
  "forbidden_files": ["workers/billing-worker/**"],
  "context_refs": ["PROJECT_BRIEF.md", "docs/METALOGOS_AUDIT.md"],
  "acceptance_criteria": [
    "fetch-mlog.sh: pin tag v0.40.2 + SHA256, сверка перед chmod, бинарь вне git (MLOG_DIR)",
    "MlogClient: run/check/audit/version через spawn; временные .mlog убираются",
    "Тесты против реального бинаря (MLOG_BIN): version, flow-run, check отказ SECRET_LEAK, check чистого кода; без бинаря — явный skip",
    "Аудит и MX-задания владельцу оформлены с evidence"
  ],
  "rollback_strategy": "git restore scripts/fetch-mlog.sh orchestrator/src/mlog docs/METALOGOS_AUDIT.md docs/METALOGOS_EXTENSIONS.md",
  "budget": { "max_tokens": 8000, "max_cost_usd": 0.10, "max_attempts": 3 },
  "human_approval": false,
  "model_role": "coder",
  "agent_report": {
    "summary": "Intake runtime Metalogos v0.40.2: fetch-mlog.sh (pin tag+SHA256 f828a286…, сверка с SHA256SUMS, бинарь вне git); MlogClient (run/check/audit/version через spawn, tmp-файлы убираются). Смоук: check leak-примера → отказ SECRET_LEAK+PII_EGRESS, run hello → вывод. 4 теста против реального бинаря зелёные; tsc orchestrator чистый. Аудит docs/METALOGOS_AUDIT.md (evidence по исходникам+смоук) и задания владельцу MX-001…005 в METALOGOS_EXTENSIONS.md. Пересборка на Metalogos начата по команде владельца.",
    "commands_run": [
      "node fetch release v0.40.2: SHA256SUMS/BUILD-INFO/mlog-linux-x86_64; sha256 сверка OK",
      "mlog --version → 0.40.2; check leak → SECRET_LEAK; run hello → HELLO, METALOGOS!!",
      "MLOG_BIN=… npx tsx --test src/mlog/client.test.ts — 4/4 pass",
      "npx tsc --noEmit -p orchestrator — OK"
    ],
    "needs_info_questions": []
  }
}
---

# Наряд W05-001: intake runtime Metalogos + клиент mlog

## Цель
Пересборка на Metalogos (команда владельца): runtime v0.40.2 intake с проверкой SHA256,
тонкий TS-клиент над mlog CLI; аудит «что есть / чего нет» и задания MX-001…005 владельцу.

## Зависимости
Нет новых npm: node-stdlib (child_process, fs). Бинарь mlog — вне git, fetch-скриптом.

## Отчёт
agent_report: null (заполняется при REVIEW/DONE).
