---
{
  "id": "W13-001",
  "wave_id": "W13_PATTERNS",
  "priority": "P0",
  "status": "DONE",
  "requires": [],
  "tags": [
    "gates",
    "review",
    "clean-room"
  ],
  "target_files": [
    {
      "path": "orchestrator/src/gate-runner/review-verdict.ts",
      "action": "CREATE"
    },
    {
      "path": "orchestrator/src/gate-runner/review-verdict.test.ts",
      "action": "CREATE"
    },
    {
      "path": ".gates/04_ai_review.py",
      "action": "MODIFY"
    },
    {
      "path": ".gates/manifest.yaml",
      "action": "MODIFY"
    }
  ],
  "forbidden_files": [
    "orchestrator/src/router/**",
    "workers/billing-worker/**",
    "client/**",
    "src/billing/**"
  ],
  "context_refs": [
    "patterns/fail-closed-review-verdict.yaml",
    "docs/COMPETITIVE_ANALYSIS.md",
    "orchestrator/src/gate-runner/runner.ts",
    ".gates/09_docs_examples.py"
  ],
  "acceptance_criteria": [
    "classifyReviewOutput fail-closed: CLEAN только явный сентинел 'No findings.' (trim, case-insensitive); пустой отчёт → FAILED; любой иной текст (включая '{}') → FINDINGS с ограничением хвоста",
    "ReviewBase: база двигается только после CLEAN; override требует reason, базу не двигает, отклонённые findings фильтруются из следующих отчётов; движение базы очищает отклонённые",
    "Гейт 04 реализован (python, standalone): выход ревьювера из STAPEL_AI_REVIEW_OUTPUT/--output-file; CLEAN → 0, FAILED/FINDINGS → 1; ревьювер не настроен — явный SKIP с нотой (контракт 09)",
    "Тесты: классификация + ReviewBase + subprocess-прогон гейта против реальных файлов",
    "Clean-room: собственная реализация по описанию паттерна, GPL-код mjolnir не копируется"
  ],
  "rollback_strategy": "git restore orchestrator/src/gate-runner/review-verdict.ts orchestrator/src/gate-runner/review-verdict.test.ts .gates/04_ai_review.py .gates/manifest.yaml",
  "budget": {
    "max_tokens": 8000,
    "max_cost_usd": 0.1,
    "max_attempts": 3
  },
  "human_approval": false,
  "model_role": "coder",
  "agent_report": {
    "summary": "Fail-closed вердикт ревью реализован: classifyReviewOutput (CLEAN только сентинел «No findings.» trim/case-insensitive; пустой ответ → FAILED; иное → FINDINGS, хвост ≤64 KiB) + ReviewBase (advance только на CLEAN; override требует причину, базу не двигает, скрывает отклонённые; advance очищает список). Гейт 04_ai_review реализован на python: выход ревьювера из STAPEL_AI_REVIEW_OUTPUT/--output-file; CLEAN→0, FAILED/FINDINGS→1, файл не найден→1; без ревьювера — явный SKIP exit 0 (контракт гейта 09). Манифест обновлён. Clean-room: собственная реализация по описанию паттерна, GPL-код mjolnir не копировался.",
    "commands_run": [
      "npx tsx --test src/gate-runner/review-verdict.test.ts (10/10, включая subprocess-прогон .gates/04_ai_review.py на реальных файлах)",
      "npx tsc --noEmit -p tsconfig.json (OK)",
      "MLOG_BIN=... npx tsx --test src/**/*.test.ts (149/149)",
      "npx tsx src/gate-runner/runner.ts (10 гейтов PASS)"
    ]
  }
}
---

# Наряд W13-001: fail-closed вердикт ревью (паттерн №1, гейт 04)

## Цель
Реализовать approved-by-human паттерн `fail-closed-review-verdict` (clean-room,
mjolnir@41e4a970): классификация ответа ревьювера fail-closed + review-base,
гейт 04_ai_review перестаёт быть заглушкой.

## Объём
Только gate-runner + .gates/04 + манифест. Router не трогается (параллельный
наряд W13-002). Docs/API.md — наряд W13-003 после мержа волны.

## Отчёт
См. agent_report во frontmatter.
