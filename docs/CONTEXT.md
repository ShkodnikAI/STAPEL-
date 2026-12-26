# CONTEXT — сжатое состояние проекта

Обновлён: 2026-12-26 (ночь), исполнение линий владельца: W22 «Мультипроект» ЗАКРЫТА (W22-001/002/003 DONE), W23-002 L3-песочница на Metalogos + W23-003 git-слой компаньона DONE, разведка аналогов экрана + вариант D (docs/research/main-screen-analogs.md); ранее вечером: варианты основного экрана (main-screen-variants), W23-001 recon песочницы. Предыдущее: 2026-12-26, волна W21 (W21-001 DONE — боевой дизайн-движок mlog-internal) + решения владельца по DEC-001/DEC-002/#9/#1. Предыдущее: 2026-12-24, волна W20 — spec-driven гигиена по решению владельца в issue #20 (рекомендации R1–R3 openspec-recon): конвенция «Spec Delta», каталог живых спеков docs/specs, машинные коды gate-runner. Для модели: этот файл + нужный срез docs + тело наряда.

## Волна W20 (вне очереди, 2026-12-24, по решению владельца в #20)
- Наряд [W20-001](../.tickets/w20-001-spec-delta-convention.md) — DONE (R1):
  конвенция «Spec Delta» — [docs/SPEC_DELTA.md](SPEC_DELTA.md): дельта поведения
  (ADDED/MODIFIED/REMOVED Requirements, RFC-2119, сценарии GIVEN/WHEN/THEN со
  ссылкой на тест «файл :: имя») живёт в markdown-теле наряда; схема ticket-v1
  НЕ менялась; для нарядов без дельт — явный маркер `Spec Delta: NONE`;
  слияние дельт волны в спеки — docs-нарядом.
- Наряд [W20-002](../.tickets/w20-002-live-specs.md) — DONE (R2): каталог живых
  спеков [docs/specs/](specs/README.md) — 4 домена первой очереди (auth,
  sessions-feed, gates, design-contract); сценарии извлечены из существующих
  тестов (соответствие 1:1), код и тесты не менялись.
- Наряд [W20-003](../.tickets/w20-003-gate-codes.md) — DONE (R3): машинные коды
  gate-runner — [codes.ts](../orchestrator/src/gate-runner/codes.ts)
  (GateOutcome: ok/fail/timeout/spawn_error/skip; deriveGateOutcome с
  приоритетом timeout; gateCode `<gate_id>_<outcome>`; verdictCode);
  `GateResult.code` — аддитивно, CLI печатает `code=` и `verdict_code`;
  каталог с null-гарантиями + инвентарь fail-closed кодов —
  [docs/GATE_CODES.md](GATE_CODES.md); вывод гейтов и семантика вердикта
  не менялись.
- Наряд [W20-004](../.tickets/w20-004-wave-docs.md) — DONE: docs волны
  (API.md +7 имён codes, claims 55, ROADMAP строка W20, DISPATCH — полоса R1–R3
  снята, CHANGELOG, README статус) + слияние пилотной дельты gates.7 в
  [docs/specs/gates/spec.md](specs/gates/spec.md).
- Наряд [W20-005](../.tickets/w20-005-wave-changelog.md) — DONE (хвост волны,
  снимает оба отклонения W20-004): запись волны внесена в CHANGELOG git-ом
  (байтово безопасно), абзац quota-scheduler API.md сведён к оригиналу
  (перенос «Без start()/» / «schedule()»); DISPATCH — волна W20 закрыта полностью.
- Проверено: orchestrator **309 pass / 0 fail / 19 skip** (без MLOG_BIN;
  +9 тестов codes.test), client **62/62**, design **32/32**, gtm 19/19,
  autopsy 13/13, docs 8/8, companion 6/6 (Node 20 — как в CI); tsc чистый;
  runner **11 гейтов PASS**; тикеты **87/87 VALID**.

## Что есть
- Репозиторий-скелет по Разделу 5 ТЗ: 4 уровня, 7 изолированных воркеров, компаньон.
- Документы: Устав (бренд утверждён), дизайн-токены, план волн, реестр ограничений,
  дополнение о приёмке проектов (на утверждении).
- Контракты: `client/src/schemas/machine-graph-v1.json`, `ticket-v1.json`;
  экземпляр графа `docs/machine-graph.json`.
- Наряды W01-001…W01-005 (PENDING) в `.tickets/`, валидны по схеме ticket-v1.
- Гейты: манифест профиля «Продакшн»; 01 и 05 реализованы, 02/03/04/06/07 — заглушки SKIP.
- Бренд: `marketing/brand/` (5 SVG + тест компактности + кроп референса).

## Чем проверено
- Валидатор схем (локальный, без зависимостей): 5 нарядов и граф — OK.
- Гейт 01_syntax_check: JSON-файлы парсятся, bash-скрипты синтаксически чисты — OK.
- Гейт 05_docs_links: внутренние ссылки Markdown резолвятся — OK.
- Тест компактности знака: marketing/brand/size-test.png (16/32/64/128 px).

## Чего нет (честно)
CI-прогонов в GitHub Actions; end-to-end приёмочного прогона «идея → сайт»;
адаптеров дизайн-движков; billing-кода (NEEDS_INFO); измеренных записей бюджета
(журнал пуст до первого прогона); разделения фида сессий по пользователям (фид
глобальный, без auth) и его персистентности; клиентской формы AuthGate,
подключённой к HTTP-роутам auth. Полный реестр: [limitations.md](limitations.md).

