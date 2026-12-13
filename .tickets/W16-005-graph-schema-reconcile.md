---
{
  "id": "W16-005",
  "wave_id": "W16",
  "priority": "P1",
  "status": "NEEDS_INFO",
  "requires": [
    "W16-004"
  ],
  "tags": [
    "mlog",
    "graph",
    "canvas",
    "MX-005",
    "needs-owner"
  ],
  "target_files": [
    {
      "path": "client/src/schemas/machine-graph-v1.json",
      "action": "MODIFY"
    },
    {
      "path": "client/src/canvas/mlog-export.ts",
      "action": "MODIFY"
    },
    {
      "path": "docs/machine-graph.json",
      "action": "MODIFY"
    }
  ],
  "forbidden_files": [
    "orchestrator/src/**",
    "workers/**",
    ".gates/**",
    "marketing/**"
  ],
  "context_refs": [
    "docs/METALOGOS_EXTENSIONS.md",
    "client/src/schemas/machine-graph-v1.json",
    "client/src/canvas/mlog-export.ts"
  ],
  "acceptance_criteria": [
    "КОД НЕ ПИШЕТСЯ до решения владельца (ADR-0236 §3: расхождения схемы сводятся на приёмке, молчаливое расширение запрещено)",
    "Вариант A: холст Стапеля мигрирует на схему mlog (version=machine-graph-v1, kind=source|pattern|output, рёбра from/to, ids = валидные .mlog идентификаторы, линейная цепочка)",
    "Вариант B: Metalogos расширяется под canvas-схему (позиции, type-enum узлов, config, нелинейный граф) → новая строка MX-007 владельцу",
    "Вариант C: односторонний маппер в Стапеле (canvas → линейный подграф flow) с явной потерей ветвлений и предупреждением в UI",
    "После выбора: схема, граф-экземпляр и экспорт пересобираются под него, round-trip `mlog graph compile|parse` зелёный на реальном бинаре"
  ],
  "rollback_strategy": "git restore client/src/schemas/machine-graph-v1.json client/src/canvas/mlog-export.ts docs/machine-graph.json",
  "budget": {
    "max_tokens": 8000,
    "max_cost_usd": 0.1,
    "max_attempts": 3
  },
  "human_approval": true,
  "model_role": "coder",
  "agent_report": {
    "summary": "NEEDS_INFO: проверка 0.42.0 показала, что MX-005 (graph_compile, наряд mlog №1065) реализован по схеме ADR-0236 §2.2, а не по canvas-схеме Стапеля: реальный docs/machine-graph.json отвергнут с [GRAPH_VERSION] (version '1.0.0' против 'machine-graph-v1'), у узлов нет kind/body, рёбра id/source/target против from/to, id 'node-initializer' не является идентификатором .mlog. Требуется решение владельца (A/B/C).",
    "commands_run": []
  }
}
---

# Наряд W16-005: расхождение схемы холста ↔ ADR-0236 — NEEDS_INFO

## Статус
Владелец Metalogos выполнил MX-005 (наряд №1065), но по СВОЕЙ схеме (ADR-0236 §2.2),
которая отличается от canvas-схемы Стапеля. ADR прямо переносит сведение расхождений
на приёмку владельца (§3), а молчаливое расширение запрещено — поэтому код не пишется.

## NEEDS_INFO — вопросы владельцу
- Схему холста приводить к ADR-0236 (вариант A), просить Metalogos расшириться (B), или
  жить с односторонним маппером и потерей ветвлений (C)?
- Ветвления машины (fan-out/fan-in на холсте): несколько flow, branch_defs, или запрет?
- `input_type ≠ String` и не-ASCII id узлов — принимаем ограничения v1 или нет?

## Решение владельца (2026-12-13, зафиксировано нарядом W17-004)
Вариант **B** — Metalogos расширяется под canvas-схему (формулировка владельца:
«Металогос расширен»).

## Сверка утверждения (2026-12-13, fail-closed)
Утверждение проверено по публичному репозиторию ShkodnikAI/Metalogos- до действия:
- Релизы: последний — **v0.42.0 (2026-12-11)**. Релиза с расширением схемы холста нет.
- Issues: поиск «MX-007» — 0 совпадений; «graph»/«canvas»/«ADR-0236» — только
  закрытые №1065/№2215 (тот самый MX-005 по схеме ADR-0236 §2.2) и diagram-наряды.
- Commits main после тега v0.42.0: N1 niche specs C1–C9 (docs), version bump
  0.42.1 без релиза — изменений компилятора графа нет.

Вывод: расширение не опубликовано. Статус остаётся **NEEDS_INFO** до релиза
Metalogos с расширением; схема, граф-экземпляр и экспорт НЕ изменяются
(ADR-0236 §3: молчаливое расширение запрещено). Приёмка закрытия: релизный
intake по SHA256 + зелёный round-trip `mlog graph compile|parse` на
docs/machine-graph.json без изменений холста.

## Отчёт
См. agent_report во frontmatter.
