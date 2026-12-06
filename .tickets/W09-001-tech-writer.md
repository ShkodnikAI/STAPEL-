---
{
  "id": "W09-001",
  "wave_id": "W09_M8",
  "priority": "P0",
  "status": "DONE",
  "requires": ["W06-003", "W01-003"],
  "tags": ["docs", "tech-writer", "honesty"],
  "target_files": [
    { "path": "workers/docs-worker/src/postprocess.ts", "action": "CREATE" },
    { "path": "workers/docs-worker/src/postprocess.test.ts", "action": "CREATE" },
    { "path": "workers/docs-worker/tsconfig.json", "action": "CREATE" },
    { "path": "workers/docs-worker/package.json", "action": "MODIFY" }
  ],
  "forbidden_files": ["workers/billing-worker/**", "client/**", "orchestrator/**"],
  "context_refs": ["PROJECT_BRIEF.md"],
  "acceptance_criteria": [
    "OUTPUT_SCHEMA ТЗ §2.1: status OK|NEEDS_INFO, questions, files (APPEND|PATCH_SECTION), claims с verified, unverified_claims_removed",
    "CHANGELOG: одна строка на наряд в точном формате ТЗ; limitations: «Реализовано X. НЕ реализовано Y. Проверено Z»",
    "Права: только docs/**, README.md, CHANGELOG.md; иное → PERMISSION_DENIED (код менять запрещено)",
    "PATCH_SECTION сохраняет соседние разделы; отсутствующий anchor → NEEDS_INFO с вопросом",
    "claims[].evidence проверяется по дереву; несуществующее → verified false + unverified_claims_removed",
    "Hype-слова без метрики в выходе → HYPE_IN_OUTPUT loud; нехватка данных → NEEDS_INFO, не догадки"
  ],
  "rollback_strategy": "git restore workers/docs-worker",
  "budget": { "max_tokens": 8000, "max_cost_usd": 0.10, "max_attempts": 3 },
  "human_approval": false,
  "model_role": "documenter",
  "agent_report": {
    "summary": "Tech Writer пост-процессор по ТЗ §2.1: OUTPUT_SCHEMA (status/questions/files/claims/unverified_claims_removed); CHANGELOG точный формат строки на наряд; limitations формула «Реализовано X. НЕ реализовано Y. Проверено Z»; права только docs/**, README.md, CHANGELOG.md (PERMISSION_DENIED); PATCH_SECTION сохраняет соседние разделы, отсутствующий anchor → NEEDS_INFO; claims evidence по дереву, несуществующее → removed + вопрос; hype без метрики → HYPE_IN_OUTPUT; нет нарядов → NEEDS_INFO. 8 тестов + tsc. Найденное при проверке раскрыто: правило «есть цифра = метрика» маскировало hype номерами нарядов (W09-001) — метрика уточнена до десятичного числа/числа с единицей; фикс до коммита, pipefail остановил первый красный прогон. Amendment: scripts/devDeps/tsconfig docs-worker.",
    "commands_run": [
      "npm install (docs-worker)",
      "npm run test — 7/8 (красный hype-тест, остановлено pipefail)",
      "npm run test — 8/8 pass после уточнения метрики",
      "npm run typecheck — OK"
    ],
    "needs_info_questions": []
  }
}
---

# Наряд W09-001: Tech Writer пост-процессор волны

## Цель
ТЗ §2.1: триггер — волна DONE; выход — обновлённые docs/README/CHANGELOG/limitations
по OUTPUT_SCHEMA; железные правила (только подтверждённое, ограничения явно,
не удалять разделы, опора у каждого утверждения, NEEDS_INFO вместо догадок).

## Amendment (раскрыт до старта)
package.json docs-worker: scripts test/typecheck + devDeps tsx/typescript/@types/node;
tsconfig.json CREATE. Runtime-зависимостей нет.

## Отчёт
agent_report: null (заполняется при REVIEW/DONE).
