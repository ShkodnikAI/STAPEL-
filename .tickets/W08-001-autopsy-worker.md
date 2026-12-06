---
{
  "id": "W08-001",
  "wave_id": "W08_M7",
  "priority": "P0",
  "status": "DONE",
  "requires": ["W07-001"],
  "tags": ["autopsy", "worker", "honesty"],
  "target_files": [
    { "path": "workers/autopsy-worker/src/inventory.ts", "action": "CREATE" },
    { "path": "workers/autopsy-worker/src/score.ts", "action": "CREATE" },
    { "path": "workers/autopsy-worker/src/autopsy.ts", "action": "CREATE" },
    { "path": "workers/autopsy-worker/src/autopsy.test.ts", "action": "CREATE" },
    { "path": "workers/autopsy-worker/tsconfig.json", "action": "CREATE" },
    { "path": "workers/autopsy-worker/package.json", "action": "MODIFY" }
  ],
  "forbidden_files": ["workers/billing-worker/**", "client/**", "orchestrator/**"],
  "context_refs": ["PROJECT_BRIEF.md"],
  "acceptance_criteria": [
    "Вход local | git URL: карантинный clone --depth 1 во временный каталог (stateless)",
    "Инвентаризация + as-is прогоны build/test/lint по manifest (без manifest — явный skip с причиной)",
    "5 критериев (архитектура, качество, безопасность, производительность, docs/тесты): детерминированная эвристика, помечена [ЭВРИСТИКА]; performance не измеряется — нейтральная 3 с честной нотой",
    "Вердикт по КОДУ (B5): >=4.0 ГОДНОТА | 2.5-3.9 ЧАСТИЧНО | <2.5 МУСОР; README-заявления не учитываются",
    "Отчёт Markdown: таблица критериев с evidence, as-is прогоны, вердикт, честные ноты"
  ],
  "rollback_strategy": "git restore workers/autopsy-worker",
  "budget": { "max_tokens": 9000, "max_cost_usd": 0.12, "max_attempts": 3 },
  "human_approval": false,
  "model_role": "coder",
  "agent_report": {
    "summary": "autopsy-worker (L3, изолирован): карантинный clone --depth 1 (stateless, tmp удаляется), инвентаризация, as-is build/test/lint по manifest (без manifest — явный skip), 5 критериев детерминированной эвристикой [ЭВРИСТИКА], performance нейтральная 3 с нотой, вердикт по КОДУ (B5): >=4.0 ГОДНОТА / 2.5-3.9 ЧАСТИЧНО / <2.5 МУСОР; отчёт Markdown с evidence и честными нотами. 7 тестов: годный фикстур ГОДНОТА (4.6), мусорный МУСОР (1.8), границы 4.0/2.5/2.49, git file:// clone, битый URL loud, failing test снижает качество. tsc чистый. Amendment: scripts+devDeps воркера.",
    "commands_run": [
      "npm install (autopsy-worker)",
      "npm run test — 7/7 pass (pipefail)",
      "npm run typecheck — OK"
    ],
    "needs_info_questions": []
  }
}
---

# Наряд W08-001: Патологоанатом (autopsy-worker)

## Цель
ТЗ S3 (строки 128–133): on-demand stateless оценка чужого репо по 5 критериям,
вердикт по КОДУ а не по описанию (B5). L3-воркер изолирован: не импортирует L2.

## Amendment (раскрыт до старта)
package.json воркера: scripts test/typecheck + devDeps tsx/typescript/@types/node
(тесты и typecheck); runtime-зависимостей нет (node-stdlib + git/npm из окружения).

## Честно
Рубрика — детерминированная эвристика [ЭВРИСТИКА], не экспертная оценка; performance
не измеряется (нейтральная 3 с нотой). Границы вердиктов — точно по ТЗ.

## Отчёт
agent_report: null (заполняется при REVIEW/DONE).
