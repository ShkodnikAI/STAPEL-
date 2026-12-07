---
{
  "id": "M10-004",
  "wave_id": "M10",
  "priority": "P1",
  "status": "DONE",
  "requires": [],
  "tags": [
    "ui",
    "attention",
    "pattern"
  ],
  "target_files": [
    {
      "path": "client/src/components/attention.ts",
      "action": "CREATE"
    },
    {
      "path": "client/src/components/attention.test.ts",
      "action": "CREATE"
    },
    {
      "path": "client/src/components/AttentionQueue.tsx",
      "action": "CREATE"
    },
    {
      "path": "client/package.json",
      "action": "MODIFY"
    }
  ],
  "forbidden_files": [
    "client/src/app.tsx",
    "client/src/canvas/**",
    "orchestrator/**",
    "workers/**",
    ".gates/**",
    "src/billing/**"
  ],
  "context_refs": [
    "patterns/needs-attention-queue.yaml",
    "client/src/components/AuthGate.tsx",
    "client/package.json"
  ],
  "acceptance_criteria": [
    "Карточка №4 (approved-by-human): приоритет failed > unreachable > needs-input > unread; работающая сессия внимания не требует",
    "nextAttention: переход к следующей требующей внимания сессии одной командой (детерминированный порядок)",
    "markRead снимает только unread: failed/unreachable/needs-input прочтением не сбрасываются",
    "Чистая логика attention.ts + компонент AttentionQueue.tsx (палитра DESIGN_SPECS); тесты добавлены в client test script",
    "client test/typecheck зелёные; app.tsx не меняется (интеграция в app — отдельный наряд)"
  ],
  "rollback_strategy": "git restore client/src/components/attention.ts client/src/components/attention.test.ts client/src/components/AttentionQueue.tsx client/package.json",
  "budget": {
    "max_tokens": 6000,
    "max_cost_usd": 0.08,
    "max_attempts": 3
  },
  "human_approval": false,
  "model_role": "coder",
  "agent_report": {
    "summary": "Карточка №4: attention.ts (приоритет failed>unreachable>needs-input>unread, nextAttention, markRead снимает только unread) + AttentionQueue.tsx; test script клиента расширен. app.tsx не тронут.",
    "commands_run": [
      "npm test (client 21/21, attention 7/7)",
      "npx tsc --noEmit (чистый)"
    ]
  }
}
---

# Наряд M10-004: карточка №4 needs-attention-queue (L1)

## Цель
Очередь внимания: приоритеты состояний, next-attention одной командой,
прочтение снимает только unread. Паттерн approved-by-human (all5_w13).

## Объём
client/src/components/attention.* + AttentionQueue.tsx + test script.
Параллельно с M10-001/002/003. Docs — M10-006.

## Отчёт
См. agent_report во frontmatter.
