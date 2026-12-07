# Evidence: вердикт Патологоанатома по mjolnir (W12-001)

> Прогон: 2026-12-07, карантинный clone `BrokkAi/mjolnir@41e4a970c871a269404872092eb28a3843824233`
> (2026-12-07), воркер `workers/autopsy-worker` (W08-001). Отчёт ниже — вывод
> `renderAutopsyReport` без правок; пути в risky-строках — локальный карантин.
> Интерпретация и честные оговорки — в [COMPETITIVE_ANALYSIS.md](../COMPETITIVE_ANALYSIS.md).

## Раскрытие ограничений прогона (доверять вердикту с этими поправками)

1. As-is runner Патологоанатома исполняет только npm-скрипты (`build/test/lint`).
   mjolnir — Rust-workspace (34 крейта, корневого `package.json` нет): npm на
   корне даёт exit 254 (проверено отдельно), `web/` имеет свой package.json, но
   без установленных зависимостей даёт exit 127. Cargo-тулчейна в песочнице нет —
   `cargo build/test` НЕ выполнялся. Балл quality=2 — артефакт npm-only runner,
   а не измерение качества кода mjolnir.
2. security=1: risky-эвристика нашла 4 совпадения — `eval(` в служебном
   `.agents/evals/review-arms/audit.py` (×2) и `shell: true` в тестовых фикстурах
   (`tests/e2e/web/fixtures.js`, `web/src/test-utils.ts`). Это не продакшн-код;
   эвристика не различает контекст.
3. Рубрика — детерминированная эвристика [ЭВРИСТИКА], не экспертная оценка.
   Итог «ЧАСТИЧНО 2.80/5» отражает ограничения runner, а не вердикт о годности
   проекта для заимствования идей. Решение о заимствовании — за владельцем
   (clean-room карточки pending-human-approval).

---

# Вердикт Патологоанатома: ЧАСТИЧНО

Источник: карантинный clone mjolnir · средний балл 2.80 из 5

| Критерий | Балл | Evidence |
|---|---|---|
| Архитектура | 4 | src=true, multiModule=false, manifest=true |
| Качество | 2 | as-is: build=254, test=254, lint(skip) |
| Безопасность | 1 | risky=4, lock=true, SECURITY=true |
| Производительность | 3 | не измерялась — нейтральная 3 |
| Docs/тесты | 4 | README=true, docs=true, testFiles=739 |

## As-is прогоны
- build: exit 254
- test: exit 254
- lint: SKIP (нет скрипта)

## Честные ноты
- Оценка по КОДУ и as-is прогонам (B5); заявления README не учитываются.
- Рубрика — детерминированная эвристика [ЭВРИСТИКА], не экспертная оценка.
- performance: не измерялся (нет bench в as-is прогоне) — нейтральная 3.
- architecture=4: src=true, multiModule=false, manifest=true
- quality=2: test as-is FAIL, lint нет, lock=true
- security=1: risky-паттерны=4 (.agents/evals/review-arms/audit.py: eval( ×2;
  tests/e2e/web/fixtures.js: shell: true; web/src/test-utils.ts: shell: true),
  lock=true, SECURITY=true
- docs_tests=4: README=true, docs=true, testFiles=739, CHANGELOG=false

Вердикт по КОДУ (B5), не по описанию. МУСОР → в антипаттерны; извлечение паттернов — только Clean Room (B6).

## Инвентаризация (числа измерены inventory.ts)

- files=4760, loc=2123212 (код: rs/go/ts/js/py), testFiles=739
- README=true, docs=true, LICENSE=true (GPL-3.0-only), SECURITY=true, lockfile=true (Cargo.lock)
- manifest=true (Cargo.toml, 34 крейта в workspace.members)
- CHANGELOG=false на корне (релизы — в RELEASING.md и GitHub releases)
