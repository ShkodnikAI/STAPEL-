---
{
  "id": "W14-003",
  "wave_id": "W14_PATTERNS",
  "priority": "P1",
  "status": "DONE",
  "requires": [
    "W14-001",
    "W14-002"
  ],
  "tags": [
    "docs",
    "wave-report"
  ],
  "target_files": [
    {
      "path": "docs/API.md",
      "action": "MODIFY"
    },
    {
      "path": "docs/limitations.md",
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
      "path": "docs/claims.json",
      "action": "MODIFY"
    },
    {
      "path": "CHANGELOG.md",
      "action": "MODIFY"
    },
    {
      "path": ".tickets/W14-001-verified-checkpoint.md",
      "action": "MODIFY"
    },
    {
      "path": ".tickets/W14-002-memory-hygiene.md",
      "action": "MODIFY"
    },
    {
      "path": ".tickets/W14-003-wave-docs.md",
      "action": "MODIFY"
    }
  ],
  "forbidden_files": [
    "orchestrator/src/**",
    "workers/billing-worker/**",
    "client/**",
    "src/billing/**"
  ],
  "context_refs": [
    "docs/API.md",
    "docs/limitations.md",
    ".tickets/W13-003-wave-docs.md"
  ],
  "acceptance_criteria": [
    "API.md: секции checkpoint и hygiene со всеми публичными export (гейт 10 зелёный)",
    "limitations: #19 обновлён (№3 и №5 реализованы), новые записи про границы checkpoint/hygiene",
    "CONTEXT/CHANGELOG/ROADMAP: волна W14 зафиксирована, статусы нарядов DONE с agent_report",
    "claims.json: утверждения W14 с evidence"
  ],
  "rollback_strategy": "git restore docs/API.md docs/limitations.md docs/CONTEXT.md docs/ROADMAP.md docs/claims.json CHANGELOG.md .tickets/W14-*.md",
  "budget": {
    "max_tokens": 6000,
    "max_cost_usd": 0.05,
    "max_attempts": 3
  },
  "human_approval": false,
  "model_role": "documenter",
  "agent_report": {
    "summary": "Docs волны W14: API.md — секции checkpoint (12 export) и hygiene (7 export); limitations #19 (реализованы №1/№2/№3/№5, осталась №4 с M10) + #23 (verifiedSwap вызывается явно, copyCheckpoint только локальная ФС, frontier построчный) + #24 (классификатор эвристический, unknown консервативно сохраняется prune, после prune нужен новый чекпоинт); ROADMAP — W14_PATTERNS DONE; CONTEXT — секция W14 + следующий шаг; CHANGELOG — записи волны; claims.json — 13 утверждений (+2). Статусы W14-001/002/003 → DONE с отчётами.",
    "commands_run": [
      "python3 .gates/06_docs_claims.py (checked=13 missing=0)",
      "bash .gates/08_docs_no_hype.sh (OK)",
      "python3 .gates/10_docs_freshness.py (missing=0)",
      "npx tsx src/gate-runner/runner.ts (10 гейтов PASS)",
      "валидатор ticket-v1: все наряды VALID"
    ]
  }
}
---

# Наряд W14-003: docs волны W14 (после мержа W14-001 + W14-002)

## Цель
Единый docs-наряд волны: общие файлы не входят в targets код-нарядов, чтобы
LockMatrix не сериализовал параллельную пару W14-001/W14-002 (прецедент W13-003).

## Отчёт
См. agent_report во frontmatter.
