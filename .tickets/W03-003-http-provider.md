---
{
  "id": "W03-003",
  "wave_id": "W03_M3",
  "priority": "P0",
  "status": "DONE",
  "requires": ["W03-001"],
  "tags": ["router", "providers", "security"],
  "target_files": [
    { "path": "orchestrator/src/router/http-provider.ts", "action": "CREATE" },
    { "path": "orchestrator/src/router/http-provider.test.ts", "action": "CREATE" },
    { "path": "orchestrator/tsconfig.json", "action": "CREATE" },
    { "path": "orchestrator/package.json", "action": "MODIFY" },
    { "path": "orchestrator/package-lock.json", "action": "MODIFY" }
  ],
  "forbidden_files": ["workers/billing-worker/**", "orchestrator/src/auth/**"],
  "context_refs": ["PROJECT_BRIEF.md", "orchestrator/src/router/types.ts"],
  "acceptance_criteria": [
    "OpenAI-совместимый запрос: POST /chat/completions, Bearer из env, max_tokens из наряда",
    "Классификация: 429/403/5xx retryable; 400/401 не-retryable; обрыв/таймаут → 'timeout'",
    "usage ответа → input/output токены для ledger",
    "Секрет не логируется: сообщения ошибок без ключа; отсутствие env → SECRET_MISSING (401, не-retryable)",
    "Тесты против локального stub-сервера (node:http), внешних вызовов нет",
    "orchestrator tsc --noEmit чистый (tsconfig + @types/node, amendment)"
  ],
  "rollback_strategy": "git restore orchestrator/src/router/http-provider.ts orchestrator/src/router/http-provider.test.ts",
  "budget": { "max_tokens": 6000, "max_cost_usd": 0.08, "max_attempts": 3 },
  "human_approval": false,
  "model_role": "coder",
  "agent_report": {
    "summary": "HttpProvider: POST /chat/completions (OpenAI-совместимый), Bearer из env по имени переменной, max_tokens из запроса, AbortSignal.timeout; классификация 429/403/5xx retryable, 400/401 не-retryable, обрыв → 'timeout'; usage → токены для ledger. SECRET_MISSING (401) при отсутствии env; сообщения ошибок без ключа. 5 тестов против локального node:http stub-сервера — зелёные (после фикса маршрутизации stub, раскрыто в теле), внешних вызовов нет. orchestrator tsc --noEmit чистый (tsconfig + @types/node, amendment).",
    "commands_run": [
      "npx tsx --test src/router/http-provider.test.ts — 5/5 pass"
    ],
    "needs_info_questions": []
  }
}
---

# Наряд W03-003: HTTP-провайдер (OpenAI-совместимый)

## Цель
Реальный транспорт Model Router: fetch + timeout + классификация отказов + usage.
Секреты — только env (имя переменной в конфиге), в коде и логах их нет.

## Зависимости
Нет новых runtime: node-stdlib (fetch, AbortSignal.timeout, node:http в тестах).

## Amendment (раскрыт до завершения, 2026-12-06)
orchestrator до сих пор не typecheck-ился: добавлены orchestrator/tsconfig.json (CREATE)
и devDep @types/node (package.json + lock MODIFY). Обоснование: tsc --noEmit по всему
orchestrator — evidence качества волны M3, а не только тесты.

## Найденное и исправленное при проверке
Stub-сервер в тестах маршрутизировал по точному пути, а провайдер добавляет
/chat/completions — все запросы падали в ветку 500 (3/5 теста красные).
Исправлено: маршрутизация по первому сегменту пути. До фикса коммита не было.
Первый tsc orchestrator также выявил конфликт `_note` (string) с индексной сигнатурой
PriceTable в ledger.ts (target W03-002): метаданные отделены деструктуризацией от таблицы
цен (cross-ticket фикс, раскрыт здесь; тесты W03-002 перезапущены — зелёные).

## Отчёт
agent_report: null (заполняется при REVIEW/DONE).
