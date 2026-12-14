---
{
  "id": "W16-006",
  "wave_id": "W16",
  "priority": "P1",
  "status": "DONE",
  "requires": [],
  "tags": [
    "mlog",
    "MX-007",
    "MX-008",
    "sverka",
    "needs-owner",
    "docs"
  ],
  "target_files": [
    {
      "path": ".tickets/W16-005-graph-schema-reconcile.md",
      "action": "MODIFY"
    },
    {
      "path": "docs/METALOGOS_EXTENSIONS.md",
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
      "path": "docs/research/mlog-release-intake-runbook.md",
      "action": "CREATE"
    },
    {
      "path": "CHANGELOG.md",
      "action": "MODIFY"
    }
  ],
  "forbidden_files": [
    "client/**",
    "orchestrator/src/**",
    "workers/**",
    ".gates/**",
    "marketing/**",
    "scripts/fetch-mlog.sh",
    "docs/machine-graph.json",
    "patterns/**",
    "skills/**",
    "connectors/**"
  ],
  "context_refs": [
    "docs/METALOGOS_EXTENSIONS.md",
    ".tickets/W16-005-graph-schema-reconcile.md",
    ".tickets/W17-004-w16-005-decision-record.md",
    "docs/limitations.md",
    "scripts/fetch-mlog.sh"
  ],
  "acceptance_criteria": [
    "Сверка 2026-12-14 зафиксирована (fail-closed, факты с evidence): MX-007 смержен в main Metalogos (№1106, коммит c40a98d4f0f6, issue #2310 закрыт 2026-12-14T08:54:20Z, ADR-0238 canvas-диалект); MX-008 (№1107, 202e59f7ac71, вариант (а) docs-only) и MX-009 (№1108, 8e489dbdc4c4, не наш) — в том же окне [Unreleased]",
    "Наш docs/machine-graph.json — байт-в-байт intake-фикстура теста n1106_stapel_instance_exports_and_round_trips_without_canvas_changes (blob sha 6110989f900b…); CI merge-коммита зелёный (63 check-runs, blocking success); живой прогон расширения в песочнице НЕ выполнялся и это раскрыто: glibc 2.36 против CI-артефактов ubuntu-latest (hard 2.43), релизного бинаря с расширением нет",
    "Релиза с расширением нет: последний v0.42.0 (2026-12-11), строки в [Unreleased]; правило Metalogos «the machine never publishes» (ADR-0179/0189 §5): rc сб 12:00 MSK → стенд вс → публикация владельцем пн; ближайший поезд — пн 2026-12-21, либо внеочередной cut владельца",
    "Решение владельца 2026-12-14 (чат): ждать поезд; W16-005 остаётся NEEDS_INFO; пин intake v0.42.0 не меняется; схема/граф-экземпляр/экспорт не меняются (ADR-0236 §3)",
    "Intake-runbook готов (docs/research/mlog-release-intake-runbook.md): триггер, сверка релиза, TAG/SHA256-патч fetch-mlog.sh, round-trip нашего графа, полный suite, закрытие W16-005, docs, issue #2",
    "Трекинг-issue #2 (W16-005) обновлён комментарием сверки; наряд W16-005 остаётся валидным по ticket-v1; гейты 01/05/06/08/09/10/11 зелёные на изменённых docs"
  ],
  "rollback_strategy": "git restore .tickets/W16-005-graph-schema-reconcile.md docs/METALOGOS_EXTENSIONS.md docs/limitations.md docs/CONTEXT.md docs/ROADMAP.md CHANGELOG.md && git clean -fd docs/research/mlog-release-intake-runbook.md",
  "budget": {
    "max_tokens": 12000,
    "max_cost_usd": 0.15,
    "max_attempts": 2
  },
  "human_approval": false,
  "model_role": "researcher",
  "agent_report": {
    "summary": "DONE: fail-closed сверка по команде владельца «переходи на новый релиз Metalogos». Расширение MX-007 смержено в main (№1106, c40a98d4f0f6, ADR-0238, issue #2310 закрыт 2026-12-14T08:54:20Z; наш docs/machine-graph.json — байт-в-байт intake-фикстура их round-trip-теста, CI merge-коммита зелёный — 63 проверки), MX-008 (№1107, вариант (а) docs-only) и MX-009 (№1108) — там же. Релиза с расширением НЕТ (последний v0.42.0 от 11.12; строки в [Unreleased]; «the machine never publishes» — публикация акт владельца, поезд пн 21.12 либо внеочередной cut). Живой прогон до релизного бинаря невозможен: glibc песочницы 2.36, CI-артефакты ubuntu-latest требуют 2.43 (hard); релизный ubuntu-24.04 (weak 2.39) запускается — проверено на v0.42.0; dry-run release.yml — 403 (PAT без actions:write). Решение владельца 2026-12-14 (чат): ждать поезд. W16-005 остаётся NEEDS_INFO; пин v0.42.0, схема/граф/экспорт не меняются; переход подготовлен: docs/research/mlog-release-intake-runbook.md; трекинг-issue #2 обновлён.",
    "commands_run": [
      "GET releases/latest + /releases?per_page=10 (с токеном) → v0.42.0 (2026-12-11T16:32:24Z), draft-релизов нет; /tags?per_page=100 + git ls-remote --tags → тегов новее v0.42.0 нет",
      "GET compare/v0.42.0...main → ahead 22: №1106 (c40a98d4f0f6, MX-007), №1107 (202e59f7ac71, MX-008), №1108 (8e489dbdc4c4, MX-009) смержены 2026-12-14; CHANGELOG main — строки в [Unreleased]",
      "GET issues/2310 → closed 2026-12-14T08:54:20Z, ADR-0238 canvas-диалект; GET commits/c40a98d4f0f6/check-runs → 63, blocking success; HEAD 202e59f7ac71 — blocking success (coverage non-blocking in_progress)",
      "tests/naryad_1106_machine_graph_canvas.rs @ main: константа STAPEL_MACHINE_GRAPH байт-в-байт равна нашему docs/machine-graph.json (git blob sha 6110989f900b64459ca931e139f4190fc75014a5); тест n1106_stapel_instance_exports_and_round_trips_without_canvas_changes",
      "build.yml артефакт main HEAD (run 49254998231, sha256 013b674b895e5961b6493d70771fa5078d9f1a24793ed492691c8e0ea240b69a): скачан, НЕ запускается — GLIBC_2.43 not found (песочница glibc 2.36); релиз v0.42.0 — fetch-mlog.sh intake OK + --version OK (weak 2.39)",
      "POST actions/workflows/release.yml/dispatches (dry-run, tag='', upload=false) → 403 Resource not accessible by personal access token (actions:write на Metalogos отсутствует)",
      "Решение владельца (чат 2026-12-14, опция wait_train): ждать поезд; пин v0.42.0 не меняется",
      "Валидатор ticket-v1: 63/63 нарядов VALID (вкл. W16-005/W16-006); runner 11 гейтов PASS (02/03/07 — SKIP-заглушки, 04 — SKIP без ревьювера); orchestrator 247/247 с MLOG_BIN 0.42.0; client 39/39"
    ]
  }
}
---

