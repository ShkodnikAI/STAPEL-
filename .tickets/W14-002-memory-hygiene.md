---
{
  "id": "W14-002",
  "wave_id": "W14_PATTERNS",
  "priority": "P1",
  "status": "DONE",
  "requires": [],
  "tags": [
    "memory",
    "hygiene",
    "clean-room"
  ],
  "target_files": [
    {
      "path": "orchestrator/src/memory/hygiene.ts",
      "action": "CREATE"
    },
    {
      "path": "orchestrator/src/memory/hygiene.test.ts",
      "action": "CREATE"
    },
    {
      "path": "orchestrator/src/memory/markdown.ts",
      "action": "MODIFY"
    },
    {
      "path": "orchestrator/src/memory/markdown.test.ts",
      "action": "MODIFY"
    }
  ],
  "forbidden_files": [
    "orchestrator/src/memory/checkpoint.ts",
    "orchestrator/src/memory/hot-swap.ts",
    "orchestrator/src/router/**",
    ".gates/**",
    "workers/billing-worker/**",
    "client/**",
    "src/billing/**"
  ],
  "context_refs": [
    "patterns/agent-memory-hygiene.yaml",
    "orchestrator/src/memory/markdown.ts",
    "orchestrator/src/memory/hot-swap.ts"
  ],
  "acceptance_criteria": [
    "Admission rule: в память принимаются только записи, меняющие поведение будущих сессий (предпочтения/факты окружения/действующие ограничения); записи о завершённой работе без руководства отклоняются",
    "delete-on-completion: pruneCompleted удаляет work-log записи без руководства; поведенческие записи, записи с руководством и операционные события журнала (step N:, frontier-protected) сохраняются",
    "MarkdownMemory.rewriteJournal: атомарная перезапись tmp+rename+fsync, .tmp не остаётся; appendJournal остаётся append-only",
    "MemoryHygiene.remember пишет только принятые записи; отклонённые в журнал не попадают",
    "Существующие 4 теста markdown остаются зелёными; clean-room: собственная реализация по описанию паттерна"
  ],
  "rollback_strategy": "git restore orchestrator/src/memory/hygiene.ts orchestrator/src/memory/hygiene.test.ts orchestrator/src/memory/markdown.ts orchestrator/src/memory/markdown.test.ts",
  "budget": {
    "max_tokens": 8000,
    "max_cost_usd": 0.1,
    "max_attempts": 3
  },
  "human_approval": false,
  "model_role": "coder",
  "agent_report": {
    "summary": "Agent-memory-hygiene реализован (clean-room): hygiene.ts — classifyMemoryEntry (behavioral/worklog/operational/unknown; руководство важнее worklog-маркера), admitEntry (behavioral принимается; worklog без руководства → WORKLOG_NO_GUIDANCE; operational → событие журнала фабрики; unknown → fail-closed отклонение), pruneCompleted (delete-on-completion: удаляет только доказанный work-log; operational step N: и unknown сохраняются, порядок цел), MemoryHygiene.remember/prune. MarkdownMemory.rewriteJournal — атомарная перезапись tmp+fsync+rename для prune; appendJournal остаётся append-only. После prune требуется новый чекпоинт (frontier пересчитывается) — раскрыто в limitations #24.",
    "commands_run": [
      "npx tsx --test src/memory/hygiene.test.ts (7/7)",
      "npx tsx --test src/memory/markdown.test.ts (5/5)",
      "npx tsc --noEmit -p tsconfig.json (OK)",
      "MLOG_BIN=... npx tsx --test src/**/*.test.ts (166/166)"
    ]
  }
}
---

# Наряд W14-002: agent-memory-hygiene (паттерн №5, MEMORY.md)

## Цель
Реализовать approved-by-human паттерн `agent-memory-hygiene` (clean-room,
mjolnir@41e4a970): память хранит только меняющее поведение; work-log — в git/трекер.

## Объём
Только memory/hygiene + markdown (rewriteJournal). checkpoint/hot-swap —
параллельный наряд W14-001. Docs — W14-003 после мержа волны.

## Отчёт
См. agent_report во frontmatter.
