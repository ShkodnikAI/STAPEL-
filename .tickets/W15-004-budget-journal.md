---
{
  "id": "W15-004",
  "wave_id": "W15",
  "priority": "P1",
  "status": "DONE",
  "requires": [],
  "tags": [
    "budget",
    "persistence",
    "analytics"
  ],
  "target_files": [
    {
      "path": "orchestrator/src/budget/journal.ts",
      "action": "CREATE"
    },
    {
      "path": "orchestrator/src/budget/journal.test.ts",
      "action": "CREATE"
    },
    {
      "path": "orchestrator/src/budget/report-cli.ts",
      "action": "CREATE"
    },
    {
      "path": "orchestrator/src/budget/ledger.ts",
      "action": "MODIFY"
    },
    {
      "path": "orchestrator/src/waves/runner.ts",
      "action": "MODIFY"
    },
    {
      "path": "docs/budget-usage.jsonl",
      "action": "CREATE"
    },
    {
      "path": "docs/budget-report.md",
      "action": "MODIFY"
    }
  ],
  "forbidden_files": [
    "orchestrator/src/budget/report.ts",
    "orchestrator/src/budget/report.test.ts",
    "orchestrator/src/budget/budget.test.ts",
    "orchestrator/src/budget/prices.json",
    "orchestrator/src/router/**",
    "orchestrator/src/memory/**",
    "orchestrator/src/waves/runner.test.ts",
    "client/**",
    "workers/**",
    ".gates/**",
    "docs/API.md",
    "docs/CONTEXT.md",
    "docs/ROADMAP.md",
    "docs/limitations.md",
    "docs/claims.json",
    "CHANGELOG.md"
  ],
  "context_refs": [
    "orchestrator/src/budget/ledger.ts",
    "orchestrator/src/budget/report.ts",
    "orchestrator/src/waves/runner.ts",
    "orchestrator/src/memory/markdown.ts",
    "docs/budget-report.md",
    "docs/limitations.md"
  ],
  "acceptance_criteria": [
    "UsageJournal — append-only JSONL (appendFileSync + fsync, конвенция MarkdownMemory): append валидирует запись fail-closed; load парсит построчно, повреждённая строка → ошибка с номером строки; отсутствующий файл → []",
    "BudgetLedger.record принимает опциональный at (replay сохраняет исходные метки времени); поведение без at не меняется, budget.test остаётся зелёным",
    "WaveRunner: опциональный journal в opts — после ledger.record запись персистится; без journal поведение прежнее (runner.test зелёный)",
    "report-cli.ts: реальные бюджеты из frontmatter .tickets/*.md (parseTicketFile), журнал docs/budget-usage.jsonl → buildBudgetReport → docs/budget-report.md; демо-данные удалены",
    "docs/budget-report.md перегенерирован из РЕАЛЬНОГО журнала (пуст до первого измеренного прогона — помечен честно); цифры не выдумываются (§14)",
    "journal.test.ts: roundtrip/at/повреждённая строка/невалидная запись/replay/WaveRunner-интеграция; полный suite оркестратора и tsc зелёные"
  ],
  "rollback_strategy": "git restore orchestrator/src/budget/ledger.ts orchestrator/src/waves/runner.ts docs/budget-report.md && rm -f orchestrator/src/budget/journal.ts orchestrator/src/budget/journal.test.ts orchestrator/src/budget/report-cli.ts docs/budget-usage.jsonl",
  "budget": {
    "max_tokens": 9000,
    "max_cost_usd": 0.12,
    "max_attempts": 3
  },
  "human_approval": false,
  "model_role": "coder",
  "agent_report": {
    "summary": "Реальные записи бюджета: UsageJournal (append-only JSONL, appendFileSync+fsync, load fail-closed с номером строки), validateUsageRecord, replayLedger (costUsd/at сохраняются); ledger.record принимает опциональный at (amendment раскрыт в теле наряда); WaveRunner персистит usage (опция journal); report-cli рендерит docs/budget-report.md из docs/budget-usage.jsonl с бюджетами из frontmatter нарядов. Демо-данные удалены; журнал пуст до первого измеренного прогона — цифры не выдумывались.",
    "commands_run": [
      "orchestrator suite 182 (171 pass + 11 skip, 0 fail)",
      "journal.test 10/10, budget.test 6/6, report.test 6/6, runner.test 6/6",
      "npx tsc --noEmit (orchestrator, чистый)",
      "npx tsx src/budget/report-cli.ts .. (records=0 cost=0.000000 flags=0)"
    ]
  }
}
---

# Наряд W15-004: реальные записи BudgetLedger (L2)

## Цель
Закрыть долг M10-003 (limitations #27): бюджет-отчёт строится из персистентного
журнала реальных прогонов, а не из синтетического демо. WaveRunner персистит
каждую запись usage; CLI рендерит отчёт из журнала с бюджетами из нарядов.

## Amendment (раскрытие)
ledger.ts MODIFY: record получает опциональный at — иначе replay журнала
терял бы исходные метки времени (record всегда ставил new Date()). Поведение
вызовов без at не меняется; budget.test 6/6 остаётся зелёным.

## Объём
orchestrator/src/budget/journal.* + report-cli.ts + проводка runner.ts +
docs/budget-usage.jsonl + перегенерация docs/budget-report.md.
Параллельно с W15-001/002/003. Docs волны — W15-005.

## Отчёт
См. agent_report во frontmatter.
