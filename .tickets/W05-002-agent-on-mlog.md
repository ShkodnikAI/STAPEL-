---
{
  "id": "W05-002",
  "wave_id": "W05_REBASE",
  "priority": "P0",
  "status": "DONE",
  "requires": ["W05-001"],
  "tags": ["metalogos", "rebase", "agent"],
  "target_files": [
    { "path": "orchestrator/src/mlog/agent.ts", "action": "CREATE" },
    { "path": "orchestrator/src/mlog/agent.test.ts", "action": "CREATE" },
    { "path": "docs/METALOGOS_AUDIT.md", "action": "MODIFY" },
    { "path": "docs/METALOGOS_EXTENSIONS.md", "action": "MODIFY" }
  ],
  "forbidden_files": ["workers/billing-worker/**"],
  "context_refs": ["docs/METALOGOS_AUDIT.md", "orchestrator/src/mlog/client.ts"],
  "acceptance_criteria": [
    "buildAgentSource: llm-блок mlog (providers с key: env(...), failover: auto, circuit_breaker, timeout) — маршрутизация и breaker НАТИВНЫЕ, не самописные",
    "learnable pattern: prompt, context-литерал (Markdown-срез до MX-001), context_strategy: compress, max_context_tokens, model-алиас",
    "Секреты только через env() mlog (нативная секрет-опакость); экранирование кавычек/переносов",
    "check сгенерированного кода зелёный; run без ключей → честный отказ, не тихая деградация",
    "Аудит исправлен: failover+circuit breaker ЕСТЬ (SmartRouter, наряд №4); MX-002 сужен до непроверенного прогонами"
  ],
  "rollback_strategy": "git restore orchestrator/src/mlog/agent.ts orchestrator/src/mlog/agent.test.ts docs/METALOGOS_AUDIT.md docs/METALOGOS_EXTENSIONS.md",
  "budget": { "max_tokens": 8000, "max_cost_usd": 0.10, "max_attempts": 3 },
  "human_approval": false,
  "model_role": "coder",
  "agent_report": {
    "summary": "Агентный шаг = .mlog с нативным llm-блоком (providers с key: env(...), failover: auto, circuit_breaker, timeout), learnable pattern с context_strategy: compress и model-алиасом; Markdown-срез — context-литерал до MX-001; экранирование литералов. check сгенерированного кода зелёный; run без ключей — честный отказ. Аудит исправлен openly: failover+breaker ЕСТЬ (SmartRouter, наряд №4); MX-002 сужен до retryable-набора 403 и UI-событий. 5 тестов (3 против реального бинаря) + tsc.",
    "commands_run": [
      "MLOG_BIN=… npx tsx --test src/mlog/agent.test.ts — 5/5 pass",
      "npx tsc --noEmit -p orchestrator — OK"
    ],
    "needs_info_questions": []
  }
}
---

# Наряд W05-002: агентный шаг на mlog (нативные routing/breaker/сжатие)

## Цель
Шаг агента Стапеля = .mlog: llm-блок с провайдерами/failover/circuit_breaker (нативные),
learnable pattern с context_strategy: compress. Самописный router остаётся временным
адаптером только до MX-002 (сужен после исправления аудита).

## Исправление аудита (раскрыто до завершения)
Первая версия аудита объявила цепочку+breaker отсутствующими — ошибка: grammar.pest
(llm_decl, failover, circuit_breaker) и src/llm.rs (SmartRouter, наряд №4, half-open
recovery) + tests/naryad_880_failover_coverage.rs доказывают наличие. MX-002 сужен до:
retryable-набор {429,403,5xx,timeout} по ТЗ §9 и UI-события — подтвердить прогонами или
доработать. Исправление вносится этим нарядом openly.

## Зависимости
Нет новых npm: node-stdlib + MlogClient (W05-001).

## Отчёт
agent_report: null (заполняется при REVIEW/DONE).
