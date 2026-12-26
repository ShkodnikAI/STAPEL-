# METALOGOS_EXTENSIONS — задания владельцу на доработку Metalogos

Правило ТЗ (строка 222): недостающий функционал не обходится костылём в Стапеле —
он фиксируется здесь как задание, и владелец дорабатывает Metalogos до нужных
функций и паттернов. Аудит-основание: [METALOGOS_AUDIT.md](METALOGOS_AUDIT.md).
Каждое задание: что добавить, контракт приёмки, evidence отсутствия.

## MX-001 — Провайдер памяти Markdown (P0)
**Что:** first-class провайдер памяти Markdown: чтение/запись секций `CONTEXT.md`,
append-only `MEMORY.md`, атомарная запись (tmp+rename+fsync), `flush()` перед сжатием.
**Зачем:** ТЗ Стапеля требует Markdown-память (CONTEXT.md/MEMORY.md) как источник правды
для модели; в mlog память = SQLite KV/FTS + session HashMap (`src/builtins/memory.rs`,
`docs/MEMORY_ROADMAP.md`) — Markdown-провайдера нет.
**Приёмка:** builtin'ы `md_context_read/md_context_write/md_journal_append/md_flush`;
контракт-тесты: round-trip секций, сохранность соседних секций, append-only порядок,
fsync до сжатия; пример pattern'а, читающего CONTEXT.md в контекст learnable-паттерна.
**Временный адаптер Стапеля:** `orchestrator/src/memory/markdown.ts` (до доработки).

## MX-002 — Retryable-набор ТЗ §9 и UI-события failover (P1, сужен после исправления аудита)
**Что:** (а) подтвердить прогонами или доработать: failover переходит к следующему
провайдеру на {429, 403, 5xx, timeout} по ТЗ Стапеля §9 (retry-ladder сейчас считает
403 fatal — `src/llm.rs:317,425`; поведение failover-петли на 403 не проверено прогонами);
(б) события `fallback_used / provider_unavailable / provider_recovered` наружу (MCP/CLI)
для UI-уведомлений (decision_trace.rs есть — проверить экспозицию).
**Зачем:** цепочка + circuit breaker УЖЕ ЕСТЬ нативно (llm-блок, SmartRouter, наряд №4,
tests/naryad_880_failover_coverage.rs) — первая версия аудита ошибочно объявила их
отсутствующими; исправлено в W05-002. Остаются только непроверенные/недостающие части.
**Приёмка:** контракт-тесты failover на 403/503/timeout по семантике
`orchestrator/src/router/router.test.ts`; события видны MCP-клиенту.
**Временный адаптер Стапеля:** `orchestrator/src/router/*` — только до подтверждения/доработки.

## MX-003 — Runtime-API волн и нарядов (DAG + анти-героизм) (P1)
**Что:** runtime-планировщик: `wave_plan(tickets with requires)` → порядок/запрет
параллелизма до отдельного решения; лимиты попыток/бюджета на наряд → пауза+эскалация;
`wave_report` (статусы, evidence, отчёт волны).
**Зачем:** процесс наряды/волны в Metalogos есть как governance (коммиты, GOVERNANCE.md),
но runtime-API планировщика нет; ТЗ Стапеля §волны требует DAG и анти-героизм в runtime.
**Приёмка:** MCP/CLI-инструменты wave_plan/wave_report; контракт-тесты DAG (цикл → отказ,
requires не выполнены → блок), лимит попыток → пауза; отчёт волны в Markdown.
**Временный адаптер Стапеля:** планировщик W05-002/M5 (до доработки).

## MX-004 — Session-auth для serve/PWA (P2, опционально)
**Что:** пользователей/сессии для `mlog serve` (регистрация, scrypt-хеши, HttpOnly-cookie).
**Зачем:** сейчас только bearer для MCP (`mcp_server.rs`); продуктовый web-auth Стапеля
остаётся слоем продукта, но может жить в Metalogos как общий компонент.
**Приёмка:** контракт-тесты по семантике `orchestrator/src/auth/auth.test.ts` (8 кейсов).
**Решение владельца:** брать в Metalogos или оставить продуктовый слой Стапеля.

