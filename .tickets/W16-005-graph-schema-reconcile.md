---
{
  "id": "W16-005",
  "wave_id": "W16",
  "priority": "P1",
  "status": "DONE",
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
    "summary": "DONE 2026-12-23: переход исполнен по intake-runbook (шаги 0–5). Владелец выбрал вариант B; Metalogos выпустил v0.43.0 (published 2026-12-23T10:20:59Z, source commit 0acc0c04f753) с №1106/MX-007 (canvas-диалект machine-graph-v1 «1.0.0», ADR-0238). Пин intake поднят v0.42.0 → v0.43.0 в scripts/fetch-mlog.sh (SHA256 365d6d9de2b7daab04cf301d26a5cb0e1f9cd843c32e99d6933af901bf30bfad — сверена строкой SHA256SUMS релиза И фактическим хешем загрузки). Холст, схема и экспорт НЕ менялись — расхождение сведено на стороне Metalogos, как и решал владелец. Проверено живым прогоном на релизном бинаре: A/B одного и того же docs/machine-graph.json — 0.42.0 отвергает ([GRAPH_VERSION]), 0.43.0 принимает (check OK, round-trip 12/12, идемпотентность compile(parse(compile(doc))) == compile(doc) байт-в-байт). НАЙДЕНО ИСПРАВЛЕНИЕ ПРОЦЕДУРЫ: шаг 4 runbook пинил побайтовое равенство JSON — ложный критерий (parse добавляет дефолты name/input_type/input_value и упорядочивает узлы по топологии), он давал FAIL на валидном round-trip; приведён к контракту их теста №1106. Suite: orchestrator 319/319 c MLOG_BIN (+1 новый живой тест MX-007), client 62/62, design 32, gtm 19, autopsy 13, docs 8, companion 6, tsc чистый в 7 проектах, vite build OK, runner 11 гейтов PASS.",
    "commands_run": [
      "GET /releases/tags/v0.43.0 → published 2026-12-23T10:20:59Z, ассеты mlog-linux-x86_64 (42164008) + SHA256SUMS + BUILD-INFO.txt; /compare/v0.42.0...v0.43.0 → 62 коммита, содержит c40a98d4f0f6 (№1106/MX-007) и 202e59f7ac71 (№1107/MX-008)",
      "SHA256SUMS релиза → 365d6d9de2b7daab04cf301d26a5cb0e1f9cd843c32e99d6933af901bf30bfad (mlog-linux-x86_64, НЕ .cdx); BUILD-INFO.txt → source commit 0acc0c04f753, rustc 1.100.1, runner ubuntu24",
      "rm -rf ../mlog-dist && bash scripts/fetch-mlog.sh ../mlog-dist → 'mlog v0.43.0 intake OK' (listed==expect, actual==expect)",
      "mlog --version → 'mlog mlog 0.43.0' (grammar rev 1; weak GLIBC_2.39 при glibc 2.36 — предупреждение, exit 0)",
      "A/B: mlog 0.42.0 graph compile docs/machine-graph.json → error: [GRAPH_VERSION]; mlog 0.43.0 graph compile → written; mlog check → 'OK: no issues found'",
      "mlog graph parse → round-trip: git hash-object docs/machine-graph.json == 6110989f900b64459ca931e139f4190fc75014a5 (фикстура их теста №1106); структурная сверка 12/12 PASS; cmp graph.mlog graph-2.mlog → идентичны",
      "npm ci 7 проектов; MLOG_BIN=<0.43.0> npm --prefix orchestrator test → 319 pass / 0 fail / 0 skipped; client 62/62; design 32/32; gtm 19/19; autopsy 13/13; docs 8/8; companion 6/6; tsc --noEmit чистый в 7 проектах; client run build OK; tsx src/gate-runner/runner.ts → 11 гейтов PASS"
    ],
    "decision_record": "Вариант B (W17-004) исполнен: расширение вышло в релизе v0.43.0, пин intake поднят, W16-005 закрыт без изменений холста/схемы/экспорта."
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

---

## Закрыто 2026-12-23 (переход исполнен)

Триггер из решения владельца (вариант B, W17-004) наступил: Metalogos опубликовал
**v0.43.0** — 2026-12-23T10:20:59Z, source commit `0acc0c04f753`, в составе №1106
(MX-007, canvas-диалект ADR-0238). Пин intake поднят `v0.42.0 → v0.43.0`
(`scripts/fetch-mlog.sh`), остальной код перехода не требовался: **холст, схема и
экспорт не менялись** — расхождение схем сведено на стороне Metalogos, как и решал
владелец.

Критерий закрытия (релизный intake по SHA256 + зелёный round-trip на реальном
бинаре) выполнен и проверен живым прогоном, включая A/B:

| бинарь | `mlog graph compile docs/machine-graph.json` | `mlog check` |
|---|---|---|
| v0.42.0 (прежний пин) | `error: [GRAPH_VERSION]` — отказ | не доходит |
| v0.43.0 (новый пин) | `written` | `OK: no issues found` |

Round-trip на 0.43.0 — по контракту их теста №1106, **12/12 PASS**: `version`, `id`,
`metadata`, `input_type: String`, все 5 id узлов, `type`/`position`/`data.label`/
`data.config` каждого узла, отсутствие фабрикуемого `data.body`, 4 ребра с исходными
`id`/`source`/`target`; идемпотентность `compile(parse(compile(doc))) == compile(doc)`
— байт-в-байт.

Отдельный результат прогона: **шаг 4 runbook был неверен** — он пинил побайтовое
равенство JSON исходника и parse-back, что давало FAIL на валидном round-trip
(parse добавляет дефолты `name`/`input_type`/`input_value` и перечисляет узлы в
топологическом порядке). Исправлен на критерии Metalogos №1106; живой тест —
`MX-007/W16-005` в `orchestrator/src/mlog/client.test.ts`.

Suite: orchestrator 319/319 с MLOG_BIN 0.43.0, client 62/62, design 32, gtm 19,
autopsy 13, docs 8, companion 6, tsc чистый в 7 проектах, vite build зелёный,
гейт-раннер 11/11 PASS. Подробное evidence — `agent_report`.
