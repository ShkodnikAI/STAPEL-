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
    "summary": "NEEDS_INFO: решение владельца — вариант B (2026-12-13, зафиксировано W17-004). Сверка 2026-12-14 (W16-006): расширение смержено в main Metalogos (№1106, коммит c40a98d4f0f6, ADR-0238 canvas-диалект; наш docs/machine-graph.json — байт-в-байт intake-фикстура их теста n1106_stapel_instance_exports_and_round_trips_without_canvas_changes, CI merge-коммита зелёный — 63 проверки), но релиза с ним НЕТ (последний v0.42.0 от 11.12, строки в [Unreleased]; публикация — акт владельца, поезд пн 21.12 либо внеочередной cut). Решение владельца 2026-12-14: ждать поезд. Статус остаётся NEEDS_INFO до релизного intake по SHA256 + зелёного round-trip на реальном бинаре; схема/граф/экспорт не меняются. Переход подготовлен: docs/research/mlog-release-intake-runbook.md.",
    "commands_run": [
      "GET releases/latest + /tags?per_page=100 + git ls-remote --tags → последний v0.42.0 (2026-12-11), релиза/тега с расширением нет",
      "GET compare/v0.42.0...main → №1106 (c40a98d4f0f6, MX-007) смержен 2026-12-14; issues/2310 closed 08:54:20Z",
      "Байт-сравнение: константа STAPEL_MACHINE_GRAPH теста №1106 == docs/machine-graph.json (blob sha 6110989f900b…); check-runs merge-коммита — 63, blocking success",
      "Подробности и полный список команд — в agent_report наряда W16-006"
    ]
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

## Сверка 2026-12-14 (наряд W16-006)
Расширение **смержено в main**, релиза ещё нет:
- №1106 (issue #2310, закрыт 2026-12-14T08:54:20Z), коммит `c40a98d4f0f6`,
  ADR-0238 — canvas-диалект `1.0.0` (девять ролей, kebab `node-*` id, ветвления,
  типизированный input, полный стабильный round-trip; ядро ADR-0236 §2.2 не тронуто).
- Наш `docs/machine-graph.json` — байт-в-байт intake-фикстура их теста
  `n1106_stapel_instance_exports_and_round_trips_without_canvas_changes`
  (blob sha `6110989f900b…`); CI merge-коммита зелёный (63 check-runs, blocking success).
- Релиза с расширением НЕТ: последний v0.42.0 (2026-12-11), строки в `[Unreleased]`;
  «the machine never publishes» — публикация акт владельца (поезд: rc сб 19.12 →
  пн 21.12, либо внеочередной cut). Живой прогон в песочнице до релизного бинаря
  невозможен (glibc 2.36 против CI-артефактов ubuntu-latest 2.43).
- **Решение владельца 2026-12-14 (чат): ждать поезд.** Статус остаётся NEEDS_INFO;
  пин intake v0.42.0 не меняется. Переход подготовлен:
  [intake-runbook](../docs/research/mlog-release-intake-runbook.md).

## Отчёт
См. agent_report во frontmatter.
