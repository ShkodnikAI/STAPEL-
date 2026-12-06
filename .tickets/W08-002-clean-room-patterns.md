---
{
  "id": "W08-002",
  "wave_id": "W08_M7",
  "priority": "P0",
  "status": "DONE",
  "requires": ["W08-001"],
  "tags": ["patterns", "clean-room", "legal"],
  "target_files": [
    { "path": "workers/autopsy-worker/src/patterns.ts", "action": "CREATE" },
    { "path": "workers/autopsy-worker/src/patterns.test.ts", "action": "CREATE" },
    { "path": "workers/autopsy-worker/package.json", "action": "MODIFY" }
  ],
  "forbidden_files": ["workers/billing-worker/**", "client/**", "orchestrator/**", "patterns/**"],
  "context_refs": ["PROJECT_BRIEF.md", "patterns/README.md", "patterns/_index.json"],
  "acceptance_criteria": [
    "proposePattern: YAML-карточка с provenance (repo/commit/file/license), legal clean-room (B6), status pending-human-approval; запись в _index.json",
    "cleanRoomCheck: дословная чужая строка (>=20 символов) в карточке → CLEAN_ROOM_VIOLATION loud",
    "approvePattern: только с явным human approval (by/at) → approved-by-human в индексе и карточке; без — HUMAN_APPROVAL_REQUIRED",
    "МУСОР-вердикт → антипаттерн-карточка anti-<id> с verdict МУСОР",
    "Тесты пишут во временный root; репозиторный patterns/ не трогается (forbidden)"
  ],
  "rollback_strategy": "git restore workers/autopsy-worker/src/patterns.ts workers/autopsy-worker/src/patterns.test.ts workers/autopsy-worker/package.json",
  "budget": { "max_tokens": 7000, "max_cost_usd": 0.09, "max_attempts": 3 },
  "human_approval": false,
  "model_role": "coder",
  "agent_report": {
    "summary": "Техничка: proposePattern — YAML-карточка с provenance (repo/commit/file/license), clean-room legal (B6), status pending-human-approval, запись в _index.json по существующей конвенции; cleanRoomCheck — дословная чужая строка >=20 символов → CLEAN_ROOM_VIOLATION; approvePattern — только с явным human approval (by/at), иначе HUMAN_APPROVAL_REQUIRED; МУСОР → антипаттерн anti-<id>. 6 тестов во временном root (репозиторный patterns/ не тронут, forbidden соблюден); всего воркер 13/13, tsc чистый. Волна M7 закрыта (2/2), без зависимости от MX.",
    "commands_run": [
      "npm run test (autopsy-worker) — 13/13 pass (pipefail)",
      "npm run typecheck — OK"
    ],
    "needs_info_questions": []
  }
}
---

# Наряд W08-002: Техничка — clean-room библиотека паттернов

## Цель
ТЗ B6/S3: извлечение паттернов только через Clean Room с полной историей
происхождения; регистрация после утверждения человеком (patterns/README.md).
Конвенции существующего patterns/_index.json и YAML-карточек сохранены.

## Amendment (раскрыт до старта)
package.json: test-скрипт включает patterns.test.ts.

## Отчёт
agent_report: null (заполняется при REVIEW/DONE).
