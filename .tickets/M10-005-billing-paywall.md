---
{
  "id": "M10-005",
  "wave_id": "M10",
  "priority": "P1",
  "status": "NEEDS_INFO",
  "requires": [],
  "tags": [
    "billing",
    "monetization"
  ],
  "target_files": [
    {
      "path": "workers/billing-worker/**",
      "action": "MODIFY"
    }
  ],
  "forbidden_files": [
    "orchestrator/**",
    "client/**",
    "workers/design-worker/**",
    "workers/gtm-worker/**"
  ],
  "context_refs": [
    "docs/MONETIZATION.md",
    "patterns/monetization-paywall.yaml",
    "docs/PROJECT_CHARTER.md"
  ],
  "acceptance_criteria": [
    "PaywallGate: единая authorize(user, feature), can_use для UI + серверная перепроверка, отказ = PAYWALL_REQUIRED",
    "Entitlement-матрица по аппрувленному §3 MONETIZATION (Free/Maker/Studio + intake_diagnosis)",
    "Истина о тарифе только через вебхук провайдера: подпись + идемпотентность по event_id; клиент тариф не пишет",
    "billing-гейты: entitlement_coverage, webhook_signature, idempotency, no_client_tier_write",
    "human_approval: true, роль billing-coder, temperature 0.0; код не пишется до закрытия NEEDS_INFO"
  ],
  "rollback_strategy": "git restore workers/billing-worker/",
  "budget": {
    "max_tokens": 10000,
    "max_cost_usd": 0.15,
    "max_attempts": 3
  },
  "human_approval": true,
  "model_role": "billing-coder",
  "agent_report": {
    "summary": "NEEDS_INFO: матрица и границы Free аппрувлены (matrix_free=approve, 2026-12-07); цены/провайдер/триал отложены (billing_values=defer_prices). Billing-код не пишется до решения владельца (MONETIZATION §5).",
    "commands_run": []
  }
}
---

# Наряд M10-005: billing-worker (PaywallGate) — NEEDS_INFO

## Статус
Матрица и границы Free аппрувлены владельцем 2026-12-07 (matrix_free=approve).
Цены/провайдер/триал отложены (billing_values=defer_prices) → код не пишется.
Разблокировка: владелец задаёт цены, валюту, провайдера и условия триала.


## NEEDS_INFO — вопросы владельцу
- Цены Maker/Studio/intake_diagnosis и валюта — владелец отложил (defer_prices, 2026-12-07): цифр нет, выдумывать запрещено (§14)
- Платёжный провайдер для RU-рынка — не выбран
- Триал: длительность и условия — не заданы

## Отчёт
См. agent_report во frontmatter.