## MX-005 — Компилятор machine-graph-v1 → .mlog flows (P1)
**Что:** экспорт графа машины (схема `machine-graph-v1`) в .mlog: узлы → patterns/flows,
рёбра → поток данных; `mlog check` сгенерированного кода зелёный.
**Зачем:** холст Стапеля собирает машину визуально; исполнения графа в mlog нет.
**Приёмка:** CLI/MCP `graph_compile`; контракт-тест: граф из 5 узлов → flows компилируются
и check зелёный; round-trip graph→mlog→graph сохраняет id узлов.
**Временный адаптер Стапеля:** генерация .mlog в клиенте (W05-003).

## MX-006 — Нативная поддержка скиллов (P1)
**Что:** реестр скиллов и инъекция SKILL.md-инструкций в контекст learnable-паттерна на
стороне Metalogos: `mlog skill add/find/approve`, provenance-хранилище, статусы утверждения.
**Зачем:** экосистема открытых скиллов (skills.sh / agenticskills.io) растёт; Стапелю нужен
механизм расширения способностей агента mid-task, а в mlog его нет.
**Приёмка:** CLI/MCP `skill_find/skill_install`; install пишет provenance (repo/commit/sha256)
и pending-статус; контекст агента включает только approved-скиллы; контракт-тест на mlog.
**Временный адаптер Стапеля:** orchestrator/src/skills (W10-001/002), инструкции injected
через contextMarkdown learnable-паттерна (W05-002).

## Статусы

Сверка 2026-12-13 (наряд W16-004): владелец закрыл MX-001…MX-006 в Metalogos,
поднят пин intake на **v0.42.0** (source commit `4b1eadbde89b`, SHA256 бинаря
`9fba6295e7c12aae3c8c8c5dac2d3f68131c6af0e301f8c9718954d4245e9806`, проверена
`SHA256SUMS` и фактическим хешем загрузки). Каждая строка ниже проверена **живым
 прогоном** binary 0.42.0 в песочнице, а не только по CHANGELOG Metalogos.

| MX | наряд mlog | статус | чем проверено (прогон 2026-12-13) |
|---|---|---|---|
| MX-001 | №1061 (0.41.0) | ВЫПОЛНЕНО | `mlog run examples/md_context_roundtrip.mlog` → `[][stapel context body]`; свой прогон: вторая секция добавлена, соседняя цела, `md_journal_append` даёт append-only `MEMORY.md`, `md_flush` отработал |
| MX-002 | №1062 (0.42.0) | ВЫПОЛНЕНО | `llm_failover_events()` исполняется (`count=0` на холостом кольце); в `src/llm.rs` — `is_forbidden` (403 больше не fatal), REFERENCE §6 держит строку события; контракт-тест `tests/naryad_1062_failover_semantics.rs` (9) |
| MX-003 | №1063 (0.42.0) | ВЫПОЛНЕНО | `mlog wave plan/report` поверх carrier-файла: цикл → `[WAVE_CYCLE] a -> b -> a`; три `fail` → `paused (ATTEMPTS_EXHAUSTED)` + эскалация (rc=3); attempt по paused → `[WAVE_ATTEMPT]`; `resume` без изменения потолка → тот же отказ; отчёт — Markdown |
| MX-004 | №1064 (0.42.0) | **ПРОВЕРЕНО ПРОГОНОМ** (W18-006, 2026-12-19; перепроверено на 0.43.0 — 2026-12-26, матрица 16/16, backend vm) | живой HTTP-прогон `mlog serve` c `session_auth: "true"` на бинаре v0.42.0 (intake SHA256 W16-001): матрица 16/16 совпала с эталоном REFERENCE §«Session auth» и контракт-теста №1064 — register 201 (дубль 409), login 200 + `_mlog_session` (HttpOnly; Secure; SameSite=Strict; Max-Age=86400), неизвестный пользователь и неверный пароль — идентичные 401 (нет перечисления), роли из регистрации доходят до `requires=[admin]`, CSRF №125 (403 без пары) и session-binding №262 (403 с несвязанным токеном), logout убивает сессию серверно (тот же cookie → 401); чтение исходников тега (`metalogos-server/src/session_auth.rs`, опция `session_auth` в `src/ast.rs`) подтверждено прогоном. Воспроизведение: [scripts/mlog-serve-check.sh](../scripts/mlog-serve-check.sh); отчёт и честный список непроверенного (персистентность между перезапусками без METALOGOS_HMAC_KEY, форма argon2id-хеша, пороги валидации, rate-limit): [research/mlog-serve-session-auth.md](research/mlog-serve-session-auth.md). Продуктовый auth Стапеля (`orchestrator/src/auth`) остаётся своим слоем, как и решал владелец |
| MX-005 | №1065 (0.41.0) + №1106 (0.43.0) | **ВЫПОЛНЕНО** (с 2026-12-23) | `mlog graph compile|parse` обратим и на документе ADR-0236 §2.2, и на **нашем холсте**: canvas-диалект `1.0.0` доехал в релизе v0.43.0 (№1106/MX-007, ADR-0238). На прежнем пине v0.42.0 наш `docs/machine-graph.json` отвергался `[GRAPH_VERSION]`; на 0.43.0 — компилируется, `check` OK, round-trip 12/12 и идемпотентен. См. MX-007 |
| MX-006 | №1067 (0.42.0) | ВЫПОЛНЕНО | `mlog skill add/find/approve/list/rm`: pack Стапеля регистрируется как `find-skills` (после W16-003), provenance + sha256, статус `pending`; `skill_read` до аппрува → `[SKILL_NOT_APPROVED]`, после `skill approve --actor` → контент |

