---
{
  "id": "W13-002",
  "wave_id": "W13_PATTERNS",
  "priority": "P0",
  "status": "DONE",
  "requires": [],
  "tags": [
    "router",
    "budget",
    "clean-room"
  ],
  "target_files": [
    {
      "path": "orchestrator/src/router/quota.ts",
      "action": "CREATE"
    },
    {
      "path": "orchestrator/src/router/quota.test.ts",
      "action": "CREATE"
    },
    {
      "path": "orchestrator/src/router/router.ts",
      "action": "MODIFY"
    },
    {
      "path": "orchestrator/src/router/types.ts",
      "action": "MODIFY"
    }
  ],
  "forbidden_files": [
    "orchestrator/src/gate-runner/**",
    ".gates/**",
    "workers/billing-worker/**",
    "client/**",
    "src/billing/**"
  ],
  "context_refs": [
    "patterns/quota-runway-routing.yaml",
    "docs/COMPETITIVE_ANALYSIS.md",
    "orchestrator/src/router/router.ts",
    "orchestrator/src/budget/ledger.ts"
  ],
  "acceptance_criteria": [
    "QuotaWindow/QuotaReport: остаток из percent или used/limit; quotaScore = min по окнам (remaining/sustainable pace, кап 4); сброс прошёл → окно не ограничивает; исчерпано → 0; нет данных → null",
    "Тиры rankCandidates: подписка-с-запасом (runway + резервный пол 1%) → unknown/stale → usage по estimatedCostUsd → подписка без runway; исчерпанные исключаются с resumeAt",
    "scheduleQuotaResume: автопродолжение только при надёжном сбросе ≤16 ч (+60 с grace); usage/unknown/нет сброса → undefined",
    "Ошибка провайдера НЕ меняет квоту (recordProviderError — no-op, ошибки идут в circuit breaker)",
    "ModelRouter: опциональный quota-advisor переставляет priority-цепочку и откладывает исчерпанных (событие quota_deferred); manual и режим без quota не меняются; существующие 7 тестов роутера зелёные",
    "Clean-room: собственная реализация; runway в % окна (адаптация, не USD-специфика mjolnir)"
  ],
  "rollback_strategy": "git restore orchestrator/src/router/quota.ts orchestrator/src/router/quota.test.ts orchestrator/src/router/router.ts orchestrator/src/router/types.ts",
  "budget": {
    "max_tokens": 8000,
    "max_cost_usd": 0.1,
    "max_attempts": 3
  },
  "human_approval": false,
  "model_role": "coder",
  "agent_report": {
    "summary": "Quota-runway роутинг реализован: QuotaWindow/QuotaReport (остаток percent или used/limit), windowScore/quotaScore (sustainable pace, кап 4, сброс прошёл → не ограничивает, исчерпано → 0, нет данных → null), hasRunway (резервный пол 1%), rankCandidates (тиры подписка-с-запасом → unknown/stale → usage по цене → без runway; исчерпанные deferred с resumeAt), scheduleQuotaResume (надёжный сброс ≤16 ч + 60 с grace, иначе undefined), QuotaTracker (recordProviderError — no-op: ошибка ≠ исчерпание). ModelRouter: опциональный quota-advisor переставляет priority-цепочку и откладывает исчерпанных (событие quota_deferred); manual и режим без quota не изменены. Отчёты caller-supplied, авто-поллинга нет (limitations #22). Clean-room: собственная реализация, runway в % окна — адаптация под OpenAI-compatible API.",
    "commands_run": [
      "npx tsx --test src/router/quota.test.ts (14/14)",
      "npx tsx --test src/router/router.test.ts (7/7, поведение без quota не изменилось)",
      "npx tsc --noEmit -p tsconfig.json (OK)",
      "MLOG_BIN=... npx tsx --test src/**/*.test.ts (149/149)",
      "npx tsx src/gate-runner/runner.ts (10 гейтов PASS)"
    ]
  }
}
---

# Наряд W13-002: quota-runway роутинг (паттерн №2, Router + Budget)

## Цель
Реализовать approved-by-human паттерн `quota-runway-routing` (clean-room,
mjolnir@41e4a970): проактивный выбор провайдера по квотным окнам вместо
реактивного fallback. Боль B1 (лимиты/блокировки).

## Объём
Только router/ (quota.ts + интеграция в ModelRouter). Gate-runner не трогается
(параллельный наряд W13-001). Docs/API.md — наряд W13-003 после мержа волны.

## Отчёт
См. agent_report во frontmatter.
