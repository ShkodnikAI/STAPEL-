# Intake-runbook: переход на релиз Metalogos с MX-007 (canvas-диалект)

Подготовлен нарядом [W16-006](../../.tickets/W16-006-mlog-release-sverka.md) (2026-12-14).
Решение владельца 2026-12-14 (чат): **ждать поезд**. Это подготовленная процедура
переключения, НЕ выполненный переход: пин intake остаётся **v0.42.0**, схема холста,
граф-экземпляр и экспорт не меняются (ADR-0236 §3: молчаливое расширение запрещено).

## Триггер

Опубликован релиз Metalogos, тег-коммит которого содержит №1106
(`c40a98d4f0f6e8f69a3f7d3b1d002402f5b86852`, MX-007, ADR-0238). Ожидаемый класс
версии — MINOR **0.43.0** (в `[Unreleased]` есть Added). Поезд (ADR-0189 §5):
rc в субботу 12:00 MSK (ближайший — 19.12), стенд в воскресенье, публикация
владельцем в понедельник (ближайшая — **21.12**); либо внеочередной cut по
распоряжению владельца (прецедент: v0.42.0, четверг 11.12). Правило Metalogos
«the machine never publishes» — публикация всегда акт владельца.

## Шаг 0 — сверка релиза (fail-closed, до любых изменений)

```bash
python3 - <<'PY'
import json, urllib.request
def gh(p):
    req = urllib.request.Request('https://api.github.com/repos/ShkodnikAI/Metalogos-' + p,
        headers={'Accept': 'application/vnd.github+json', 'User-Agent': 'stapel-agent'})
    return json.load(urllib.request.urlopen(req, timeout=30))
r = gh('/releases/latest')
print(r['tag_name'], r['published_at'], [a['name'] for a in r['assets']])
c = gh('/compare/v0.42.0...' + r['tag_name'])
print('содержит №1106 (MX-007):', any(x['sha'].startswith('c40a98d4f0f6') for x in c['commits']))
PY
```

Требования: ассеты `mlog-linux-x86_64`, `SHA256SUMS`, `BUILD-INFO.txt`; compare
содержит коммит `c40a98d4f0f6`. Если релиз вышел БЕЗ №1106 — НЕ переключаться,
зафиксировать сверку (W16-005 остаётся NEEDS_INFO).

## Шаг 1 — SHA256 из SHA256SUMS релиза

```bash
python3 - <<'PY'
import urllib.request
tag = 'v0.43.0'  # фактический тег релиза с №1106
url = f'https://github.com/ShkodnikAI/Metalogos-/releases/download/{tag}/SHA256SUMS'
print(urllib.request.urlopen(url, timeout=60).read().decode())
PY
```

Взять хеш строки `mlog-linux-x86_64` (НЕ `.cdx.json`). Source commit — из
`BUILD-INFO.txt` релиза.

## Шаг 2 — патч scripts/fetch-mlog.sh (единственное кодовое изменение перехода)

```diff
-TAG="v0.42.0"
-SHA256="9fba6295e7c12aae3c8c8c5dac2d3f68131c6af0e301f8c9718954d4245e9806"
+TAG="v0.43.0"
+SHA256="<хеш из SHA256SUMS релиза, строка mlog-linux-x86_64>"
```

Обновить комментарий скрипта: вошедшие MX (№1106/MX-007 canvas-диалект ADR-0238,
№1107/MX-008 evidence-строка, №1108 cron-guard), source commit из BUILD-INFO.
Бинарь остаётся вне git (`../mlog-dist`).

## Шаг 3 — intake и smoke

```bash
bash scripts/fetch-mlog.sh ../mlog-dist
../mlog-dist/mlog-linux-x86_64 --version
```

Ожидается: intake OK (SHA256 сверен с SHA256SUMS и фактическим хешем загрузки),
версия = тег релиза. Релизный бинарь (ubuntu-24.04, weak glibc 2.39) запускается
в песочнице с glibc 2.36 — проверено на v0.42.0. CI-артефакты `build.yml`/`ci.yml`
(ubuntu-latest, жёсткое требование glibc 2.43) в песочнице НЕ запускаются —
не пинить их.

## Шаг 4 — round-trip нашего графа (критерий закрытия W16-005)

```bash
MLOG=../mlog-dist/mlog-linux-x86_64
"$MLOG" graph compile docs/machine-graph.json --out /tmp/graph.mlog
"$MLOG" check /tmp/graph.mlog
"$MLOG" graph parse /tmp/graph.mlog --out /tmp/graph-roundtrip.json
"$MLOG" graph compile /tmp/graph-roundtrip.json --out /tmp/graph-2.mlog
cmp /tmp/graph.mlog /tmp/graph-2.mlog && echo "СТАБИЛЬНАЯ ФОРМА OK"
```