## MX-007 — Свести схему холста и ADR-0236 (P1) [ЧЕЛОВЕК]

**Что:** ADR-0236 §2.2 задаёт свою `machine-graph-v1` (`version: "machine-graph-v1"`,
узлы `kind: source|pattern|output` с обязательным `body`, рёбра `from`/`to`, одна
линейная цепочка, терминалы канонические), а холст Стапеля (`client/src/schemas/machine-graph-v1.json`,
W02-001/W05-003) — `version: "1.0.0"`, узлы `type` из девяти ролей с `position`/`data.config`,
рёбра `id`/`source`/`target`, граф ветвящийся. Проверено прогоном 0.42.0 на нашем
`docs/machine-graph.json`: `[GRAPH_VERSION]`, а id `node-initializer` не является
идентификатором `.mlog` (`[GRAPH_ID]`).
**Зачем:** без сведения MX-005 непригоден для реальных машин холста: экспорт работает
только на подмножестве, которого у нас нет.
**Что решает владелец (A/B/C):** A — мигрировать холст на схему mlog; B — расширить
Metalogos под canvas-схему (ветвления, нелинейные flow, `input_type ≠ String`);
C — односторонний маппер в Стапеле с явной потерей ветвлений. ADR прямо запрещает
молчаливое расширение схемы, поэтому код не пишется до решения (наряд W16-005 NEEDS_INFO).

**Решение владельца (2026-12-13, чат; зафиксировано W17-004): вариант B** —
«Металогос расширен». Сверка fail-closed на 2026-12-13 расширения в публичном
репозитории НЕ нашла: последний релиз v0.42.0 (2026-12-11); поиск issues по
«MX-007» — 0 совпадений, по «graph»/«canvas»/«ADR-0236» — только закрытые
№1065/№2215 (тот самый MX-005 по схеме ADR-0236 §2.2); коммиты main после тега —
N1 niche specs C1–C9 (docs) и version bump 0.42.1 без релиза. W16-005 остаётся
NEEDS_INFO до релиза с расширением; схема, граф-экземпляр и экспорт Стапеля не
изменяются. Приёмка закрытия: релизный intake по SHA256 + зелёный round-trip
`mlog graph compile|parse` на нашем `docs/machine-graph.json` без изменений холста.

