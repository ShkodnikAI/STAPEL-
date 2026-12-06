---
{
  "id": "W09-002",
  "wave_id": "W09_M8",
  "priority": "P0",
  "status": "PENDING",
  "requires": ["W09-001"],
  "tags": ["gates", "honesty"],
  "target_files": [
    { "path": ".gates/06_docs_claims.py", "action": "MODIFY" },
    { "path": ".gates/08_docs_no_hype.sh", "action": "CREATE" },
    { "path": ".gates/manifest.yaml", "action": "MODIFY" },
    { "path": "docs/claims.json", "action": "CREATE" },
    { "path": "orchestrator/src/gate-runner/runner.test.ts", "action": "MODIFY" }
  ],
  "forbidden_files": ["workers/billing-worker/**", "client/**"],
  "context_refs": ["PROJECT_BRIEF.md", ".gates/manifest.yaml"],
  "acceptance_criteria": [
    "06_docs_claims: каждое claims[].evidence из docs/claims.json существует в дереве; missing → exit 1 (BLOCKING); заглушка SKIP убрана",
    "08_docs_no_hype: лексический скан docs/README/CHANGELOG; запрещённое оценочное слово без метрики (десятичное/число с единицей) → exit 1; номера нарядов не метрика",
    "manifest: 08 добавлен BLOCKING; runner.test ожидает 8 гейтов (amendment раскрыт)",
    "docs/claims.json: seed заявлений с существующим evidence; гейт 06 зелёный на текущем дереве",
    "gate-runner полный прогон: 8 гейтов, verdict PASS"
  ],
  "rollback_strategy": "git restore .gates/06_docs_claims.py .gates/manifest.yaml docs/claims.json orchestrator/src/gate-runner/runner.test.ts && git rm -f .gates/08_docs_no_hype.sh",
  "budget": { "max_tokens": 7000, "max_cost_usd": 0.09, "max_attempts": 3 },
  "human_approval": false,
  "model_role": "coder",
  "agent_report": null
}
---

# Наряд W09-002: гейты честности docs_claims + docs_no_hype

## Цель
ТЗ §2.1 «Гейты документации»: docs_claims (evidence существует) и docs_no_hype
(оценочные слова без метрики) — BLOCKING, реализованы вместо заглушки 06.

## Amendment (раскрыт до старта)
manifest.yaml +08_docs_no_hype (BLOCKING); orchestrator/src/gate-runner/runner.test.ts:
ожидание 7 → 8 гейтов + проверка наличия 08 (иначе тест манифеста красный).

## Scope-честность
06 проверяет claims[].evidence по контракту ТЗ (артефакт docs/claims.json);
inline-скан backtick-ссылок не входит в контракт и дал бы ложные срабатывания
на внешние ссылки Metalogos в аудите — не добавляется.

## Отчёт
agent_report: null (заполняется при REVIEW/DONE).