# Наряд W16-006: сверка Metalogos 2026-12-14 — расширение в main, релиз ожидается

## Контекст
Команда владельца 2026-12-14 (чат): «переходи на новый релиз Металогос». По дисциплине
проекта (fail-closed, гейты честности) утверждение о релизе сверяется с публичным
репозиторием до действия. Предыдущая сверка — W17-004 (2026-12-13): расширения не было.

## Результат сверки (2026-12-14)
- **Расширение MX-007 смержено в main**: №1106 (issue #2310, закрыт 08:54:20Z),
  коммит `c40a98d4f0f6`, ADR-0238 — canvas-диалект `1.0.0`: девять ролей W02-001,
  kebab `node-*` id ↔ имена паттернов, `data.body` verbatim либо документированный
  pass-through, структурный carrier `// canvas: {…}`, ветвления (flow на путь
  entry→terminal), типизированный input, полный стабильный round-trip. Ядро
  ADR-0236 §2.2 не тронуто (аддитивно, BREAKING: нет).
- **MX-008** (№1107, `202e59f7ac71`): вариант (а) docs-only — ADR-0235 §2.2 уточняет
  строковый тип evidence события попытки; наш `AttemptEvent.evidence?: string` уже
  соответствует. **MX-009** (№1108, cron-guard) — не наш, в том же окне.
- **Наш граф — их intake-фикстура**: `docs/machine-graph.json` байт-в-байт равен
  константе `STAPEL_MACHINE_GRAPH` теста
  `n1106_stapel_instance_exports_and_round_trips_without_canvas_changes`
  (blob sha `6110989f900b…`). CI merge-коммита зелёный (63 check-runs, blocking success).
- **Релиза с расширением НЕТ**: последний тег/релиз v0.42.0 (2026-12-11), draft нет;
  строки №1106–1108 в `[Unreleased]`. Правило Metalogos «the machine never publishes»
  (ADR-0179/0189 §5): rc сб 12:00 MSK → стенд вс → публикация владельцем пн.
  Сегодняшние строки не попали в субботний rc → ближайший поезд: rc 19.12,
  публикация **пн 21.12**; либо внеочередной cut владельца (прецедент v0.42.0 11.12).
- **Живой прогон в песочнице до релиза невозможен**: glibc 2.36; CI-артефакты
  build.yml/ci.yml (ubuntu-latest) требуют glibc 2.43 (hard) — не запускаются;
  релизный бинарь (ubuntu-24.04, weak 2.39) запускается — проверено на v0.42.0
  (fetch + smoke OK). Dry-run release.yml — 403 (PAT без actions:write на Metalogos).

## Решение владельца (2026-12-14, чат)
**Ждать поезд** (опция wait_train): зафиксировать сверку, обновить трекинг и docs,
подготовить intake-патч. W16-005 остаётся NEEDS_INFO до релиза; пин intake v0.42.0,
схема/граф-экземпляр/экспорт не меняются.

## Что подготовлено
- [Intake-runbook](../docs/research/mlog-release-intake-runbook.md): триггер, сверка
  релиза, TAG/SHA256-патч `scripts/fetch-mlog.sh`, round-trip нашего графа, полный
  suite, закрытие W16-005, docs, issue #2.
- Трекинг-issue #2 обновлён комментарием сверки; наряд W16-006 заведён в issues.

## Отчёт
См. agent_report во frontmatter.
