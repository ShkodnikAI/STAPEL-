---
{
  "id": "W13-003",
  "wave_id": "W13_PATTERNS",
  "priority": "P1",
  "status": "DONE",
  "requires": [
    "W13-001",
    "W13-002"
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
      "path": ".tickets/W13-001-fail-closed-review.md",
      "action": "MODIFY"
    },
    {
      "path": ".tickets/W13-002-quota-runway.md",
      "action": "MODIFY"
    },
    {
      "path": ".tickets/W13-003-wave-docs.md",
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
    ".tickets/W11-003-parallel-wave.md"
  ],
  "acceptance_criteria": [
    "API.md: секции review-verdict и quota со всеми публичными export (гейт 10 зелёный)",
    "limitations: #2 обновлён (гейт 04 реализован, SKIP только без ревьювера), новые записи про caller-supplied квоты и review-base в памяти",
    "CONTEXT/CHANGELOG/ROADMAP: волна W13 зафиксирована, статусы нарядов DONE с agent_report",
    "claims.json: утверждения W13 с evidence"
  ],
  "rollback_strategy": "git restore docs/API.md docs/limitations.md docs/CONTEXT.md docs/ROADMAP.md docs/claims.json CHANGELOG.md .tickets/W13-*.md",
  "budget": {
    "max_tokens": 6000,
    "max_cost_usd": 0.05,
    "max_attempts": 3
  },
  "human_approval": false,
  "model_role": "documenter",
  "agent_report": {
    "summary": "Docs волны W13: API.md — секции review-verdict (8 export) и quota (15 export); limitations #2 (гейт 04 реализован) и #19 (карточки approved-by-human, очереди W14/M10) обновлены, добавлены #21 (SKIP гейта 04 без ревьювера, ReviewBase в памяти) и #22 (caller-supplied квоты, планировщик resume не реализован); ROADMAP — W13_PATTERNS DONE, W14_PATTERNS PENDING, №4 в строке M10; CONTEXT — секция W13 + следующий шаг; CHANGELOG — записи волны; claims.json — 11 утверждений (+2 новых, карточки переведены в approved-by-human). Статусы W13-001/002/003 → DONE с отчётами. Параллельность доказана dry-run planWave+LockMatrix: [W13-001 ∥ W13-002] → [W13-003].",
    "commands_run": [
      "python3 .gates/06_docs_claims.py (checked=11 missing=0)",
      "bash .gates/08_docs_no_hype.sh (OK)",
      "python3 .gates/10_docs_freshness.py (missing=0)",
      "npx tsx src/gate-runner/runner.ts (10 гейтов PASS)",
      "dry-run planWave + LockMatrix: батчи [[W13-001,W13-002],[W13-003]]"
    ]
  }
}
---

# Наряд W13-003: docs волны W13 (после мержа W13-001 + W13-002)

## Цель
Единый docs-наряд волны: общие файлы (API.md, limitations, CONTEXT, CHANGELOG,
ROADMAP, claims) не входят в targets код-нарядов, чтобы LockMatrix не
сериализовал параллельную пару W13-001/W13-002 (прецедент W11-003).

## Отчёт
См. agent_report во frontmatter.
