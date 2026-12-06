---
{
  "id": "W10-002",
  "wave_id": "W10_SKILLS",
  "priority": "P1",
  "status": "DONE",
  "requires": ["W10-001"],
  "tags": ["skills", "agent-context", "docs"],
  "target_files": [
    { "path": "orchestrator/src/skills/use.ts", "action": "CREATE" },
    { "path": "orchestrator/src/skills/use.test.ts", "action": "CREATE" },
    { "path": "docs/SKILLS.md", "action": "CREATE" },
    { "path": "docs/API.md", "action": "MODIFY" }
  ],
  "forbidden_files": ["workers/billing-worker/**", "client/**"],
  "context_refs": ["PROJECT_BRIEF.md", "skills/README.md"],
  "acceptance_criteria": [
    "useSkills(root, ids): только approved-by-human; pending → SKILL_NOT_APPROVED loud; unknown → SKILL_UNKNOWN",
    "Контекст содержит тело SKILL.md без изменений + заголовок с provenance (repo@commit)",
    "skillContextForAgent: строка для contextMarkdown learnable-паттерна (Metalogos-first, W05-002)",
    "docs/SKILLS.md: механизм, формат, approval-flow, честные quality-сигналы, MX-006",
    "API.md дополнен exports use.ts (гейт 10)"
  ],
  "rollback_strategy": "git restore orchestrator/src/skills/use.ts orchestrator/src/skills/use.test.ts docs/SKILLS.md docs/API.md",
  "budget": { "max_tokens": 6000, "max_cost_usd": 0.08, "max_attempts": 3 },
  "human_approval": false,
  "model_role": "coder",
  "agent_report": {
    "summary": "use-мост скиллов: useSkills/skillContextForAgent — контекст только approved-by-human (pending → SKILL_NOT_APPROVED, unknown → SKILL_UNKNOWN), тело SKILL.md без изменений + provenance-заголовок; интеграция с mlog подтверждена тестом buildPrepareSource(contextMarkdown) содержит инструкции. docs/SKILLS.md: механизм, lifecycle, первый скилл find-skills pending-approval, MX-006. API.md дополнен. Волна W10_SKILLS закрыта (2/2).",
    "commands_run": [
      "npx tsx --test src/skills/use.test.ts src/skills/skills.test.ts — 12/12 pass",
      "npx tsc --noEmit -p tsconfig.json — OK",
      "python3 .gates/09_docs_examples.py / 10_docs_freshness.py — fails=0 missing=0",
      "npx tsx src/gate-runner/runner.ts — 10 гейтов PASS"
    ],
    "needs_info_questions": []
  }
}
---

# Наряд W10-002: use-мост скиллов в контекст агента + docs/SKILLS.md

## Цель
Завершить механизм скиллов владельца: инструкции утверждённых скиллов попадают
в контекст learnable-паттерна mlog (contextMarkdown, W05-002) — Metalogos-first,
без параллельного рантайма. Неутверждённые скиллы использовать нельзя (loud).

## Отчёт
agent_report: null (заполняется при REVIEW/DONE).
