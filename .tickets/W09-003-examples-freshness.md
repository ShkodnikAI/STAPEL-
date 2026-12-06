---
{
  "id": "W09-003",
  "wave_id": "W09_M8",
  "priority": "P1",
  "status": "DONE",
  "requires": ["W09-002"],
  "tags": ["gates", "docs", "api"],
  "target_files": [
    { "path": ".gates/09_docs_examples.py", "action": "CREATE" },
    { "path": ".gates/10_docs_freshness.py", "action": "CREATE" },
    { "path": ".gates/manifest.yaml", "action": "MODIFY" },
    { "path": "docs/API.md", "action": "CREATE" },
    { "path": "orchestrator/src/gate-runner/runner.test.ts", "action": "MODIFY" }
  ],
  "forbidden_files": ["workers/billing-worker/**", "client/**"],
  "context_refs": ["PROJECT_BRIEF.md", ".gates/manifest.yaml"],
  "acceptance_criteria": [
    "09_docs_examples: fenced-блоки docs/README парсятся по языку (json/bash/js/ts); ts — через typescript transpileModule; mlog — mlog check при MLOG_BIN, иначе явный SKIP с нотой (limitations)",
    "10_docs_freshness: каждый export orchestrator/client/workers/companion упомянут в docs/API.md; missing → exit 1 (BLOCKING в профиле Продакшн по ТЗ)",
    "docs/API.md: инвентарь публичного API с ссылками на файлы (сгенерирован по коду, не выдуман)",
    "manifest +09/+10; runner.test 8→10 (amendment); полный runner 10 гейтов PASS"
  ],
  "rollback_strategy": "git restore .gates/manifest.yaml docs/API.md orchestrator/src/gate-runner/runner.test.ts && git rm -f .gates/09_docs_examples.py .gates/10_docs_freshness.py",
  "budget": { "max_tokens": 8000, "max_cost_usd": 0.10, "max_attempts": 3 },
  "human_approval": false,
  "model_role": "coder",
  "agent_report": {
    "summary": "09_docs_examples: fenced-блоки docs/README парсятся по языку (json/bash/js/ts через typescript transpileModule; mlog — check при MLOG_BIN иначе явный SKIP с нотой); 10_docs_freshness: каждый export orchestrator/client/workers/companion упомянут в docs/API.md (сгенерирован по коду), missing → exit 1 BLOCKING (Продакшн). manifest +09/+10; runner.test 8→10 (amendment). Полный runner: 10 гейтов verdict PASS. Волна M8 закрыта (3/3).",
    "commands_run": [
      "python3 .gates/09_docs_examples.py — fails=0",
      "python3 .gates/10_docs_freshness.py — missing=0",
      "npx tsx --test src/gate-runner/runner.test.ts — 7/7 pass",
      "npx tsx src/gate-runner/runner.ts — 10 гейтов PASS"
    ],
    "needs_info_questions": []
  }
}
---

# Наряд W09-003: гейты docs_examples + docs_freshness + docs/API.md

## Цель
ТЗ §2.1: примеры из docs компилируются/парсятся; каждый публичный API упомянут
в docs/API.md (WARNING → BLOCKING в профиле «Продакшн»).

## Amendment (раскрыт до старта)
manifest +09/+10; runner.test ожидание 8 → 10 гейтов.

## Честно
mlog-блоки без MLOG_BIN — явный SKIP с нотой (как compose #11), не тихий пропуск;
ts-блоки парсятся typescript-компилятором из orchestrator/node_modules.

## Отчёт
agent_report: null (заполняется при REVIEW/DONE).
