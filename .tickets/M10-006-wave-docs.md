---
{
  "id": "M10-006",
  "wave_id": "M10",
  "priority": "P1",
  "status": "DONE",
  "requires": [
    "M10-001",
    "M10-002",
    "M10-003",
    "M10-004"
  ],
  "tags": [
    "docs",
    "wave-close"
  ],
  "target_files": [
    {
      "path": "docs/API.md",
      "action": "MODIFY"
    },
    {
      "path": "docs/CONTEXT.md",
      "action": "MODIFY"
    },
    {
      "path": "docs/ROADMAP.md",
      "action": "MODIFY"
    },
    {
      "path": "docs/limitations.md",
      "action": "MODIFY"
    },
    {
      "path": "docs/claims.json",
      "action": "MODIFY"
    },
    {
      "path": "docs/MONETIZATION.md",
      "action": "MODIFY"
    },
    {
      "path": "docs/budget-report.md",
      "action": "CREATE"
    },
    {
      "path": "CHANGELOG.md",
      "action": "MODIFY"
    },
    {
      "path": ".tickets/M10-001-design-orchestrator.md",
      "action": "MODIFY"
    },
    {
      "path": ".tickets/M10-002-gtm-honesty.md",
      "action": "MODIFY"
    },
    {
      "path": ".tickets/M10-003-budget-report.md",
      "action": "MODIFY"
    },
    {
      "path": ".tickets/M10-004-attention-queue.md",
      "action": "MODIFY"
    },
    {
      "path": ".tickets/M10-005-billing-paywall.md",
      "action": "MODIFY"
    },
    {
      "path": ".tickets/M10-006-wave-docs.md",
      "action": "MODIFY"
    }
  ],
  "forbidden_files": [
    "orchestrator/src/**",
    "workers/**/src/**",
    "client/src/**",
    ".gates/**"
  ],
  "context_refs": [
    "docs/CONTEXT.md",
    "docs/API.md",
    "docs/limitations.md",
    "docs/MONETIZATION.md"
  ],
  "acceptance_criteria": [
    "API.md: все новые public exports M10-001..004 (гейт 10)",
    "CONTEXT.md: секция M10 + шапка + «Следующий шаг»; ROADMAP: M10 закрыт кроме billing (NEEDS_INFO)",
    "MONETIZATION.md: §3 матрица → [ЧЕЛОВЕК] (аппрув 2026-12-07), §5 цены/провайдер/триал остаются NEEDS_INFO",
    "claims.json: новые утверждения только с evidence; limitations: границы design/gtm/budget/attention",
    "docs/budget-report.md: рендер BudgetReport на данных приёмочного прогона; CHANGELOG: секция M10",
    "Наряды M10 → DONE (кроме M10-005 NEEDS_INFO) с agent_report; гейты 01–11 PASS; валидатор нарядов VALID"
  ],
  "rollback_strategy": "git restore docs/ CHANGELOG.md .tickets/",
  "budget": {
    "max_tokens": 8000,
    "max_cost_usd": 0.1,
    "max_attempts": 3
  },
  "human_approval": false,
  "model_role": "documenter",
  "agent_report": {
    "summary": "Docs волны M10: API.md +31 export, claims 18 (+5), limitations #20 обновлён + #25–#28, MONETIZATION §3 → [ЧЕЛОВЕК], ROADMAP M10 DONE (billing NEEDS_INFO), CONTEXT, CHANGELOG, docs/budget-report.md (синтетический демо-прогон). Статусы M10-001..004/006 → DONE, M10-005 NEEDS_INFO.",
    "commands_run": [
      "python3 .gates/06_docs_claims.py (checked=18 missing=0)",
      "python3 .gates/10_docs_freshness.py (checked=250 missing=0)",
      "bash .gates/08_docs_no_hype.sh (OK)",
      "bash .gates/05_docs_links.sh (broken=0)",
      "runner 11 гейтов PASS"
    ]
  }
}
---

# Наряд M10-006: docs волны M10

## Цель
Закрыть волну: API/CONTEXT/ROADMAP/limitations/claims/MONETIZATION/CHANGELOG,
бюджет-отчёт, статусы нарядов. Выполняется после M10-001..004.

## Отчёт
См. agent_report во frontmatter.
