---
{
  "id": "W03-001",
  "wave_id": "W03_M3",
  "priority": "P0",
  "status": "DONE",
  "requires": ["W01-004"],
  "tags": ["router", "resilience"],
  "target_files": [
    { "path": "orchestrator/src/router/types.ts", "action": "CREATE" },
    { "path": "orchestrator/src/router/circuit.ts", "action": "CREATE" },
    { "path": "orchestrator/src/router/router.ts", "action": "CREATE" },
    { "path": "orchestrator/src/router/providers.ts", "action": "CREATE" },
    { "path": "orchestrator/src/router/router.test.ts", "action": "CREATE" }
  ],
  "forbidden_files": ["workers/billing-worker/**", "orchestrator/src/auth/**"],
  "context_refs": ["PROJECT_BRIEF.md", "docs/PROJECT_CHARTER.md"],
  "acceptance_criteria": [
    "Manual: жёсткий выбор модели на роль; отсутствие маппинга → MANUAL_MAPPING_MISSING, не импровизация",
    "Priority: 429/403/5xx/timeout → следующий в цепочке; событие fallback_used для UI",
    "Circuit Breaker: после порога провалов провайдер пропускается; по cooldown half-open; успех → provider_recovered",
    "Не-retryable ошибки (400/401) останавливают цепочку immediately",
    "Исчерпание цепочки → ROUTER_EXHAUSTED с журналом попыток; токены каждой попытки учтены"
  ],
  "rollback_strategy": "git restore orchestrator/src/router",
  "budget": { "max_tokens": 8000, "max_cost_usd": 0.10, "max_attempts": 3 },
  "human_approval": false,
  "model_role": "coder",
  "agent_report": {
    "summary": "ModelRouter: manual (MANUAL_MAPPING_MISSING без импровизации) и priority (429/403/5xx/timeout/network → fallback, событие fallback_used); CircuitBreaker closed/open/half-open с cooldown и событиями provider_unavailable/provider_recovered/attempt_skipped для UI; не-retryable (400/401) стоп; ROUTER_EXHAUSTED с журналом попыток и токенами. 7 тестов — зелёные. Новых зависимостей нет.",
    "commands_run": [
      "npx tsx --test src/router/router.test.ts — 7/7 pass"
    ],
    "needs_info_questions": []
  }
}
---

# Наряд W03-001: Model Router (manual + priority + circuit breaker)

## Цель
Смена модели без потери состояния (боль B1): маршрутизация по роли, fallback-цепочка,
circuit breaker с событиями для UI-уведомлений.

## Зависимости
Нет новых: node-stdlib. Провайдеры здесь — интерфейс и тестовые двойки;
реальный HTTP-провайдер — наряд W03-003 (локальный stub-сервер в тестах).

## Правила
- Менять только target_files; выход за них — отклонение наряда до мержа.

## Отчёт
agent_report: null (заполняется при REVIEW/DONE).
