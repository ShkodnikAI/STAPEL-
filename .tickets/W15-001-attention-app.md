---
{
  "id": "W15-001",
  "wave_id": "W15",
  "priority": "P1",
  "status": "DONE",
  "requires": [],
  "tags": [
    "ui",
    "attention",
    "integration"
  ],
  "target_files": [
    {
      "path": "client/src/components/session-store.ts",
      "action": "CREATE"
    },
    {
      "path": "client/src/components/session-store.test.ts",
      "action": "CREATE"
    },
    {
      "path": "client/src/app.tsx",
      "action": "MODIFY"
    },
    {
      "path": "client/package.json",
      "action": "MODIFY"
    }
  ],
  "forbidden_files": [
    "client/src/components/attention.ts",
    "client/src/components/attention.test.ts",
    "client/src/components/AttentionQueue.tsx",
    "client/src/canvas/**",
    "orchestrator/**",
    "workers/**",
    ".gates/**",
    "docs/**"
  ],
  "context_refs": [
    "patterns/needs-attention-queue.yaml",
    "client/src/components/attention.ts",
    "client/src/components/AttentionQueue.tsx",
    "client/src/app.tsx",
    "docs/limitations.md"
  ],
  "acceptance_criteria": [
    "AttentionQueue отрендерен в app.tsx: onOpen открывает сессию и применяет markRead (снимает только unread), onNext — nextAttention одной командой",
    "session-store.ts — чистая логика: parseSessions (fail-closed валидация id/title/state, дубликаты id отклоняются), serializeSessions (детерминированный), openSession, load/save через инъектируемое хранилище (localStorage в App)",
    "Сессии персистентны между перезагрузками (localStorage, ключ stapel.sessions.v1); повреждённое хранилище/импорт → пустой список/ошибка без падения",
    "Источник данных честный: импорт JSON-состояния сессий + экспорт; демо-сессии не выдумываются; живой фид оркестратора НЕ подключён (limitations #28)",
    "attention.ts / AttentionQueue.tsx не меняются; тесты session-store добавлены в client test script; client test/typecheck зелёные"
  ],
  "rollback_strategy": "git restore client/src/app.tsx client/package.json && rm -f client/src/components/session-store.ts client/src/components/session-store.test.ts",
  "budget": {
    "max_tokens": 8000,
    "max_cost_usd": 0.1,
    "max_attempts": 3
  },
  "human_approval": false,
  "model_role": "coder",
  "agent_report": {
    "summary": "Интеграция AttentionQueue в app.tsx: очередь в сайдбаре, onOpen/onNext применяют markRead (снимает только unread); session-store.ts (parseSessions fail-closed, serializeSessions детерминированный, openSession, load/save через инъектируемое хранилище); localStorage-персистентность + импорт/экспорт JSON; живой фид оркестратора не подключён (limitations #28). attention.ts/AttentionQueue.tsx не тронуты.",
    "commands_run": [
      "npm --prefix client test (31/31, session-store 10/10)",
      "npx tsc --noEmit (client, чистый)"
    ]
  }
}
---

# Наряд W15-001: интеграция AttentionQueue в app.tsx (L1)

## Цель
Закрыть долг M10-004 (limitations #28): очередь внимания живёт в приложении.
App владеет состоянием сессий (localStorage + импорт/экспорт JSON), компонент
AttentionQueue рендерится в сайдбаре; прочтение снимает только unread.

## Объём
client/src/components/session-store.* (чистая логика + тесты), app.tsx (тонкая
проводка), test script клиента. Логика приоритетов attention.ts не трогается.
Параллельно с W15-002/003/004. Docs — W15-005.

## Отчёт
См. agent_report во frontmatter.
