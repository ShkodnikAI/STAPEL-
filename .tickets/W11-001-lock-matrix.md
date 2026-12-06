---
{
  "id": "W11-001",
  "wave_id": "W11_M9",
  "priority": "P0",
  "status": "DONE",
  "requires": ["W06-001"],
  "tags": ["locks", "parallel", "b9"],
  "target_files": [
    { "path": "orchestrator/src/waves/locks.ts", "action": "CREATE" },
    { "path": "orchestrator/src/waves/locks.test.ts", "action": "CREATE" },
    { "path": "docs/API.md", "action": "MODIFY" }
  ],
  "forbidden_files": ["workers/billing-worker/**", "client/**"],
  "context_refs": ["PROJECT_BRIEF.md", "orchestrator/src/waves/planner.ts"],
  "acceptance_criteria": [
    "targetsIntersect: точные пути, префиксы директорий, glob dir/** — пересечение определяется корректно (B9, ТЗ §7.2)",
    "LockMatrix.acquire: конфликт с держателем → ok:false + список конфликтов; без конфликта → держатель; release снимает; неизвестный release → LOCK_NOT_HELD",
    "validateTargets: target_files не пересекаются с forbidden_files (права агента: отклонение до мержа)",
    "API.md дополнен (гейт 10, amendment раскрыт)"
  ],
  "rollback_strategy": "git restore orchestrator/src/waves/locks.ts orchestrator/src/waves/locks.test.ts docs/API.md",
  "budget": { "max_tokens": 7000, "max_cost_usd": 0.09, "max_attempts": 3 },
  "human_approval": false,
  "model_role": "coder",
  "agent_report": {
    "summary": "Матрица блокировок (B9, ТЗ §7.2): pathsIntersect/targetsIntersect (точные пути, префиксы директорий, glob dir/** и **), validateTargets (targets × forbidden = отклонение до мержа), LockMatrix acquire/release/heldBy/snapshot с конфликтами по держателям; неизвестный release → LOCK_NOT_HELD. API.md дополнен (amendment).",
    "commands_run": [
      "npx tsx --test src/waves/locks.test.ts — 8/8 pass",
      "npx tsc --noEmit -p tsconfig.json — OK"
    ],
    "needs_info_questions": []
  }
}
---

# Наряд W11-001: матрица блокировок файлов (B9, ТЗ §7.2)

## Цель
Intersection Check: пересечение target_files двух нарядов → строго последовательно.
Матрица блокировок — арбитр пересечений до запуска и во время волны.

## Amendment (раскрыт до старта)
docs/API.md MODIFY: новые exports обязаны быть упомянуты (гейт 10_docs_freshness).

## Отчёт
agent_report: null (заполняется при REVIEW/DONE).