## Волна W21 — боевой дизайн-движок mlog-internal (W21-001, 2026-12-26)
- Наряд [W21-001](../.tickets/w21-001-design-engine-mlog.md) — **DONE** (issue #27):
  решение владельца 2026-12-26 в issue #9 — первый боевой движок ВНУТРЕННИЙ на
  компонентах Metalogos. `workers/design-worker/src/mlog-engine.ts` (CREATE):
  .mlog-программа (TOKEN/COMPONENT-строки палитры DESIGN_SPECS §1 + каркас +
  SectionPanel-1..N) исполняется РЕАЛЬНЫМ релизным бинарём 0.43.0
  (`mlog check` → `mlog run`, spawnSync, timeout 30s), вывод разбирается в
  EngineDesignOutput → штатный normalizeDesign (design.ts/adapters.ts не тронуты).
  Fail-closed: без MLOG_BIN — NEEDS_INFO (вопрос с инструкцией intake), провал
  check/run — MLOG_ENGINE_FAILED, имитации нет; детерминизм (ни Date, ни random);
  raw.colors — сквозная передача, off-palette → REJECTED brand guard.
  server.ts: дефолтный реестр — reference-local + mlog-internal; изоляция L3 —
  MlogClient (L2) не импортируется. Spec Delta design-contract.5 (MODIFIED) /
  .6 (ADDED) слита в docs/specs/design-contract/spec.md (конвенция W20-001).
- Проверено: design suite **42/42** живым прогоном на бинаре 0.43.0 (было 32;
  +10 тестов), без MLOG_BIN — 37 pass / 5 явных skip; tsc воркера чистый;
  POST /adapt engine=mlog-internal → 200 OK end-to-end.
- Внешние AI-UI движки — по-прежнему только после отдельного решения владельца
  (спек design.5); ограничения — limitations #25 (приведён к факту).

## Линии владельца ①②③ (2026-12-26, вечер): варианты экрана, W22, W23
- **③ Варианты основного экрана — выданы впервые**: первый прогон боевого
  движка mlog-internal для основного экрана, 3 варианта живым исполнением
  бинаря 0.43.0 через POST /adapt (A-standart sections=3 / B-razvyornutyj
  sections=6 / C-minimal sections=1+accent paper): docs/research/main-screen-variants
  (JSON ответов нормализатора + детерминированные SVG-макеты строго из токенов
  палитры). Живой стенд клиента — scripts/live-stand.sh (auth 8783 + фид 8784 +
  design 8781 + vite 5173, preview-прокси); e2e-путь браузера проверен зондом
  (register 201 → фид 200). До этого варианта не выдавались: нет браузера в
  песочнице (limitations #15), визуальная приёмка — W18-002 за владельцем.
- **① Волна W22 «Мультипроект» — ЗАКРЫТА** (команда владельца «2,3 делай»):
  W22-001 реестр проектов L2 (HTTP 8785: GET/POST /projects, /:id/graph;
  хранение JSON на владельца fail-closed; засев stapel-mvp — обратная
  совместимость; изоляция владельцев; слаг с транслитерацией кириллицы);
  W22-002 ProjectRouterScope — «проект → RouterConfig»: несколько проектов
  ОДНОВРЕМЕННО на разных моделях (тест: Promise.all двух проектов на разных
  провайдерах), hot-swap без перезапуска, бюджет/quota в разрезе projectId
  (поле project контракта W15-004); W22-003 клиент — ProjectSwitcher +
  projects-api (fail-closed) + граф активного проекта + фид ?projectId=
  (серверная часть — аддитивный projectId в FeedSession, раскрытое
  расширение). Проверено: orchestrator 372/372 живым прогоном, client 71/71,
  tsc ×2 чистый, vite build OK, зонд стенда путём браузера (register →
  /projects → create → graph → фид-фильтр). Следующий шаг — W22-004
  (HTTP-поверхность router-конфига), по решению владельца.
- **②-реализация Волна W23 — W23-002/W23-003 DONE**: L3-песочница исполнения
  .mlog на компонентах Metalogos (sandbox-worker из скелета в сервис HTTP
  8786: mkdtemp-каталог прогона = CWD бинаря, METALOGOS_DATA_DIR внутрь,
  check→run, вердикты по громким кодам ok/sandbox_violation/sensitive_path/
  security_invariant/program_error/check_failed; блокировка — результат 200,
  не ошибка сервиса; 17/17 живьём, 9/8-skip без бинаря) + git-слой компаньона
  (bare-репо на проект, snapshot/history/checkoutSnapshot; НЕ дублирование
  хостинга; 15/15 на реальном git 2.39.5). Границы: сетевой/Docker-контур и
  Windows-компаньон не проверялись — limitations #30.
- **Экран: разведка аналогов + вариант D** (команда владельца «изучить аналоги
  на гитхаб»): фактическая структура фронтенда Flowise (31 views), Langflow,
  Dify, n8n, OpenHands через GitHub API → общие паттерны (сайдбар-навигация,
  три плоскости: холст/исполнения/ресурсы, playground, палитра команд) →
  вариант D «Полноценный рабочий экран» с 9 разделами сайдбара, каждый
  отображён на существующий модуль STAPEL: docs/research/main-screen-analogs.md
  + макет D-polnocennyj.svg (токены палитры). Решение по варианту — за
  владельцем (issue #29).
- **② Волна W23, recon песочницы — W23-001 DONE**: наводка владельца «в
  Металогос есть возможности строить песочницы» подтверждена ЖИВЬЁМ на бинаре
  0.43.0: запись в sandbox OK; `../` → `[SANDBOX_VIOLATION]`; `*.mlog`/`.git/**`
  → `[SANDBOX_SENSITIVE_PATH]` HARD-deny (№475); private→public egress →
  `[PII_EGRESS_OUTPUT]`. Декларация `sandbox {allowed, forbidden, timeout}` в
  грамматике; контейнмент `METALOGOS_DATA_DIR`; поверхности health/serve/audit/
  ledger/approve/skill. Вывод: L3 sandbox-worker строить на компонентах
  Metalogos (паттерн W21-001); «локальный GitHub» — git-слой в компаньоне, НЕ
  дублирование хостинга. Документ: docs/research/metalogos-sandbox-recon.md.
  Реализовано в тот же день по команде владельца: W23-002 (песочница) и
  W23-003 (git-слой) — см. выше.

## Переход на релиз Metalogos v0.43.0 (W16-005, 2026-12-23)
- Наряд [W16-005](../.tickets/W16-005-graph-schema-reconcile.md) — **DONE**
  (был NEEDS_INFO с 2026-12-13): блокирующий релиз вышел. `v0.43.0` опубликован
  2026-12-23T10:20:59Z, source commit `0acc0c04f753`; compare `v0.42.0...v0.43.0`
  = 62 коммита, содержит №1106 (`c40a98d4f0f6`, MX-007 / ADR-0238 canvas-диалект)
  и №1107 (`202e59f7ac71`, MX-008). Поезд сдвинулся на 2 дня (21.12 → 23.12);
  класс версии совпал с ожиданием runbook (MINOR).
- **Пин intake:** `scripts/fetch-mlog.sh` `TAG=v0.43.0`,
  `SHA256=365d6d9de2b7daab04cf301d26a5cb0e1f9cd843c32e99d6933af901bf30bfad`
  (сверена строкой SHA256SUMS релиза и фактом загрузки; скрипт прогнан на чистом
  каталоге → `intake OK`, `mlog --version → 0.43.0`). Бинарь вне git.
- **A/B того же холста:** 0.42.0 → `error: [GRAPH_VERSION]`; 0.43.0 → compile
  `written` + `check: OK: no issues found`. Round-trip — структурно 12/12 и
  идемпотентен (`compile(parse(compile(doc))) == compile(doc)` байт-в-байт).
- **Холст, схема и экспорт не менялись** (вариант B, W17-004): сведение расхождения
  выполнено на стороне Metalogos. Код перехода — только пин + живой тест
  `MX-007/W16-005` в `orchestrator/src/mlog/client.test.ts`.
- **Исправлено процедурное заблуждение:** шаг 4 intake-runbook пинил побайтовое
  равенство JSON (source vs parse-back) — ложный критерий, дающий FAIL на валидном
  round-trip: parse добавляет дефолты `name`/`input_type`/`input_value` и
  упорядочивает узлы по топологии. Приведён к контракту теста №1106.
- Suite на 0.43.0: orchestrator **319/319** c MLOG_BIN (+1 новый живой тест),
  client **62/62**, design **32/32**, gtm **19/19**, autopsy **13/13**, docs **8/8**,
  companion **6/6**; `tsc --noEmit` чистый в 7 проектах; `vite build` зелёный;
  гейт-раннер **11/11 PASS**; наряды **82/82 VALID**.
- Открыто после перехода: ~~MX-004 не перепроверялся на 0.43.0~~ — **перепроверен
  2026-12-26**: `scripts/mlog-serve-check.sh` на бинаре 0.43.0 → матрица **16/16**
  совпала с эталоном (backend: vm). Остались: W18-002 (человек); limitations #11 (Docker).

## Сверка Metalogos 2026-12-20 (W19-009, вне очереди)
- Наряд [W19-009](../.tickets/W19-009-mlog-sverka-2026-12-20.md) — DONE: сверка
  по команде владельца «можно ли продолжать исполнять наряды». **Вердикт: можно** —
  и в Metalogos, и в Стапеле.
- Metalogos: HEAD `6c7042d8` (№1129, PR #2341, 19.12 21:22 UTC — docs-sync,
  закрывает волну RSI-1); **main GREEN**: 64 check-run на HEAD — 63 success /
  1 skipped / 0 failure, `Honest boundary protocol (№604)` — success. Волна
  RSI-1 «Субстрат» смержена полностью (№1116–№1129, закрывающий буллет №1129).
- **Расширение MX-007 цело**: `src/graph_compile.rs` после v0.42.0 — только
  №1106 (`c40a98d`, ADR-0238); `src/wave*.rs`/`src/skill*.rs` — 0 коммитов;
  наш граф по-прежнему совпадает с константой их теста №1106 (различие — только
  завершающий перевод строки файла).
- **Релиза с MX-007 нет**: последний v0.42.0 (11.12), draft нет, версия 0.42.1.
  Новый факт против сверки 17.12: **rc-тег поезда 21.12 не нарезан** (на 20.12
  05:02 UTC нет v0.42.1-rc.*/v0.43.0-rc.*, release.yml не запускался с 11.12) —
  расписание «rc сб 12:00 MSK» (ADR-0189 §5) сдвинулось; публикация 21.12 всё ещё
  возможна, но остаётся актом владельца (the machine never publishes; прецедент
  внеочередного cut — v0.42.0 чт 11.12). Ожидаемый класс версии по runbook —
  MINOR 0.43.0. W16-005 остаётся NEEDS_INFO; пин v0.42.0 не меняется.
- **Очередь Metalogos жива**: открытых PR — 6 (№1096 / PR #2383, N-1 ниша C9,
  + 5 dependabot); N-1 открыты №1096–1100, №1110, диспатч #2264; диспатч RSI-1
  #2333 открыт под закрытие владельцем (волна смержена).
- Стапель живьём: HEAD `b21db66` (W19-008), CI main зелёный; intake v0.42.0
  SHA256 OK; npm ci 7 проектов; orchestrator **318/318** c MLOG_BIN (0 skip),
  client **62/62**, autopsy 13, design 32, docs 8, gtm 19, companion 6;
  tsc orchestrator/client чистый; runner **11 гейтов PASS** (04 — явный SKIP
  без настроенного ревьювера, конвенция W13-001).
- Заблокированная полоса не изменилась и от релиза не зависит: W18-002/007
  (человек), issue #9 (движок), #20 (R1–R3), монетизация/#1, DEC-001/#3,
  DEC-002/#4 — решения владельца (docs/DISPATCH.md).

## Обновление сверки Metalogos 2026-12-17, день (W18-008)
- Наряд [W18-008](../.tickets/W18-008-mlog-sverka-update-2026-12-17.md) — DONE:
  внутридневное обновление W18-000. **PR #2367 смержен** (HEAD `dd199e27`,
  17.12 10:51 MSK): diff — 2 docs-файла (CHANGELOG +1/−1, docs/metrics +1/−1),
  `src/` не тронут — **расширение MX-007 цело**.
- **Main GREEN по всем blocking-гейтам**: 71 проверка на HEAD — 68 success /
  2 skipped / 1 failure; `Honest boundary protocol (№604)` — success. RED с
  16.12 устранён. Единственный отказ — `coverage (non-blocking)`: в его lane
  1013 pass / 1 fail (юнит-тест `n1061_unit_absence_reads_empty`, md_memory);
  на предыдущем HEAD `fb03321` lane был success, diff #2367 docs-only — flake
  неблокирующего lane, не регресс (наблюдение для очереди Metalogos).
- Открытых PR — 0; релизы/теги без изменений: последний **v0.42.0** (11.12),
  версия 0.42.1, draft нет. Очередь подтверждена: RSI-1 — merged
  1116/1117/1118/1122/1123, готовы к старту 1119/1120/1124/1125, 1121 и
  1126–1129 за цепочкой; N-1 — открыты 1093, 1096–1100, 1110.
- **Риск поезда снят**: rc 19.12 → публикация 21.12 по расписанию (В111 §2 —
  тег в RED-период не режется; теперь main зелёный). W16-005 остаётся
  NEEDS_INFO до релиза с MX-007; пин v0.42.0 не меняется. **Вердикт: исполнять
  наряды можно** — и в Metalogos, и в Стапеле.

## Сверка Metalogos 2026-12-17 (W18-000, вне очереди)
- Наряд [W18-000](../.tickets/W18-000-mlog-sverka-2026-12-17.md) — DONE: проверка
  по команде владельца «можно ли продолжать исполнять наряды». **Вердикт: можно** —
  и в Metalogos, и в Стапеле.
- Metalogos: HEAD `fb03321` (17.12 09:55 MSK, наряд №1118), 38 коммитов после
  v0.42.0, версия 0.42.1; последний релиз/тег — **v0.42.0** (11.12), новых нет.
- **Main RED с 16.12** по единственному blocking-гейту `Honest boundary protocol
  (№604)` — детерминированное ложное срабатывание словаря в CHANGELOG-строке №1116
  (цепь `VM → label → leak` в описании behavior-neutral изменения); остальные
  62 проверки HEAD — success, `Build and Release`/`Edge profile` — success.
  Внеочередной P1 фикс **PR #2367** открыт: mergeable, changed_files 2 (+1/−1),
  на 10:30 MSK — 59 success / 0 fail / 3 pending (`test-integration` blocking).
- **Расширение MX-007 цело**: `src/graph_compile.rs` после v0.42.0 менялся только
  №1106 (`c40a98d`, +1053/−2); `src/wave*.rs`/`src/skill*.rs` — 0 коммитов;
  `c40a98d` — предок HEAD. Наш граф совпадает с константой их теста №1106
  (различие — только завершающий перевод строки файла).
- **Очередь Metalogos жива**: RSI-1 — merged 1116/1117/1122/1123; готовы к старту
  1119/1120/1124/1125; 1121 и 1126–1129 ждут цепочку. N-1 — открыты 1096–1100, 1110.
  Аудит merge↔CI #2350: 13 merge — все класса `convention` (номер PR в squash-хвосте),
  ни одного `not-green`.
- **Риск поезда**: пока main RED, релизный тег не режется (В111 §2, C3-a T3);
  rc 19.12 → публикация 21.12 требует мержа #2367 до среза. W16-005 остаётся
  NEEDS_INFO, пин v0.42.0 не меняется.
- Проверено: GitHub API (releases/tags/check-runs/job logs/pulls/2367/issues),
  `git log v0.42.0..HEAD` по файлам wave/skill/graph, байт-сравнение фикстуры;
  пин v0.42.0 живьём — intake SHA256 OK, orchestrator 247/247, client 39/39,
  runner 11 гейтов PASS.

## Сверка Metalogos 2026-12-14 (W16-006, вне очереди)
- Наряд [W16-006](../.tickets/W16-006-mlog-release-sverka.md) — DONE: fail-closed
  сверка по команде владельца «переходи на новый релиз Metalogos». Расширение MX-007
  смержено в main (№1106, ADR-0238 canvas-диалект, коммит c40a98d4f0f6, issue #2310
  закрыт 08:54); MX-008 (№1107, вариант (а) docs-only) и MX-009 (№1108, не наш) —
  там же. Наш docs/machine-graph.json — байт-в-байт intake-фикстура их теста
  n1106_stapel_instance_exports_and_round_trips_without_canvas_changes
  (blob 6110989f900b…); CI merge-коммита зелёный (63 проверки, blocking success).
- Релиза с расширением НЕТ (последний v0.42.0 от 11.12, draft нет; строки в
  [Unreleased]). Правило Metalogos «the machine never publishes» (ADR-0179/0189 §5):
  rc сб 12:00 MSK → стенд вс → публикация владельцем пн; ближайший поезд — rc 19.12,
  публикация пн 21.12; либо внеочередной cut владельца (прецедент v0.42.0 11.12).
- Живой прогон в песочнице до релизного бинаря невозможен: glibc 2.36; CI-артефакты
  build.yml/ci.yml (ubuntu-latest) требуют glibc 2.43 (hard) — не запускаются;
  релизный бинарь (ubuntu-24.04, weak 2.39) запускается — проверено на v0.42.0
  (fetch + smoke OK). Dry-run release.yml — 403 (PAT без actions:write на Metalogos).
- Решение владельца 2026-12-14 (чат): **ждать поезд**. W16-005 остаётся NEEDS_INFO;
  пин intake v0.42.0, схема/граф-экземпляр/экспорт не меняются (ADR-0236 §3).
  Переход подготовлен: [intake-runbook](research/mlog-release-intake-runbook.md)
  (триггер, TAG/SHA256-патч fetch-mlog.sh, round-trip, suite, закрытие W16-005, docs).
- Проверено: GitHub API (releases/tags/compare/check-runs/issue #2310), байт-сравнение
  фикстуры №1106 с нашим графом — совпадает; валидатор ticket-v1 63/63 VALID;
  runner 11 гейтов PASS; orchestrator 247/247 с MLOG_BIN 0.42.0; client 39/39.
  Трекинг-issue #2 обновлён комментарием сверки.

## Волна W17 (2026-12-13, техдолг по решению владельца)
- Наряд [W17-001](../.tickets/W17-001-auth-persistence-http.md) — DONE:
  персистентность auth (JSON-файлы, атомарная запись tmp+fsync+rename, fail-closed
  загрузка PERSIST_LOAD_FAILED) + HTTP-роуты startAuthServer: POST
  /auth/register|login|logout, GET /auth/me; cookie HttpOnly+SameSite=Lax,
  серверная инвалидация; 409/401/400/413/404/405 детерминированы; main.ts
  (PORT 8783, STAPEL_AUTH_DIR → .data/auth вне git); UserStore/SessionStore
  расширены аддитивно (seed/onChange/records), in-memory дефолт сохранён —
  проверено: persist.test 11/11, server.test 12/12, auth.test 8/8 без изменений,
  интеграционный smoke по HTTP, на диске только scrypt-хеш.
- Наряд [W17-002](../.tickets/W17-002-session-feed.md) — DONE: SessionFeed —
  реестр состояний (контракт L1 attention.ts) + append-only журнал с монотонным
  seq (cap 1000); transition в read только из unread; applyRouterEvent пишет все
  5 типов RouterEvent (MX-002) без изменения состояния; routerFeedBridge
  (NOT_FOUND проглатывается, onExhausted → failed); startSessionServer: GET
  /sessions {sessions,seq}, GET /events?since=N, POST /sessions,
  /sessions/transition, /sessions/router-event; main.ts (PORT 8784, in-memory) —
  проверено: feed.test 13/13 (2 интеграционных на реальном ModelRouter:
  fallback_used виден в фиде, exhausted → failed), server.test 11/11.
- Наряд [W17-003](../.tickets/W17-003-client-live-feed.md) — DONE: живой фид в
  App — client feed.ts (pollFeed/parseFeedSnapshot/mergeFeedSessions, транспорт
  инъектируется, fail-closed: unreachable/invalid не роняют App); app.tsx: опрос
  VITE_FEED_URL (дефолт /api/sessions) каждые 5 секунд, индикатор «фид: live/off»,
  AttentionQueue на слитом списке, read-overlay при открытии фидовой сессии;
  vite dev-proxy /api → ORCH_SESSIONS_URL (127.0.0.1:8784); attention.ts и
  session-store.ts не тронуты — проверено: feed.test 8/8, client 39/39, tsc
  чистый, vite build зелёный.
- Наряд [W17-004](../.tickets/W17-004-w16-005-decision-record.md) — DONE:
  решение владельца по W16-005 (вариант B, «Металогос расширен», чат 2026-12-13)
  зафиксировано + fail-closed сверка: релиза с расширением нет (последний
  v0.42.0 от 2026-12-11; issues MX-007 — 0; коммиты main после тега — N1 specs),
  W16-005 остаётся NEEDS_INFO до релиза; схема/граф/экспорт не изменены.
- Наряд [W17-005](../.tickets/W17-005-wave-docs.md) — DONE: docs волны —
  API.md (+36 export), claims.json 35 (+8), limitations #1/#12/#13/#16/#28/#29
  приведены к факту, ROADMAP (W17 DONE), METALOGOS_EXTENSIONS MX-007 (решение B +
  сверка), CHANGELOG, README.
- Проверено: orchestrator 247/247 с MLOG_BIN (229 pass / 18 skip без него),
  client 39/39, design 18, gtm 19, autopsy 13, docs 8, companion 6; tsc
  оркестратора и клиента чистый; runner 11 гейтов PASS.
- Параллельность волны доказана dry-run planWave + LockMatrix: батчи
  [W17-001 ∥ W17-002 ∥ W17-004] → [W17-003] → [W17-005] (непересекающиеся
  targets). Реализация в основном дереве — то же решение, что в W13–W15 (worktree
  без node_modules не позволяет гонять тесты).

## Волна M10 (2026-12-07)
- Наряд [M10-001](../.tickets/M10-001-design-orchestrator.md) — DONE: Дизайн-Оркестратор
  (design-worker) — нормализация вывода движков в токены DESIGN_SPECS §1 и карту
  компонентов; brand guard (off-palette → REJECTED), NEEDS_INFO для неизвестных
  форматов; 10/10 тестов, tsc воркера чистый.
- Наряд [M10-002](../.tickets/M10-002-gtm-honesty.md) — DONE: GTM-воркер — копирайтинг
  только из verified claims с evidence; гейт 11_gtm_honesty (маркетинг не обгоняет
  инженерию); landing.md + seo.json сгенерированы из claims.json; 8/8 тестов.
- Наряд [M10-003](../.tickets/M10-003-budget-report.md) — DONE: бюджет-отчёт поверх
  BudgetLedger — группировки по волнам/тикетам/моделям, флаги превышений (семантика
  BudgetGuard), детерминированный Markdown; 6/6 тестов; docs/budget-report.md
  (синтетический демо-прогон, помечен).
- Наряд [M10-004](../.tickets/M10-004-attention-queue.md) — DONE: карточка №4
  needs-attention-queue (clean-room) — приоритет failed > unreachable > needs-input >
  unread, nextAttention одной командой, markRead снимает только unread;
  attention.ts + AttentionQueue.tsx; 7/7 тестов; интеграция в app.tsx — отдельный наряд.
- Наряд [M10-005](../.tickets/M10-005-billing-paywall.md) — NEEDS_INFO: матрица и границы
  Free аппрувлены владельцем (matrix_free=approve), цены/провайдер/триал отложены
  (defer_prices) → billing-код не пишется.
- Наряд [M10-006](../.tickets/M10-006-wave-docs.md) — DONE: docs волны — API.md
  (+31 export), claims 18, limitations #25–#28, MONETIZATION §3 → [ЧЕЛОВЕК],
  ROADMAP M10 DONE (billing NEEDS_INFO), CHANGELOG, бюджет-отчёт.
- Проверено: orchestrator suite 172/172, client 21/21, design 10/10, gtm 8/8,
  tsc OK; runner 11 гейтов PASS; dry-run батчи [M10-001 ∥ M10-002 ∥ M10-003 ∥ M10-004] → [M10-006].

## Волна W14_PATTERNS (2026-12-07)
- Наряд [W14-001](../.tickets/W14-001-verified-checkpoint.md) — DONE: карточка №3
  verified-checkpoint-move — checkpoint.ts (манифест + SHA-256 потоково чанками
  64 KiB, allowlist нагрузок без секретов, frontier журнала: append допустим,
  подмена префикса → fail) + FactorySession.verifiedSwap (teardown только после
  verify; провал → CHECKPOINT_VERIFY_FAILED, старый роутер цел); 7/7 + 6/6 тестов.
- Наряд [W14-002](../.tickets/W14-002-memory-hygiene.md) — DONE: карточка №5
  agent-memory-hygiene — hygiene.ts (admission: только меняющее поведение;
  work-log без руководства отклоняется и удаляется prune; операционные события
  step N: frontier-protected) + MarkdownMemory.rewriteJournal (атомарно);
  7/7 + 5/5 тестов.
- Наряд [W14-003](../.tickets/W14-003-wave-docs.md) — DONE: docs волны
  (API.md +19 export, limitations #19/#23/#24, ROADMAP, claims 13, CHANGELOG).
- Параллельность доказана dry-run planWave + LockMatrix: батчи
  [W14-001 ∥ W14-002] → [W14-003].
- Проверено: полный suite 166/166, tsc OK, runner 10 гейтов PASS.
- Осталось из аппрува all5_w13: только карточка №4 needs-attention-queue — с M10 (UI).

## Волна W13_PATTERNS (2026-12-07)
- Аппрув владельца (чат, опция all5_w13): все 5 clean-room карточек mjolnir →
  approved-by-human (approvePattern ×5, patterns/_index.json). Очереди:
  W13 = №1+№2; W14 = №3 verified-checkpoint-move + №5 agent-memory-hygiene;
  №4 needs-attention-queue — с M10 (UI).
- Наряд [W13-001](../.tickets/W13-001-fail-closed-review.md) — DONE: fail-closed
  вердикт ревью (classifyReviewOutput + ReviewBase) + гейт 04 реализован
  (CLEAN только сентинел, пустой ответ → FAILED, без ревьювера — явный SKIP);
  10/10 тестов, включая subprocess-прогон гейта.
- Наряд [W13-002](../.tickets/W13-002-quota-runway.md) — DONE: quota-runway
  роутинг (окна/sustainable pace/runway/тиры/автопродолжение ≤16 часов) +
  quota-advisor в ModelRouter (только priority; manual и режим без quota не
  изменены); 14/14 новых тестов, router.test 7/7 зелёные.
- Наряд [W13-003](../.tickets/W13-003-wave-docs.md) — DONE: docs волны
  (API.md, limitations #2/#19/#21/#22, ROADMAP, claims, CHANGELOG).
- Параллельность доказана dry-run planWave + LockMatrix: батчи
  [W13-001 ∥ W13-002] → [W13-003]; реализация в основном дереве (worktree
  без node_modules не позволяет гонять тесты — решение раскрыто в отчёте).
- Проверено: полный suite 149/149, tsc OK, runner 10 гейтов PASS.

## Волна W09_M8 (2026-12-06)
- Наряд [W09-001](../.tickets/W09-001-tech-writer.md) — DONE: Tech Writer пост-процессор, 8/8 тестов.
- Наряд [W09-002](../.tickets/W09-002-honesty-gates.md) — DONE: гейты docs_claims + docs_no_hype.
- Наряд [W09-003](../.tickets/W09-003-examples-freshness.md) — DONE: docs_examples + docs_freshness + docs/API.md; runner 10 гейтов PASS.
- Наряд [W10-001](../.tickets/W10-001-skills-registry.md) — DONE: механизм скиллов (реестр/find/install/update/approve), MX-006 владельцу.
- Наряд [W10-002](../.tickets/W10-002-skills-use.md) — DONE: use-мост в contextMarkdown mlog + docs/SKILLS.md.
- Наряды [W11-001](../.tickets/W11-001-lock-matrix.md), [W11-002](../.tickets/W11-002-worktree.md), [W11-003](../.tickets/W11-003-parallel-wave.md) — DONE: M9 параллелизм без затирания кода (B9).

## Волна W08_M7 (2026-12-06)
- Наряд [W08-001](../.tickets/W08-001-autopsy-worker.md) — DONE: Патологоанатом, вердикт по коду, 7/7 тестов.
- Наряд [W08-002](../.tickets/W08-002-clean-room-patterns.md) — DONE: Техничка clean-room, human approval, 6/6 тестов.

## Волна W07_M6 (2026-12-06)
- Наряд [W07-001](../.tickets/W07-001-mlog-sandbox.md) — DONE: песочница mlog (capability/fs/secret гейты), 5/5 тестов.
- Наряд [W07-002](../.tickets/W07-002-project-preview.md) — DONE: превью проектов, guard путей, 4/4 тестов.
- Наряд [W07-003](../.tickets/W07-003-local-companion.md) — DONE: local-companion (allowlist/confirm/журнал/Ollama), 6/6 тестов.

## Волна W06_M5 (2026-12-06)
- Наряд [W06-001](../.tickets/W06-001-wave-planner.md) — DONE: планировщик волн DAG + анти-героизм precheck, 8/8 тестов.
- Наряд [W06-002](../.tickets/W06-002-wave-runner.md) — DONE: runner волн, анти-героизм (pre+post budget), CONTEXT после шага, 6/6 тестов.

## Волна W05_REBASE (2026-12-06)
- Наряд [W05-001](../.tickets/W05-001-mlog-runtime.md) — DONE: intake mlog v0.40.2 + MlogClient + аудит + MX-задания, 4/4 тестов.
- Наряд [W05-002](../.tickets/W05-002-agent-on-mlog.md) — DONE: агентный шаг на mlog (нативные routing/breaker/compress), 5/5 тестов; аудит исправлен, MX-002 сужен.
- Наряд [W05-003](../.tickets/W05-003-graph-to-mlog.md) — DONE: граф→.mlog + кнопка в превью, 14/14 тестов, mlog check/run OK.

## Волна W04 (2026-12-06)
- Наряд [W04-001](../.tickets/W04-001-memory-markdown.md) — DONE: память Markdown + METALOGOS_EXTENSIONS, 4/4 тестов.
- Наряд [W04-002](../.tickets/W04-002-compaction.md) — DONE: сжатие контекста, 5/5 тестов.
- Наряд [W04-003](../.tickets/W04-003-hot-swap.md) — DONE: hot-swap провайдера, 4/4 тестов.

## Волна W03 (2026-12-06)
- Наряд [W03-001](../.tickets/W03-001-router-core.md) — DONE: router manual+priority+circuit breaker, 7/7 тестов.
- Наряд [W03-002](../.tickets/W03-002-budget.md) — DONE: ledger + Budget Guard, 6/6 тестов.
- Наряд [W03-003](../.tickets/W03-003-http-provider.md) — DONE: HTTP-провайдер, 5/5 тестов (локальный stub).

## Волна W02 (2026-12-06)
- Наряд [W02-001](../.tickets/W02-001-canvas-inspector.md) — DONE: холст + инспектор, 10/10 тестов, tsc чистый.
- Наряд [W02-002](../.tickets/W02-002-preview.md) — DONE: превью vite 0.0.0.0:5173, build + HTTP-проверки зелёные.

## Волна W01 (2026-12-06)
- Наряд [W01-001](../.tickets/W01-001-init-repo.md) — REVIEW: compose (healthcheck
  start_period, restart, loopback), npm-скрипты check/compose:*, README quickstart.
- Проверено: гейты 01/05 OK; npm-скрипты OK; статическая проверка compose OK;
  lock-файлы client/orchestrator пусты (ML-пакетов нет), воспроизведено на чистом клоне.
- НЕ проверено: runtime healthcheck PostgreSQL — в песочнице агента нет Docker
  (limitations.md #11; владелец принял статический критерий, W01-001 → DONE).
- Наряд W01-006 — DONE: логотип в шапке README (распоряжение владельца).
- Наряд [W01-004](../.tickets/W01-004-schema-validation.md) — DONE: валидатор схем, 7/7 тестов; devDeps typescript/tsx (amendment).
- Наряд [W01-005](../.tickets/W01-005-first-gate.md) — DONE: gate-runner + гейт 01 с аргументами; 7/7 тестов; devDep yaml (amendment).
- Наряд [W01-002](../.tickets/W01-002-auth-skeleton.md) — DONE: auth-скелет, 8/8 тестов; аппрув владельца в чате 2026-12-06.
- Наряд [W01-003](../.tickets/W01-003-artifacts-storage.md) — DONE: артефакты в репозитории проекта, 4/4 тестов, гейт 05 на сгенерированном дереве.

## Следующий шаг
Волны W01–W19 закрыты (M10 закрыт: 5/6 нарядов DONE, M10-005 billing NEEDS_INFO);
W16-005 закрыт 2026-12-23 (переход на релиз Metalogos v0.43.0, пин 0.43.0,
round-trip зелёный; холст/схема/экспорт не менялись — вариант B).
Волна W18 (частично): W18-001/003/004/005/006/009 DONE; W18-002 PENDING —
приёмочный сценарий «идея → сайт» в агентской песочнице неисполним
(Docker/DEC-002/визуальная приёмка — нужен человек); W18-007 BLOCKED
(в requires W18-002).
Волна W19 (2026-12-19…20): W19-001…007 DONE по диспатчу; W19-008 DONE
(e2e «логин → свой фид», межпроцессная свежесть SessionStore); W19-009 DONE
(сверка Metalogos 20.12: исполнять можно).
Волна W20 (2026-12-24, решение владельца в #20 «Если это улучшает наш проект,
то заводи полноценные наряды»): W20-001 конвенция Spec Delta
([docs/SPEC_DELTA.md](SPEC_DELTA.md)), W20-002 каталог живых спеков
([docs/specs/](specs/README.md): auth, sessions-feed, gates, design-contract,
сценарии↔тесты 1:1), W20-003 машинные коды gate-runner
([docs/GATE_CODES.md](GATE_CODES.md), codes.test 9/9), W20-004 docs волны +
слияние пилотной дельты gates.7 в спек gates, W20-005 хвост волны DONE
(CHANGELOG-запись git-ом + сведение переноса API.md — оба отклонения W20-004
сняты). Пилот конвенции прошёл полный
цикл: дельта наряда → код+тесты → слияние в живой спек.
Metalogos: пин **0.43.0** (релиз 23.12 10:20:59Z содержит MX-007/MX-008;
переход W16-005 исполнен по intake-runbook — см. секцию выше); MX-004
(mlog serve + session_auth) проверен прогоном на 0.42.0 (W18-006) и
перепроверен на 0.43.0 (2026-12-26, матрица 16/16).
Заблокированная полоса и следующий шаг — в docs/DISPATCH.md.
Решения владельца 2026-12-26 (issue #1/#3/#4/#9): DEC-002 — цены моделей в
prices.json ПОДТВЕРЖДЕНЫ (состав моделей W18-002 — ещё открыт); #9 — первый
дизайн-движок ВНУТРЕННИЙ на компонентах Metalogos (наряд W21-001 PENDING, issue #27);
#1 billing — отсрочка подтверждена; DEC-001 — B7 отложен до зелёного W18-002,
границы V1/ADDENDUM §12 УТВЕРЖДЕНЫ, M11 НЕ в план (возврат после приёмки MVP),
слоган/аудитория/УТП утверждены по S2, товарные знаки МКТУ 9/42 — проверку заказать
(вне песочницы; Устав §7 п.4, чек-лист).
Открытые решения владельца: (1) цены/провайдер/триал — MONETIZATION.md §5
(issue #1), DEC-002 — состав моделей приёмочного прогона (issue #4);
(2) DEC-001 — готовность Metalogos (B7), границы V1/M11, слоган, домены
(issue #3); (3) W18-005 (ТЗ S5): какой внешний AI-UI движок подключить первым —
внешний генератор | внутренний на компонентах Metalogos | мудборд/референсы
(issue #9); (4) W18-002 — прогон compose + визуальная приёмка (человек,
issue #6; после него — W18-007); (5) секрет CI_POSTGRES_PASSWORD для
compose-job в CI (закроет limitations #11).
Следующие технические шаги (без аппрува владельца, по DISPATCH):
фид SSE/long-polling вместо поллинга (по решению владельца); спеки новых
доменов — дельтами будущих нарядов по конвенции W20-001; MX-004 перепроверить
на 0.43.0 при первом живом прогоне mlog serve. Runtime healthcheck compose
повторить при первом реальном прогоне (limitations #11).

---
Навигация: [Устав](PROJECT_CHARTER.md) · [Дизайн](DESIGN_SPECS.md) · [План](ROADMAP.md) ·
[Состояние](CONTEXT.md) · [Ограничения](limitations.md) · [Приёмка](ADDENDUM_01_INTAKE.md) ·
[ТЗ](../PROJECT_BRIEF.md)
