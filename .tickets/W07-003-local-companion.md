---
{
  "id": "W07-003",
  "wave_id": "W07_M6",
  "priority": "P1",
  "status": "DONE",
  "requires": ["W07-002"],
  "tags": ["companion", "security", "windows"],
  "target_files": [
    { "path": "local-companion/package.json", "action": "CREATE" },
    { "path": "local-companion/tsconfig.json", "action": "CREATE" },
    { "path": "local-companion/src/protocol.ts", "action": "CREATE" },
    { "path": "local-companion/src/companion.ts", "action": "CREATE" },
    { "path": "local-companion/src/companion.test.ts", "action": "CREATE" }
  ],
  "forbidden_files": ["workers/billing-worker/**", "client/**", "orchestrator/**"],
  "context_refs": ["PROJECT_BRIEF.md"],
  "acceptance_criteria": [
    "Протокол: CommandRequest (shell|ollama, paths, critical), JournalEntry (executed|refused|failed)",
    "Строгий allowlist путей: вне allowlist → REFUSE_PATH + журнал; критичное без подтверждения → REFUSE_APPROVAL + журнал",
    "Подтверждённое критичное и некритичное исполняются (exec инъектируется; default spawn без shell) + журнал",
    "Ollama: локальный endpoint через инъектируемый fetch; отказ HTTP → failed + журнал",
    "Windows-инсталлятор не собирается здесь (limitations #17): кроссплатформенный node-скелет"
  ],
  "rollback_strategy": "git restore local-companion",
  "budget": { "max_tokens": 7000, "max_cost_usd": 0.09, "max_attempts": 3 },
  "human_approval": false,
  "model_role": "coder",
  "agent_report": {
    "summary": "Companion по ТЗ §3: строгий allowlist путей (REFUSE_PATH), подтверждение критичных действий человеком (REFUSE_APPROVAL), журнал всех исходов (executed/refused/failed); shell exec инъектируется (default spawn без shell); Ollama через локальный endpoint и инъектируемый fetch. 6 тестов + tsc. Найденное при проверке раскрыто: tsc поймал нетипизированный параметр approve в тест-хелпере (TS2554) — исправлено до коммита, pipefail остановил цепочку. Amendment раскрыт: новый пакет local-companion с devDeps tsx/typescript/@types/node. Windows-инсталлятор не собирается здесь — limitations #17. Волна M6 закрыта (3/3), без зависимости от MX.",
    "commands_run": [
      "npm install (local-companion)",
      "npm run test — 6/6 pass (pipefail)",
      "npm run typecheck — TS2554 (первый прогон, остановлено pipefail)",
      "npm run typecheck — OK после фикса типа approve"
    ],
    "needs_info_questions": []
  }
}
---

# Наряд W07-003: local-companion (скелет по ТЗ §3)

## Цель
Компаньон для ПК: доступ к локальным моделям (Ollama) и shell со строгим allowlist
путей, подтверждением критичных действий и журналом. Мобильные клиенты работают через
облачный оркестратор; при появлении ПК задача передаётся компаньону (ТЗ строки 93–95).

## Amendment (раскрыт до старта)
Новый пакет local-companion (дерево ТЗ строка 907): devDeps tsx/typescript/@types/node
для тестов и typecheck; runtime-зависимостей нет (node-stdlib).

## Честно
Windows-инсталлятор/подпись не собираются и не проверяются в этой песочнице —
limitations #17; скелет кроссплатформенный (node), протокол и гейты подтверждений покрыты тестами.

## Отчёт
agent_report: null (заполняется при REVIEW/DONE).
