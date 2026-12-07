---
{
  "id": "W14-001",
  "wave_id": "W14_PATTERNS",
  "priority": "P1",
  "status": "DONE",
  "requires": [],
  "tags": [
    "memory",
    "hot-swap",
    "clean-room"
  ],
  "target_files": [
    {
      "path": "orchestrator/src/memory/checkpoint.ts",
      "action": "CREATE"
    },
    {
      "path": "orchestrator/src/memory/checkpoint.test.ts",
      "action": "CREATE"
    },
    {
      "path": "orchestrator/src/memory/hot-swap.ts",
      "action": "MODIFY"
    },
    {
      "path": "orchestrator/src/memory/hot-swap.test.ts",
      "action": "MODIFY"
    }
  ],
  "forbidden_files": [
    "orchestrator/src/memory/markdown.ts",
    "orchestrator/src/memory/hygiene.ts",
    "orchestrator/src/router/**",
    ".gates/**",
    "workers/billing-worker/**",
    "client/**",
    "src/billing/**"
  ],
  "context_refs": [
    "patterns/verified-checkpoint-move.yaml",
    "orchestrator/src/memory/hot-swap.ts",
    "orchestrator/src/memory/markdown.ts"
  ],
  "acceptance_criteria": [
    "Чекпоинт: манифест checkpoint.json с SHA-256 и размером каждой полезной нагрузки (allowlist CONTEXT.md/MEMORY.md/state.json); учётные данные (.env/секреты/конфиг провайдеров) в архив не попадают",
    "Потоковая верификация: sha256 считается чанками без материализации файла целиком; verifyCheckpoint сверяет хеши после передачи и frontier журнала (принятый префикс событий)",
    "copyCheckpoint: перенос манифеста+нагрузок, verify после копирования; повреждение нагрузки → ok=false с именем записи",
    "FactorySession.verifiedSwap: pause → checkpoint → verify → swap только после ok; провал verify → CHECKPOINT_VERIFY_FAILED, старый роутер нетронут",
    "Существующие 4 теста hot-swap остаются зелёными; clean-room: собственная реализация по описанию паттерна"
  ],
  "rollback_strategy": "git restore orchestrator/src/memory/checkpoint.ts orchestrator/src/memory/checkpoint.test.ts orchestrator/src/memory/hot-swap.ts orchestrator/src/memory/hot-swap.test.ts",
  "budget": {
    "max_tokens": 8000,
    "max_cost_usd": 0.1,
    "max_attempts": 3
  },
  "human_approval": false,
  "model_role": "coder",
  "agent_report": {
    "summary": "Verified-checkpoint-move реализован (clean-room): checkpoint.ts — манифест checkpoint.json с SHA-256 и размером каждой нагрузки; sha256Stream считает хеш чанками 64 KiB без материализации файла; allowlist CONTEXT.md/MEMORY.md/state.json — .env/секреты/конфиги провайдеров в архив не попадают; журнал append-only — его запись хеширует принятый префикс (frontier): append после чекпоинта допустим, подмена префикса → MEMORY.md:frontier; copyCheckpoint переносит нагрузки+манифест и верифицирует ПОСЛЕ передачи. FactorySession.verifiedSwap: pause → checkpoint → verify → swap только после ok; провал → CHECKPOINT_VERIFY_FAILED, старый роутер нетронут (teardown после verify). Инжектируемый verify для тестов.",
    "commands_run": [
      "npx tsx --test src/memory/checkpoint.test.ts (7/7)",
      "npx tsx --test src/memory/hot-swap.test.ts (6/6, включая провал verify → старый провайдер работает)",
      "npx tsc --noEmit -p tsconfig.json (OK)",
      "MLOG_BIN=... npx tsx --test src/**/*.test.ts (166/166)",
      "dry-run planWave + LockMatrix: батчи [[W14-001,W14-002],[W14-003]]"
    ]
  }
}
---

# Наряд W14-001: verified-checkpoint-move (паттерн №3, hot-swap)

## Цель
Реализовать approved-by-human паттерн `verified-checkpoint-move` (clean-room,
mjolnir@41e4a970): смена провайдера только после проверенного чекпоинта.

## Объём
Только memory/checkpoint + hot-swap. markdown.ts/hygiene — параллельный наряд
W14-002. Docs — W14-003 после мержа волны.

## Отчёт
См. agent_report во frontmatter.
