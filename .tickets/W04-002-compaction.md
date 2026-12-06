---
{
  "id": "W04-002",
  "wave_id": "W04_M4",
  "priority": "P0",
  "status": "DONE",
  "requires": ["W04-001"],
  "tags": ["memory", "context"],
  "target_files": [
    { "path": "orchestrator/src/memory/compaction.ts", "action": "CREATE" },
    { "path": "orchestrator/src/memory/compaction.test.ts", "action": "CREATE" }
  ],
  "forbidden_files": ["workers/billing-worker/**", "orchestrator/src/auth/**"],
  "context_refs": ["PROJECT_BRIEF.md", "orchestrator/src/memory/markdown.ts"],
  "acceptance_criteria": [
    "В пределах бюджета — контекст не трогается, flush не вызывается",
    "Перед сжатием — flush на диск (ТЗ строка 207)",
    "Последние N токенов нетронуты; pinned-секции сохраняются целиком",
    "Сжатие: extractive (заголовки/буллеты) по умолчанию; хук summarizer-провайдера опционально",
    "Если сжатие не уменьшило объём — исходник восстанавливается (безопасность)"
  ],
  "rollback_strategy": "git restore orchestrator/src/memory/compaction.ts orchestrator/src/memory/compaction.test.ts",
  "budget": { "max_tokens": 6000, "max_cost_usd": 0.08, "max_attempts": 3 },
  "human_approval": false,
  "model_role": "coder",
  "agent_report": {
    "summary": "compactContext: в пределах бюджета не трогает и не flush-ит; при переполнении flush на диск до сжатия, последние N токенов нетронуты, pinned-секции целиком, extractive-выжимка (заголовки/буллеты) или хук summarizer-провайдера; если объём не уменьшился — исходник восстановлен. 5 тестов + tsc чистый.",
    "commands_run": [
      "npx tsx --test src/memory/compaction.test.ts — 5/5 pass",
      "npx tsc --noEmit -p orchestrator — OK"
    ],
    "needs_info_questions": []
  }
}
---

# Наряд W04-002: сжатие контекста

## Цель
ПРАВИЛО КОНТЕКСТА (ТЗ): модели передаётся CONTEXT.md + срез; при переполнении
окна — сжатие старой части, последние N токенов нетронуты, перед сжатием flush.

## Зависимости
Нет новых: node-stdlib + интерфейсы router/memory внутри L2.

## Отчёт
agent_report: null (заполняется при REVIEW/DONE).
