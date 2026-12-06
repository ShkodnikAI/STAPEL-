---
{
  "id": "W11-003",
  "wave_id": "W11_M9",
  "priority": "P1",
  "status": "DONE",
  "requires": ["W11-002"],
  "tags": ["parallel", "scheduler", "wave"],
  "target_files": [
    { "path": "orchestrator/src/waves/parallel.ts", "action": "CREATE" },
    { "path": "orchestrator/src/waves/parallel.test.ts", "action": "CREATE" },
    { "path": "docs/API.md", "action": "MODIFY" },
    { "path": "docs/ROADMAP.md", "action": "MODIFY" }
  ],
  "forbidden_files": ["workers/billing-worker/**", "client/**"],
  "context_refs": ["PROJECT_BRIEF.md", "orchestrator/src/waves/planner.ts", "orchestrator/src/waves/locks.ts", "orchestrator/src/waves/worktree.ts"],
  "acceptance_criteria": [
    "runWaveParallel: DAG (planWave) → раунды готовых нарядов; LockMatrix делит раунд на параллельные батчи без пересечений target_files (ТЗ §7.1–7.3)",
    "Пересечение → строго последовательно (следующий раунд); requires → порядок",
    "Права агента: targets × forbidden → FAILED PERMISSION до exec",
    "Провал гейтов любого нарда → волна FAILED + эскалация, мержа нет (ТЗ §7.5, волна не готова частично)",
    "Все зелёные → integrateWave атомарно; конфликт мержа → FAILED CONFLICT",
    "ROADMAP M9 → DONE; API.md дополнен (amendment)"
  ],
  "rollback_strategy": "git restore orchestrator/src/waves/parallel.ts orchestrator/src/waves/parallel.test.ts docs/API.md docs/ROADMAP.md",
  "budget": { "max_tokens": 8000, "max_cost_usd": 0.10, "max_attempts": 3 },
  "human_approval": false,
  "model_role": "coder",
  "agent_report": {
    "summary": "Планировщик параллельной волны (ТЗ §7 целиком): planWave DAG → раунды готовых → LockMatrix делит на батчи без пересечений (параллельно, maxActive=2 в тесте) / с пересечением строго последовательно; targets×forbidden → PERMISSION до exec; провал гейтов → FAILED GATES_FAILED без мержа; все зелёные → integrateWave атомарно; конфликт → FAILED CONFLICT; неизвестный requires → PLAN_BLOCKED. Инциденты: tsc поймал потерю типа ParallelTicket в plan.order (TS2339/TS2741) — фикс byId-маппингом; runner прогнан до дополнения API.md → freshness red, порядок шагов исправлен (протокол → гейты → коммит одной цепочкой). ROADMAP M9 → DONE; волна W11_M9 закрыта (3/3).",
    "commands_run": [
      "npx tsx --test src/waves/parallel.test.ts — 6/6 pass",
      "npx tsc --noEmit -p tsconfig.json — OK",
      "полный orchestrator suite с MLOG_BIN — 116/116 pass",
      "npx tsx src/gate-runner/runner.ts — 10 гейтов PASS (после дополнения API.md)"
    ],
    "needs_info_questions": []
  }
}
---

# Наряд W11-003: планировщик параллельной волны (ТЗ §7 целиком)

## Цель
Связать planner (DAG), LockMatrix (Intersection Check), worktree (изоляция) и
integrateWave (атомарный мерж) в один цикл волны с эскалацией на любой провал.

## Amendment (раскрыт до старта)
docs/API.md MODIFY (гейт 10); docs/ROADMAP.md MODIFY (M9 → DONE при закрытии волны).

## Отчёт
agent_report: null (заполняется при REVIEW/DONE).
