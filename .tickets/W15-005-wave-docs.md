---
{
  "id": "W15-005",
  "wave_id": "W15",
  "priority": "P1",
  "status": "DONE",
  "requires": [
    "W15-001",
    "W15-002",
    "W15-003",
    "W15-004"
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
      "path": "CHANGELOG.md",
      "action": "MODIFY"
    },
    {
      "path": "README.md",
      "action": "MODIFY"
    },
    {
      "path": ".tickets/W15-001-attention-app.md",
      "action": "MODIFY"
    },
    {
      "path": ".tickets/W15-002-design-http.md",
      "action": "MODIFY"
    },
    {
      "path": ".tickets/W15-003-gtm-http.md",
      "action": "MODIFY"
    },
    {
      "path": ".tickets/W15-004-budget-journal.md",
      "action": "MODIFY"
    },
    {
      "path": ".tickets/W15-005-wave-docs.md",
      "action": "MODIFY"
    }
  ],
  "forbidden_files": [
    "orchestrator/src/**",
    "workers/**/src/**",
    "client/src/**",
    ".gates/**",
    "docs/budget-report.md",
    "docs/budget-usage.jsonl",
    "marketing/**"
  ],
  "context_refs": [
    "docs/CONTEXT.md",
    "docs/API.md",
    "docs/limitations.md",
    "docs/claims.json",
    "docs/ROADMAP.md"
  ],
  "acceptance_criteria": [
    "API.md: все новые public exports W15-001..004 (гейт 10)",
    "CONTEXT.md: секция W15 + шапка + «Следующий шаг»; ROADMAP: строка W15 DONE",
    "limitations #25/#26/#27/#28 обновлены по факту: HTTP-сервисы реализованы (адаптеры движков — нет), интеграция attention выполнена (живой фид оркестратора — нет), журнал реальных записей (пуст до измеренного прогона)",
    "claims.json: новые утверждения только с evidence; README.md: статус-блок приведён к факту (без hype)",
    "CHANGELOG: секция W15; наряды W15 → DONE с agent_report; гейты 01–11 PASS; валидатор нарядов VALID; полный suite зелёный"
  ],
  "rollback_strategy": "git restore docs/API.md docs/CONTEXT.md docs/ROADMAP.md docs/limitations.md docs/claims.json CHANGELOG.md README.md .tickets/",
  "budget": {
    "max_tokens": 8000,
    "max_cost_usd": 0.1,
    "max_attempts": 3
  },
  "human_approval": false,
  "model_role": "documenter",
  "agent_report": {
    "summary": "Docs волны W15: API.md +17 export (session-store/design-server/gtm-server/journal), claims.json 22 (+4), limitations #25–#28 обновлены по факту, ROADMAP W15 DONE, CONTEXT (шапка/секция W15/«Следующий шаг»/устаревшие блоки приведены к факту), README статус-блок, CHANGELOG. Статусы W15-001..005 → DONE. Dry-run planWave + LockMatrix: батчи [W15-001 ∥ W15-002 ∥ W15-003 ∥ W15-004] → [W15-005].",
    "commands_run": [
      "python3 .gates/06_docs_claims.py (checked=22 missing=0)",
      "python3 .gates/10_docs_freshness.py (checked=267 missing=0)",
      "bash .gates/05_docs_links.sh (broken=0)",
      "bash .gates/08_docs_no_hype.sh (OK)",
      "runner 11 гейтов PASS",
      "валидатор ticket-v1: 5 нарядов W15 VALID",
      "полный suite: orchestrator 182, client 31, design 18, gtm 19, autopsy 13, docs 8, companion 6 — 0 fail"
    ]
  }
}
---

# Наряд W15-005: docs волны W15

## Цель
Закрыть волну: API/CONTEXT/ROADMAP/limitations/claims/CHANGELOG/README,
статусы нарядов. Выполняется после W15-001..004.

## Отчёт
См. agent_report во frontmatter.
