---
{
  "id": "W17-004",
  "wave_id": "W17",
  "priority": "P1",
  "status": "DONE",
  "requires": [],
  "tags": [
    "mlog",
    "graph",
    "MX-007",
    "needs-owner",
    "docs"
  ],
  "target_files": [
    {
      "path": ".tickets/W16-005-graph-schema-reconcile.md",
      "action": "MODIFY"
    }
  ],
  "forbidden_files": [
    "client/**",
    "orchestrator/**",
    "workers/**",
    ".gates/**",
    "marketing/**",
    "docs/**"
  ],
  "context_refs": [
    ".tickets/W16-005-graph-schema-reconcile.md",
    "docs/METALOGOS_EXTENSIONS.md"
  ],
  "acceptance_criteria": [
    "Решение владельца зафиксировано в наряде W16-005: вариант B (Metalogos расширяется под canvas-схему), чат 2026-12-13, формулировка владельца «Металогос расширен»",
    "Зафиксирована сверка на 2026-12-13 (fail-closed, утверждение не принимается на веру): последний релиз ShkodnikAI/Metalogos- — v0.42.0 (2026-12-11); поиск по issues/commits (graph, canvas, MX-007, ADR-0236) не нашёл ни одного issue/коммита расширения схемы холста; коммиты main после тега — N1 niche specs (docs), version bump 0.42.1 без релиза",
    "Статус наряда W16-005 остаётся NEEDS_INFO: схема, граф-экземпляр и экспорт НЕ изменяются (ADR-0236 §3 — молчаливое расширение запрещено) до релиза Metalogos с расширением и зелёного round-trip mlog graph compile|parse на реальном бинаре",
    "Наряд W16-005 остаётся валидным по ticket-v1 (frontmatter парсится, схема зелёная)"
  ],
  "rollback_strategy": "git restore .tickets/W16-005-graph-schema-reconcile.md",
  "budget": {
    "max_tokens": 6000,
    "max_cost_usd": 0.05,
    "max_attempts": 2
  },
  "human_approval": false,
  "model_role": "documenter",
  "agent_report": {
    "summary": "DONE: решение владельца (чат, 2026-12-13) — вариант B, «Металогос расширен» — зафиксировано в наряде W16-005 вместе с fail-closed сверкой: расширения в публичном репозитории нет (последний релиз v0.42.0 от 2026-12-11; issues «MX-007» — 0 совпадений; коммиты main после тега — N1 niche specs C1–C9 и version bump 0.42.1 без релиза). Статус W16-005 остаётся NEEDS_INFO до релиза с расширением; схема, граф-экземпляр и экспорт Стапеля не изменены (ADR-0236 §3).",
    "commands_run": [
      "GET api.github.com/repos/ShkodnikAI/Metalogos-/releases?per_page=10 → последний v0.42.0 (2026-12-11T16:32:24Z)",
      "GET api.github.com/repos/ShkodnikAI/Metalogos-/commits?per_page=15 → после тега: bump 0.42.1 (без релиза), N1 niche specs (docs)",
      "search/issues q=MX-007 → total_count=0; q=graph|canvas|ADR-0236 → только №1065/№2215 (MX-005) и diagram-наряды",
      "ticket-v1 валидатор: W16-005 остаётся VALID"
    ]
  }
}
---

# Наряд W17-004: фиксация решения владельца по W16-005 + сверка «Metalogos расширен»

## Контекст
Владелец 2026-12-13 (чат) на вопрос о варианте сведения схемы холста с ADR-0236
ответил: «Металогос расширен» — то есть вариант B. По дисциплине проекта
(fail-closed, гейты честности) утверждение сверяется с публичным репозиторием
перед действием.

## Результат сверки (2026-12-13)
- Релизы: последний — v0.42.0 (2026-12-11). Релиза с расширением схемы нет.
- Issues/commits: поиск «MX-007» — 0 совпадений; «graph»/«canvas» — только
  закрытый №1065/№2215 (тот самый MX-005 по ADR-0236 §2.2) и diagram-наряды,
  не связанные со схемой холста Стапеля.
- Вывод: расширение либо в работе, либо не опубликовано. Код Стапеля не пишется;
  ждём релиз и сверяем round-trip на реальном бинаре.
