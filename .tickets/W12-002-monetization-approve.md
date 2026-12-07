---
{
  "id": "W12-002",
  "wave_id": "W12_RECON",
  "priority": "P0",
  "status": "DONE",
  "tags": ["monetization", "charter", "docs"],
  "target_files": [
    { "path": "docs/MONETIZATION.md", "action": "CREATE" },
    { "path": "docs/PROJECT_CHARTER.md", "action": "MODIFY" },
    { "path": "docs/limitations.md", "action": "MODIFY" },
    { "path": "docs/CONTEXT.md", "action": "MODIFY" },
    { "path": "CHANGELOG.md", "action": "MODIFY" }
  ],
  "forbidden_files": ["src/billing/**", "workers/billing-worker/**", "orchestrator/src/**", "client/**"],
  "context_refs": ["docs/PROJECT_CHARTER.md", "docs/ADDENDUM_01_INTAKE.md", "patterns/monetization-paywall.yaml", "PROJECT_BRIEF.md"],
  "acceptance_criteria": [
    "Устав §5: [ГИПОТЕЗА] → [ЧЕЛОВЕК] с датой и основанием (аппрув владельца в чате 2026-12-07)",
    "docs/MONETIZATION.md создан: модель [ЧЕЛОВЕК], тарифы/матрица [ГИПОТЕЗА], цены NEEDS_INFO — цифры не выдумываются (§14)",
    "Устав §7: пункт 3 закрыт, добавлен пункт 7 (аппрув clean-room карточек)",
    "Billing-код НЕ пишется: forbidden_files соблюдены, реализация — отдельным нарядом с тегом [billing] и human_approval",
    "limitations #20: модель утверждена, тарифы/провайдер NEEDS_INFO, billing-кода нет"
  ],
  "rollback_strategy": "git restore docs/MONETIZATION.md docs/PROJECT_CHARTER.md docs/limitations.md docs/CONTEXT.md CHANGELOG.md",
  "budget": { "max_tokens": 4000, "max_cost_usd": 0.05, "max_attempts": 3 },
  "human_approval": true,
  "model_role": "documenter",
  "agent_report": {
    "summary": "Аппрув владельца модели монетизации (чат 2026-12-07, опция «Утверждаю как в Уставе»): подписка на оркестратор + фиксированная платная приёмка-диагностика (intake_diagnosis). Устав §5 переведён [ГИПОТЕЗА] → [ЧЕЛОВЕК]; §7 п.3 закрыт, добавлен п.7 (аппрув карточек mjolnir). Создан docs/MONETIZATION.md: модель [ЧЕЛОВЕК]; тарифы и entitlement-матрица — черновик [ГИПОТЕЗА] на отдельный аппрув; цены/провайдер/триал — NEEDS_INFO (цифры не выдуманы, §14). Правила реализации зафиксированы из паттерна monetization-paywall (authorize, вебхук с подписью и идемпотентностью, PAYWALL_REQUIRED, защищённые пути, billing-coder, human_approval). Billing-код не тронут. Основание DONE: аппрув модели дан владельцем в чате 2026-12-07 (опция «Утверждаю как в Уставе»); тарифы/матрица остаются на отдельный аппрув.",
    "commands_run": [
      "гейт 05_docs_links — OK (ссылки MONETIZATION/Устав резолвятся)",
      "гейт 06_docs_claims — checked=9 missing=0 (claim W12-002 → docs/MONETIZATION.md)",
      "гейт 08_docs_no_hype — OK",
      "npx tsx src/gate-runner/runner.ts — 10 гейтов PASS"
    ],
    "needs_info_questions": [
      "Цены тарифов (Maker/Studio) и разовой intake_diagnosis?",
      "Платёжный провайдер для RU-рынка и валюта?",
      "Аппрув entitlement-матрицы и границ Free (MONETIZATION §3)?",
      "Триал: длительность и условия?"
    ]
  }
}
---

# Наряд W12-002: фиксация аппрува модели монетизации (Устав §5)

## Цель
Зафиксировать решение владельца от 2026-12-07: модель монетизации — подписка на
оркестратор + фиксированная платная приёмка-диагностика. Создать docs/MONETIZATION.md
(модель [ЧЕЛОВЕК], тарифы черновиком [ГИПОТЕЗА]), обновить Устав и limitations.

## Границы
Только docs. Billing-код (`src/billing/**`, `workers/billing-worker/**`) запрещён:
реализация PaywallGate — отдельный наряд M10 с тегом [billing], роль billing-coder,
human_approval: true, после аппрува тарифов/матрицы.

## Отчёт
agent_report заполнен выше. NEEDS_INFO: цены, провайдер, матрица, триал.