**Сверка 2026-12-14 (наряд W16-006): расширение смержено в main, релиза ещё нет.**
- №1106 (issue #2310, MX-007) закрыт 2026-12-14T08:54:20Z; коммит `c40a98d4f0f6` —
  canvas-диалект `1.0.0` (**ADR-0238**, extends ADR-0236): девять ролей W02-001
  (`CANVAS_ROLES`, неизвестная роль → `[GRAPH_SHAPE]`), kebab `node-*` id обратимо
  ↔ имена паттернов .mlog (`-`↔`_`, иначе `[GRAPH_ID]`), `data.body` verbatim либо
  документированный pass-through `return input`, структурный carrier `// canvas: {…}`
  (type/position/config/label восстанавливаются при parse), ветвления легальны —
  один flow на путь entry→terminal (`Main`, `Main_2`, …; fan-in несколькими flow;
  ровно один entry; циклы/висячие острова/multi-entry → `[GRAPH_SHAPE]`, cap 1024),
  `input_type` String|Int|Float|Bool с типизированной сигнатурой; round-trip полный
  и стабильный (`compile(parse(compile(doc))) == compile(doc)`). Ядро ADR-0236 §2.2
  байт-в-байт не тронуто; BREAKING: нет (аддитивно).
- Наш `docs/machine-graph.json` — **байт-в-байт intake-фикстура** их теста
  `n1106_stapel_instance_exports_and_round_trips_without_canvas_changes`
  (blob sha `6110989f900b64459ca931e139f4190fc75014a5`, fetched 2026-12-14);
  CI merge-коммита зелёный (63 check-runs, blocking success).
- **Релиза с расширением НЕТ**: последний v0.42.0 (2026-12-11), draft нет; строки
  №1106–1108 в `[Unreleased]`. Правило Metalogos «the machine never publishes»
  (ADR-0179/0189 §5): rc сб 12:00 MSK → стенд вс → публикация владельцем пн;
  ближайшие даты — rc 19.12, публикация **21.12**; либо внеочередной cut владельца
  (прецедент v0.42.0 11.12).
- Живой прогон в песочнице до релиза невозможен: glibc 2.36; CI-артефакты
  build.yml/ci.yml (ubuntu-latest) требуют glibc 2.43 (hard) — не запускаются;
  релизный бинарь (ubuntu-24.04, weak 2.39) запускается — проверено на v0.42.0
  (fetch + smoke OK). Dry-run release.yml недоступен: PAT без actions:write (403).
- **Решение владельца 2026-12-14 (чат): ждать поезд.** W16-005 остаётся NEEDS_INFO
  до релиза; пин intake v0.42.0, схема/граф/экспорт не меняются. Переход подготовлен:
  [intake-runbook](research/mlog-release-intake-runbook.md) (TAG/SHA256, round-trip,
  suite, закрытие W16-005, docs, issue #2).

**Сверка 2026-12-17 (наряд W18-000): расширение в main цело, релиза нет, main RED.**
- HEAD `fb03321` (17.12 09:55 MSK), 38 коммитов после v0.42.0, версия 0.42.1;
  последний релиз/тег — v0.42.0 (11.12), новых нет.
- `src/graph_compile.rs` после v0.42.0 менялся только коммитом №1106 (`c40a98d`,
  +1053/−2); `src/wave*.rs`/`src/skill*.rs` — 0 коммитов; `c40a98d` — предок HEAD.
  Наш граф по-прежнему совпадает с константой их теста №1106 (различие — только
  завершающий перевод строки файла).
- Main RED с 16.12 по единственному blocking-гейту `Honest boundary protocol (№604)` —
  ложное срабатывание словаря в строке CHANGELOG №1116; остальные 62 проверки HEAD —
  success. Внеочередной P1 фикс **PR #2367** открыт (mergeable, 59 success / 0 fail /
  3 pending на 10:30 MSK). Пока main RED, релизный тег не режется (В111 §2) —
  поезд rc 19.12 → публикация 21.12 требует мержа #2367 до среза.
- W16-005 остаётся NEEDS_INFO; пин intake v0.42.0, схема/граф/экспорт не меняются.

**Обновление сверки 2026-12-17, день (наряд W18-008): #2367 смержен — main GREEN.**
- HEAD `dd199e27` (17.12 10:51 MSK): diff #2367 — только `CHANGELOG.md` и
  `docs/metrics.md` (+1/−1 каждый); `src/` не тронут — расширение цело.
- CI на HEAD: 71 проверка — 68 success / 2 skipped / 1 failure
  `coverage (non-blocking)` (flake одного юнит-теста `n1061_unit_absence_reads_empty`
  в неблокирующем lane; на предыдущем HEAD lane был success, diff docs-only —
  не регресс). Все blocking-гейты, включая `Honest boundary protocol (№604)`, —
  success; RED с 16.12 устранён. Открытых PR — 0.
- Релиза по-прежнему нет (последний v0.42.0 от 11.12, версия 0.42.1); поезд
  rc 19.12 → публикация 21.12 по расписанию — RED-риск (В111 §2) снят.
- W16-005 остаётся NEEDS_INFO до релиза; пин intake v0.42.0 не меняется.

**Сверка 2026-12-20 (наряд W19-009): main GREEN, RSI-1 смержена, релиза нет — rc поезда 21.12 не нарезан.**
- HEAD `6c7042d8` (№1129, PR #2341, 19.12 21:22 UTC — docs-sync, закрывает волну
  RSI-1); 64 check-run на HEAD — 63 success / 1 skipped / 0 failure,
  `Honest boundary protocol (№604)` — success. Волна RSI-1 «Субстрат» смержена
  полностью (№1116–№1129); очередь жива: N-1 — открыт PR #2383 (№1096, ниша C9),
  issues №1096–1100/№1110/диспатч #2264; всего 6 открытых PR (+ 5 dependabot).
- Расширение цело: `src/graph_compile.rs` после v0.42.0 — только №1106
  (`c40a98d`); `src/wave*.rs`/`src/skill*.rs` — 0 коммитов; наш граф по-прежнему
  совпадает с константой их теста №1106 (различие — только завершающий перевод
  строки файла).
- Релиза с MX-007 НЕТ: последний v0.42.0 (11.12), draft нет, версия 0.42.1.
  **rc-тег поезда 21.12 на 20.12 05:02 UTC не нарезан** (v0.42.1-rc.*/v0.43.0-rc.*
  отсутствуют, release.yml не запускался с 11.12) — расписание «rc сб 12:00 MSK»
  (ADR-0189 §5) сдвинулось; публикация 21.12 всё ещё возможна, но остаётся актом
  владельца (the machine never publishes; прецедент внеочередного cut — v0.42.0
  чт 11.12). Ожидаемый класс версии по runbook — MINOR 0.43.0.
- W16-005 остаётся NEEDS_INFO до релиза; пин intake v0.42.0, схема/граф/экспорт
  не меняются. Вердикт сверки: исполнять наряды можно в обоих репозиториях.

**ПЕРЕХОД ИСПОЛНЕН 2026-12-23 (наряд W16-005 → DONE): релиз v0.43.0 опубликован, пин поднят.**
- Триггер runbook наступил: `v0.43.0` опубликован **2026-12-23T10:20:59Z**
  (source commit `0acc0c04f753`, runner ubuntu24, rustc 1.100.1), ассеты
  `mlog-linux-x86_64` + `SHA256SUMS` + `BUILD-INFO.txt` на месте; compare
  `v0.42.0...v0.43.0` — 62 коммита, содержит №1106 (`c40a98d4f0f6`, MX-007) и
  №1107 (`202e59f7ac71`, MX-008). Класс версии совпал с ожиданием runbook (MINOR).
- Intake проверен не по документации, а фактом загрузки: SHA256 бинаря
  `365d6d9de2b7daab04cf301d26a5cb0e1f9cd843c32e99d6933af901bf30bfad` — равна и
  строке в `SHA256SUMS` релиза, и хешу скачанного файла; `scripts/fetch-mlog.sh`
  прогнан целиком на чистом каталоге → `mlog v0.43.0 intake OK`,
  `mlog --version → 0.43.0` (weak `GLIBC_2.39` при glibc 2.36 — предупреждение,
  exit 0; то же, что и на 0.42.0).
- **A/B на одном и том же холсте — блокировка снята именно этим релизом:**
  бинарь `0.42.0` на `docs/machine-graph.json` → `error: [GRAPH_VERSION] …`;
  бинарь `0.43.0` на том же файле → `written`, `check → OK: no issues found`,
  parse-back восстанавливает `id`/`version`/`metadata`/5 узлов/4 ребра.
- Критерий round-trip уточнён прогоном: побайтовое равенство JSON — **неверный**
  критерий (шаг 4 runbook давал ложный FAIL). parse-back добавляет дефолты
  (`name: "Main"`, `input_type`, `input_value`) и упорядочивает узлы по топологии
  потока. Их же контракт №1106 — структурная эквивалентность + идемпотентность
  `compile(parse(compile(doc))) == compile(doc)`: **12/12 PASS** (version, id,
  metadata, input_type, множество id, type/position/label/config каждого узла,
  отсутствие фейкового `data.body`, рёбра id/source/target, порядок рёбер = цепочка),
  перекомпиляция parse-back даёт **байт-в-байт** тот же `.mlog`. Холст, схема и
  экспорт не менялись (ADR-0236 §3 / ADR-0238: сведение — на стороне Metalogos).
- Живой тест на это: `MX-007/W16-005` в `orchestrator/src/mlog/client.test.ts`.
- Suite на новом пине: orchestrator **319/319** (было 318; +1 новый живой тест),
  client **62/62**, design **32/32**, gtm **19/19**, autopsy **13/13**, docs **8/8**,
  companion **6/6**; `tsc --noEmit` чистый во всех 7 проектах; `vite build` зелёный;
  гейт-раннер **11/11 PASS** (04 — явный SKIP без настроенного ревьювера).

## MX-008 — Уточнить тип `evidence` в ADR-0235 §2.2 (P3)

**Что:** в схеме билета `evidence` — список строк, а событие попытки принимает
`evidence` только строкой: `{"outcome":"ok","evidence":["a","b"]}` отвергается как
`[WAVE_CONTRACT] invalid type: sequence, expected a string`. Проверено прогоном 0.42.0.
**Зачем:** ADR-0235 §2.2 описывает попытку как `{ticket, outcome, cost?, evidence?, …}`
без уточнения типа — это ловушка для вызывающей стороны (мы зафиксировали её тестом
`асимметрия evidence` в `orchestrator/src/waves/mlog-wave.test.ts`).
**Просьба:** либо документировать тип строки, либо принимать оба варианта. Стапель
уже подстраховался: `AttemptEvent.evidence?: string`.

**Сверка 2026-12-14 (наряд W16-006):** №1107 (issue #2311, коммит `202e59f7ac71`)
смержен в main — выбран вариант **(а) docs-only**: ADR-0235 §2.2 уточняет строковый
тип evidence события попытки и намеренную асимметрию с накопительным списком билета,
`tests/naryad_1107_evidence_type.rs` пинит отказ `[WAVE_CONTRACT]` на обеих lane;
валидатор/грамматика/builtin'ы не менялись. В релизе ещё нет (`[Unreleased]`).
Наш `AttemptEvent.evidence?: string` уже соответствует; тест «асимметрия evidence»
в `orchestrator/src/waves/mlog-wave.test.ts` остаётся зелёным.

**Сверка 2026-12-17 (наряд W18-000):** №1107 остаётся в `[Unreleased]` (релиза нет,
main RED по doc-гейту — фикс PR #2367); поведение валидатора не менялось, наш
`evidence?: string` не требует правок. Обновление того же дня (W18-008): #2367
смержен (docs-only), main GREEN по blocking-гейтам; №1107 по-прежнему в
`[Unreleased]`, релиза нет — правок с нашей стороны не требуется. Сверка
2026-12-20 (W19-009): №1107 по-прежнему в `[Unreleased]` (релиза нет, rc поезда
21.12 не нарезан); main GREEN — правок с нашей стороны не требуется.
**Закрыто 2026-12-23:** №1107 вышел в релизе **v0.43.0** (compare `v0.42.0...v0.43.0`),
то есть docs-уточнение типа evidence теперь в пине intake, а не только в main.
Наш `AttemptEvent.evidence?: string` соответствует; тест «асимметрия evidence» в
`orchestrator/src/waves/mlog-wave.test.ts` зелёный на живом бинаре 0.43.0.

## Что осталось адаптерами (после W16)

- `orchestrator/src/memory/markdown.ts` — остаётся: у Стапеля память правится из L2 (TS),
  а не из `.mlog`-программы; нативные builtin'ы MX-001 подключаются на шаге агента
  (`orchestrator/src/mlog/agent.ts`), не вместо него.
- `orchestrator/src/router/*` — остаётся частично: выбор провайдера и бюджет живут в L2;
  события failover MX-002 читаются из кольца mlog (`llm_failover_events`), UI-фид не подключён.
- `orchestrator/src/waves/planner.ts` + `report.ts` — остаются фолбэком без `MLOG_BIN`;
  нативный путь — `orchestrator/src/waves/mlog-wave.ts` (проектор ticket-v1 → ADR-0235).
- `client/src/canvas/mlog-export.ts` — остаётся (и упирается в MX-007).
- `orchestrator/src/skills/registry.ts` — остаётся нашим индеком (`_index.json`), но
  формат фронтматтера теперь совместим с реестром mlog (W16-003).

---
Навигация: [Устав](PROJECT_CHARTER.md) · [Дизайн](DESIGN_SPECS.md) · [План](ROADMAP.md) ·
[Состояние](CONTEXT.md) · [Ограничения](limitations.md) · [Приёмка](ADDENDUM_01_INTAKE.md) ·
[ТЗ](../PROJECT_BRIEF.md)