⚠️ **Не сравнивать JSON `docs/machine-graph.json` и parse-back побайтово / по
`sort_keys`** — ложный критерий. Прогон 2026-12-23 на v0.43.0 воспроизвёл FAIL:
`mlog graph parse` добавляет дефолты канонической формы (`name: "Main"`,
`input_type: "String"`, `input_value: ""`) и перечисляет узлы в топологическом
порядке потока, а не в порядке исходного массива. Ровно поэтому побайтового
сравнения нет в контракт-тесте Metalogos
`n1106_stapel_instance_exports_and_round_trips_without_canvas_changes`
(`tests/naryad_1106_machine_graph_canvas.rs`) — их критерии:

1. структурная эквивалентность: `version`, `id`, `metadata`, `input_type`,
   множество id узлов (по `sort()`), у каждого узла `type`/`position`/
   `data.label`/`data.config` и отсутствие фабрикуемого `data.body`,
   `edges` с **исходными** id и `source`/`target`;
2. стабильная форма — идемпотентность:
   `compile(parse(compile(doc))) == compile(doc)` (байт-в-байт по `.mlog`).

Живое сравнение 1./2. — в `orchestrator/src/mlog/client.test.ts`
(тест `MX-007/W16-005`), прогон 2026-12-23: **12/12 PASS** + идемпотентность
байт-в-байт. A/B того же файла на прежнем пине: `0.42.0` →
`error: [GRAPH_VERSION]`, `0.43.0` → `written` + `check OK`.

Ожидается: compile без `[GRAPH_VERSION]`/`[GRAPH_ID]`, check OK, parse восстанавливает
id/metadata/позиции/config/рёбра; идемпотентность true. Холст НЕ меняется. Наш
`docs/machine-graph.json` — байт-в-байт intake-фикстура их теста
`n1106_stapel_instance_exports_and_round_trips_without_canvas_changes`
(blob sha `6110989f900b64459ca931e139f4190fc75014a5`, сверено `git hash-object`
2026-12-23).

## Шаг 5 — полная проверка

```bash
export MLOG_BIN="$(cd .. && pwd)/mlog-dist/mlog-linux-x86_64"
npm --prefix orchestrator test
npm --prefix client test
npm --prefix workers/design-worker test
npm --prefix workers/gtm-worker test
npm --prefix workers/autopsy-worker test
npm --prefix workers/docs-worker test
npm --prefix local-companion test
npm --prefix orchestrator exec tsc --noEmit
npm --prefix client exec tsc --noEmit
npm --prefix client run build
orchestrator/node_modules/.bin/tsx orchestrator/src/gate-runner/runner.ts
```

Ожидается: orchestrator 247/247 с бинарём (mlog-wave.test 15/15, skills.test 10/10 —
живые прогоны), client 39, design 18, gtm 19, autopsy 13, docs 8, companion 6;
tsc чистый; vite build зелёный; runner 11 гейтов (02/03/07 — SKIP-заглушки до
W18-001, 04 — явный SKIP без ревьювера). MX-008: тест «асимметрия evidence» в
mlog-wave.test пинит строковый тип evidence события попытки — должен остаться
зелёным (№1107 — docs-only, поведение валидатора не менялось).

## Шаг 6 — закрытие и docs

- Наряд [W16-005](../../.tickets/W16-005-graph-schema-reconcile.md) → DONE:
  agent_report с evidence (тег релиза, SHA256, round-trip, suite).
- Docs волны (конвенция W16-004/W17-005): METALOGOS_EXTENSIONS MX-007 →
  ВЫПОЛНЕНО (живой прогон), MX-008 → закрыто (№1107, вариант (а) docs-only);
  limitations #29а/#16; CONTEXT; ROADMAP; claims.json (evidence); CHANGELOG; README.
- GitHub: комментарий со сверкой в issue #2 (W16-005) и закрытие; наряд перехода —
  в issues по конвенции.
- Приёмочный прогон W18-002 (issue #6) использует новый пин; compose runtime
  healthcheck — на машине с Docker (limitations #11).

## Границы

- Пин переключается ТОЛЬКО на релиз (критерий W16-005: релизный intake по SHA256 +
  зелёный round-trip на реальном бинаре). Main-сборки не пинятся: CI-артефакты
  истекают (release-dist — 7 дней), требуют токена и не запускаются на glibc 2.36.
- PAT без actions:write на Metalogos (403 на workflow_dispatch) — dry-run
  release.yml недоступен; публикация релиза — акт владельца.
- Расширение аддитивное (BREAKING: нет по CHANGELOG №1106): ядро ADR-0236 §2.2
  байт-в-байт не тронуто, canvas-диалект dispatched по version «1.0.0».

---
Навигация: [Устав](../PROJECT_CHARTER.md) · [Дизайн](../DESIGN_SPECS.md) · [План](../ROADMAP.md) ·
[Состояние](../CONTEXT.md) · [Ограничения](../limitations.md) · [Приёмка](../ADDENDUM_01_INTAKE.md) ·
[ТЗ](../../PROJECT_BRIEF.md)
