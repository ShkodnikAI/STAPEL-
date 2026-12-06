---
{
  "id": "W11-002",
  "wave_id": "W11_M9",
  "priority": "P0",
  "status": "DONE",
  "requires": ["W11-001"],
  "tags": ["worktree", "git", "atomic-merge"],
  "target_files": [
    { "path": "orchestrator/src/waves/worktree.ts", "action": "CREATE" },
    { "path": "orchestrator/src/waves/worktree.test.ts", "action": "CREATE" },
    { "path": "docs/API.md", "action": "MODIFY" }
  ],
  "forbidden_files": ["workers/billing-worker/**", "client/**"],
  "context_refs": ["PROJECT_BRIEF.md", "orchestrator/src/waves/locks.ts"],
  "acceptance_criteria": [
    "createWorktree: git worktree add --detach (без новых веток), cleanup удаляет worktree",
    "commitWorktree/worktreeDiff: коммит и патч относительно base",
    "integrateWave: последовательные merge --squash + ОДИН коммит волны (атомарно, ТЗ §7.4); конфликт → merge --abort + reset до чистого HEAD, ok:false (ТЗ §7.5)",
    "Грязное интеграционное дерево → DIRTY_INTEGRATION_REPO (предусловие честно)",
    "Тесты на временном fixture-репозитории: disjoint → один коммит с обоими файлами; conflict → FAILED и дерево не тронуто"
  ],
  "rollback_strategy": "git restore orchestrator/src/waves/worktree.ts orchestrator/src/waves/worktree.test.ts docs/API.md",
  "budget": { "max_tokens": 8000, "max_cost_usd": 0.10, "max_attempts": 3 },
  "human_approval": false,
  "model_role": "coder",
  "agent_report": {
    "summary": "Изолированные worktree (detached, без веток) + атомарный мерж волны: createWorktree/cleanup, commitWorktree, worktreeDiff, integrateWave (merge --squash каждого коммита + ОДИН коммит волны; конфликт → abort+reset, HEAD и дерево нетронуты = волна FAILED по ТЗ 7.5; грязное дерево → DIRTY_INTEGRATION_REPO). Fixture-репозитории временные, сессионный репозиторий не затронут.",
    "commands_run": [
      "npx tsx --test src/waves/worktree.test.ts — 6/6 pass",
      "npx tsc --noEmit -p tsconfig.json — OK"
    ],
    "needs_info_questions": []
  }
}
---

# Наряд W11-002: изолированные worktree + атомарный мерж волны (ТЗ §7.3–7.5)

## Цель
Параллельные агенты работают в изолированных git worktree (detached — без веток);
все гейты зелёные → атомарный мерж волны одним коммитом; конфликт → волна FAILED,
интеграционное дерево остаётся нетронутым. Волна не готова частично.

## Amendment (раскрыт до старта)
docs/API.md MODIFY (гейт 10). Fixture-репозитории тестов — временные (mkdtemp),
сесссионный репозиторий не затрагивается; ветки не создаются (--detach).

## Отчёт
agent_report: null (заполняется при REVIEW/DONE).
