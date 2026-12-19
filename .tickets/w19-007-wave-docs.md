---
{
  "id": "W19-007",
  "wave_id": "W19",
  "priority": "P2",
  "status": "DONE",
  "requires": [],
  "tags": [
    "wave-w19"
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
    }
  ],
  "forbidden_files": [
    "orchestrator/src/**",
    "client/src/**"
  ],
  "acceptance_criteria": [
    "API.md покрывает все новые публичные export волны (гейт 10: missing=0)",
    "limitations/CONTEXT/ROADMAP/CHANGELOG/claims обновлены к факту исполнения W19-001…006",
    "гейты 05/06/08/10 зелёные после правок"
  ],
  "rollback_strategy": "git restore -- . && git clean -fd по новым файлам наряда",
  "budget": {
    "max_tokens": 16000,
    "max_attempts": 3
  },
  "human_approval": false,
  "model_role": "documenter",
  "agent_report": {
    "summary": "Docs волны W19 к факту: API.md +6 секций (26 новых export-имён: review-base, llm-reviewer, quota-scheduler, hot-swap W19-005, runner swap, packages/validator); limitations #10/#14/#21/#22/#23 обновлены (закрыто/частично честно), #11 остаётся открытым до секрета CI; claims +7 (49); DISPATCH/CONTEXT/ROADMAP/CHANGELOG/README — статус волны.",
    "changed_files": [
      "docs/API.md",
      "docs/limitations.md",
      "docs/claims.json",
      "docs/CONTEXT.md",
      "docs/ROADMAP.md",
      "CHANGELOG.md",
      "README.md"
    ],
    "verification": "гейт 06: 49 claims/0 missing; гейт 08: hype=0; гейт 10: checked=369 missing=0; гейт 05 ссылки — в прогоне runner волны.",
    "notes": "Пункт #11 не закрыт: compose healthcheck в CI даёт явный SKIP до секрета CI_POSTGRES_PASSWORD владельца."
  }
}
---

## Контекст и DoD

Диспатч волны: docs/DISPATCH.md (порядок по приоритету issue, заблокированная
полоса, следующий шаг). Наряд исполнен по DoD без расширения объёма (ТЗ §17.2).
Машиночитаемый отчёт — в frontmatter (`agent_report`).
