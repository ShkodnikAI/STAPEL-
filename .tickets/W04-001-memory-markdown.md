---
{
  "id": "W04-001",
  "wave_id": "W04_M4",
  "priority": "P0",
  "status": "DONE",
  "requires": ["W01-003"],
  "tags": ["memory", "metalogos"],
  "target_files": [
    { "path": "orchestrator/src/memory/markdown.ts", "action": "CREATE" },
    { "path": "orchestrator/src/memory/markdown.test.ts", "action": "CREATE" },
    { "path": "docs/METALOGOS_EXTENSIONS.md", "action": "CREATE" }
  ],
  "forbidden_files": ["workers/billing-worker/**", "orchestrator/src/auth/**"],
  "context_refs": ["PROJECT_BRIEF.md", "docs/PROJECT_CHARTER.md"],
  "acceptance_criteria": [
    "MarkdownMemory: CONTEXT.md (секции ##) + MEMORY.md (append-only журнал), атомарная запись tmp+rename+fsync",
    "updateSection сохраняет остальные секции; журнал append-only, порядок сохраняется",
    "flush() fsyncит оба файла — вызывается перед сжатием (W04-002)",
    "docs/METALOGOS_EXTENSIONS.md создан по правилу ТЗ (не обходить костылём): аудит NEEDS_INFO, план доработок, что нужно от владельца"
  ],
  "rollback_strategy": "git restore orchestrator/src/memory docs/METALOGOS_EXTENSIONS.md",
  "budget": { "max_tokens": 7000, "max_cost_usd": 0.09, "max_attempts": 3 },
  "human_approval": false,
  "model_role": "coder",
  "agent_report": {
    "summary": "MarkdownMemory: CONTEXT.md (секции ##) + MEMORY.md append-only; атомарная запись tmp+rename+fsync; updateSection сохраняет остальные секции; flush() fsyncит оба файла (основа сжатия/hot-swap). docs/METALOGOS_EXTENSIONS.md создан по правилу ТЗ: аудит NEEDS_INFO (доступа к Metalogos нет), наряды MX-000…MX-004, швы ядра готовы к upstream. 4 теста + tsc orchestrator чистый.",
    "commands_run": [
      "npx tsx --test src/memory/markdown.test.ts — 4/4 pass",
      "npx tsc --noEmit -p orchestrator — OK"
    ],
    "needs_info_questions": [
      "Доступ к Metalogos: URL репо/API + версия, ключ через env, обязательный слой для MVP (см. docs/METALOGOS_EXTENSIONS.md)"
    ]
  }
}
---

# Наряд W04-001: память Markdown + METALOGOS_EXTENSIONS

## Цель
Провайдер памяти Markdown (ТЗ §память): CONTEXT.md — сжатое состояние для модели,
MEMORY.md — журнал. Атомарность и flush на диск — основа для сжатия и hot-swap.

## Metalogos-правило (ТЗ строка 222)
Доступа к Metalogos в песочнице нет → аудит NEEDS_INFO; всё недостающее фиксируется
в docs/METALOGOS_EXTENSIONS.md как наряды на доработку, а не костыли в ядре.
Швы ядра (Provider, MarkdownMemory, gate-runner) — кандидаты на upstream.

## Зависимости
Нет новых: node-stdlib (fs, path).

## Отчёт
agent_report: null (заполняется при REVIEW/DONE).
