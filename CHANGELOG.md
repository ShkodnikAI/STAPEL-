# CHANGELOG

## Обновление сверки Metalogos 2026-12-17, день (W18-008 — #2367 смержен, main GREEN)

- Наряд №W18-008 (волна W18, P1, researcher): внутридневное обновление сверки W18-000 по команде владельца «Проверь Металогос, можно ли продолжать исполнять наряды». **PR #2367 смержен** (2026-12-17T10:51:15+03:00, HEAD `dd199e27`) — внеочередной P1 (В111 §2): строка CHANGELOG №1116 переформулирована вокруг словаря (ложное срабатывание цепи №643 `VM → label → leak`, прецедент №762.1); diff — 2 docs-файла (CHANGELOG.md +1/−1, docs/metrics.md +1/−1), `src/` не тронут — расширение MX-007 цело. **Main GREEN по всем blocking-гейтам**: 71 check-run на HEAD — 68 success / 2 skipped / 1 failure; `Honest boundary protocol (blocking … №604)` — success (07:51:29Z); RED с 16.12 устранён. Единственный отказ — `coverage (non-blocking)`: step «Coverage baseline summary», в lane 1013 pass / 1 fail — юнит-тест `builtins::md_memory::tests::n1061_unit_absence_reads_empty` (`src/builtins/md_memory.rs:389`); на предыдущем HEAD `fb03321` тот же lane — success, diff #2367 docs-only — flake неблокирующего lane, не регресс (наблюдение для очереди Metalogos; вердиктам/тегам не мешает).
- Очередь нарядов Metalogos подтверждена (GitHub API, 26 открытых issues, 0 открытых PR): RSI-1 — merged 1116/1117/1118/1122/1123, готовы к старту **1119 (#2330), 1120 (#2331), 1124 (#2336), 1125 (#2337)**; 1121 (#2332) ждёт 1119/1120; 1126–1129 (#2338–2341) за цепочкой; N-1 — открыты 1093 (#2282), 1096–1100 (#2285–2289), 1110 (#2314). **Вердикт: исполнять наряды можно** — и в Metalogos (main GREEN, очередь разблокирована), и в Стапеле (W18-001…W18-007 от релиза не зависят).
- Релизы/теги без изменений: последний — v0.42.0 (2026-12-11T16:32:24Z), версия Cargo.toml 0.42.1, draft-релизов нет. Поезд rc 19.12 → публикация 21.12 по расписанию (RED-риск «тег в RED-период не режется», В111 §2, снят). W16-005 остаётся NEEDS_INFO до релиза с MX-007; пин intake v0.42.0 не меняется, схема/граф/экспорт не меняются (ADR-0236 §3).
- Стапель проверен живьём в песочнице: npm ci всех 7 проектов (orchestrator/client/local-companion/4 воркера), tsc --noEmit чистый во всех 7 (TS 7.0.2 orchestrator/client, TS 5.9.3 local-companion/воркеры), orchestrator 247 тестов (229 pass / 18 skip без MLOG_BIN), client 39/39, autopsy 13/13, design 18/18, docs 8/8, gtm 19/19, companion 6/6. Обновлены: CONTEXT (секция обновления + «Следующий шаг»), ROADMAP (строка W18-008), METALOGOS_EXTENSIONS (апдейт в MX-007/MX-008), limitations #29а, README (статус-блок), CHANGELOG — проверено: W18-008 валиден по ticket-v1, runner 11 гейтов PASS.

## Сверка Metalogos 2026-12-17 (W18-000, вне очереди — проверка «можно ли продолжать исполнять наряды»)

- Наряд №W18-000 (волна W18, P1, researcher): fail-closed сверка по команде владельца «Проверь Металогос, можно ли продолжать исполнять наряды». **Вердикт: можно** — и в Metalogos, и в Стапеле. Metalogos: HEAD `fb03321` (2026-12-17T06:55:59Z, наряд №1118), 38 коммитов после v0.42.0, версия 0.42.1; последний релиз/тег — v0.42.0 (2026-12-11T16:32:24Z), новых нет. Main RED с 16.12 по единственному blocking-гейту `Honest boundary protocol (№604)` — детерминированное ложное срабатывание словаря в CHANGELOG-строке №1116 (цепь `VM → label → leak` в описании behavior-neutral изменения); остальные 62 проверки HEAD — success, `Build and Release` и `Edge profile` — success. Внеочередной P1 фикс **PR #2367** открыт: mergeable, changed_files 2 (+1/−1), на 10:30 MSK — 59 success / 0 fail / 3 pending (`test-integration` blocking in_progress).
- Очередь нарядов Metalogos разблокирована: RSI-1 — merged 1116 (PR #2362), 1117 (#2365), 1122 (#2363), 1123 (#2364); готовы к старту **1119 (#2330), 1120 (#2331), 1124 (#2336), 1125 (#2337)** (зависимости merged); 1121 (#2332) ждёт 1119/1120; 1126–1129 — за цепочкой (1126 ждёт 1125+1119+1120, 1128 — 1124–1127+1121). N-1: открыты 1096–1100 (conformance C9–C13) и 1110 (аудит плана). Аудит merge↔CI #2350: 13 merge без зелёных required checks — все класса `convention` (номер PR в squash-хвосте), ни одного `not-green`.
- Расширение MX-007 в main цело: `src/graph_compile.rs` после v0.42.0 менялся только коммитом №1106 (`c40a98d`, +1053/−2); `src/wave*.rs`/`src/skill*.rs` — 0 коммитов; `c40a98d` — предок HEAD; наш `docs/machine-graph.json` по-прежнему совпадает с константой теста `n1106_stapel_instance_exports_and_round_trips_without_canvas_changes` (различие — только завершающий перевод строки файла: 1959 vs 1958 байт).
- Риск поезда: пока main RED, релизный тег не режется (В111 §2, C3-a T3); rc 19.12 → публикация 21.12 требует мержа #2367 до среза. W16-005 остаётся NEEDS_INFO; пин intake v0.42.0, схема/граф/экспорт не меняются (ADR-0236 §3).
- Стапель: пин v0.42.0 проверен живьём — `scripts/fetch-mlog.sh` intake OK (SHA256 `9fba6295…`), `mlog --version` → 0.42.0 (weak GLIBC_2.39 warning на glibc 2.36, exit=0), orchestrator 247/247 с MLOG_BIN, client 39/39, runner 11 гейтов PASS. Очередь Стапеля: W18-001…W18-007 — issues #5–#11, локальных .tickets ещё нет; W18-001 (гейты 02/03/07) и W18-002 (приёмочный «идея → сайт») от релиза Metalogos не зависят.
- Обновлены: CONTEXT (секция сверки + «Следующий шаг»), ROADMAP (строка W18-000), METALOGOS_EXTENSIONS (сверка 17.12 в MX-007/MX-008), limitations #29а, README (статус-блок), CHANGELOG — проверено: W18-000 валиден по ticket-v1, runner 11 гейтов PASS, orchestrator 247/247, client 39/39.

## Сверка Metalogos 2026-12-14 (W16-006, вне очереди — решение владельца «ждать поезд»)

- Наряд №W16-006 (волна W16, P1): fail-closed сверка по команде владельца «переходи на новый релиз Metalogos» — расширение MX-007 смержено в main (№1106, issue #2310 закрыт 2026-12-14T08:54:20Z, коммит c40a98d4f0f6, ADR-0238 canvas-диалект `1.0.0`: девять ролей W02-001, kebab `node-*` id ↔ имена паттернов, ветвления flow-на-путь, типизированный input, полный стабильный round-trip; ядро ADR-0236 §2.2 байт-в-байт не тронуто, BREAKING: нет); MX-008 (№1107, 202e59f7ac71, вариант (а) docs-only — строковый тип evidence в ADR-0235 §2.2) и MX-009 (№1108, cron-guard, не наш) — в том же окне; наш docs/machine-graph.json — байт-в-байт intake-фикстура их теста n1106_stapel_instance_exports_and_round_trips_without_canvas_changes (blob sha 6110989f900b…), CI merge-коммита зелёный (63 check-runs, blocking success) — проверено: GitHub API (releases/latest, tags, compare v0.42.0...main, check-runs, issue #2310), байт-сравнение фикстуры с нашим графом.
- Релиза с расширением НЕТ: последний v0.42.0 (2026-12-11), draft нет, строки №1106–1108 в [Unreleased]; правило Metalogos «the machine never publishes» (ADR-0179/0189 §5) — публикация акт владельца; ближайший поезд: rc сб 19.12 → публикация пн 21.12, либо внеочередной cut (прецедент v0.42.0 11.12). Живой прогон расширения в песочнице невозможен до релизного бинаря: glibc 2.36 против CI-артефактов ubuntu-latest (hard 2.43); релизный ubuntu-24.04 (weak 2.39) запускается — проверено fetch v0.42.0 + smoke OK; dry-run release.yml — 403 (PAT без actions:write на Metalogos).
- Решение владельца 2026-12-14 (чат, опция wait_train): ждать поезд. W16-005 остаётся NEEDS_INFO (agent_report обновлён сверкой); пин intake v0.42.0, схема/граф-экземпляр/экспорт не меняются (ADR-0236 §3). Переход подготовлен: docs/research/mlog-release-intake-runbook.md (триггер, сверка релиза, TAG/SHA256-патч fetch-mlog.sh, round-trip нашего графа, полный suite, закрытие W16-005, docs, issue #2). METALOGOS_EXTENSIONS: MX-007 — сверка 14.12 (расширение в main, релиз ожидается), MX-008 — №1107 смержен (docs-only); limitations #29а приведён к факту; CONTEXT (секция сверки + «Следующий шаг»), ROADMAP (строка W16). Трекинг-issue #2 обновлён комментарием; наряд W16-006 заведён в issues (#17, DONE) — проверено: валидатор ticket-v1 63/63 VALID, runner 11 гейтов PASS, orchestrator 247/247 с MLOG_BIN 0.42.0, client 39/39.

## Волна W17 (2026-12-13, техдолг по решению владельца — волна вне очереди)

- Наряд №W17-001 (волна W17, P1): персистентность auth + HTTP-роуты (limitations #12) — jsonFileStore (атомарная запись tmp+fsync+rename), openPersistentUserStore/openPersistentSessionStore (fail-closed загрузка: повреждённый файл → PERSIST_LOAD_FAILED с путём, отсутствующий → пустое хранилище; просроченные сессии отбрасываются при открытии с перезаписью файла); UserStore/SessionStore расширены аддитивно (seed/onChange/records, in-memory дефолт сохранён); startAuthServer (node:http, без runtime-зависимостей): GET /health, POST /auth/register (201 + cookie HttpOnly SameSite=Lax Max-Age / 409 дубликат / 400 со списком полей), POST /auth/login (200/401), POST /auth/logout (идемпотентный, серверная инвалидация + клир cookie), GET /auth/me (200/401); 1 MiB → 413, невалидный JSON → 400, 404/405; main.ts (PORT 8783, STAPEL_AUTH_DIR → .data/auth, .data/ в .gitignore); amendment: скрипты package.json start:auth/start:sessions/test — проверено: persist.test 11/11, server.test 12/12, auth.test 8/8 без изменений, tsc чистый, интеграционный smoke по HTTP (register 201 → me 200 → logout → me 401; в users.json только scrypt-хеш, plaintext пароля отсутствует).
- Наряд №W17-002 (волна W17, P1): фид сессий оркестратора (limitations #16/#28, мост MX-002) — SessionFeed: состояния по контракту L1 attention.ts, детерминированный snapshot (по id), append-only журнал с монотонным seq (cap 1000, вытеснение старых без сброса seq), upsert fail-closed (FEED_INVALID_INPUT с причинами), transition в read только из unread (FEED_READ_NOT_UNREAD), неизвестная сессия → FEED_SESSION_NOT_FOUND; applyRouterEvent записывает все 5 типов RouterEvent (fallback_used/provider_unavailable/provider_recovered/attempt_skipped/quota_deferred) без изменения состояния; markFailed/markNeedsInput; routerFeedBridge (onEvent для opts.onEvent роутера, NOT_FOUND проглатывается — фид не роняет роутер; onExhausted → failed); startSessionServer (node:http): GET /health, GET /sessions {sessions,seq}, GET /events?since=N (невалидный → 400 INVALID_SINCE), POST /sessions, POST /sessions/transition (404/409), POST /sessions/router-event (400/404); main.ts (PORT 8784, фид in-memory — раскрыто в limitations) — проверено: feed.test 13/13, включая 2 интеграционных на реальном ModelRouter (fallback_used 429 виден в журнале, exhausted-цепочка → failed), server.test 11/11, tsc чистый.
- Наряд №W17-003 (волна W17, P1): живой фид в App (limitations #28) — client/src/components/feed.ts (чистая логика, транспорт инъектируется): pollFeed (сеть/не-200 → 'unreachable', не-JSON/мусор → 'invalid', App не падает), parseFeedSnapshot (fail-closed, переиспользует parseSessions — частичного импорта нет), mergeFeedSessions (фид авторитетен для state; локальный 'read' не перезаписывается фидовым 'unread' — overlay прочтения; локальные-only сохраняются; вход не мутируется); app.tsx: опрос VITE_FEED_URL (дефолт относительный /api/sessions) каждые 5 секунд только в браузере, индикатор «фид: live/off» в палитре DESIGN_SPECS, AttentionQueue на слитом списке, открытие фидовой сессии создаёт локальный read-overlay, localStorage сохраняет только локальное состояние; vite dev-proxy /api → ORCH_SESSIONS_URL (дефолт http://127.0.0.1:8784) с rewrite — браузер ходит только относительными URL (preview-среда); attention.ts/session-store.ts не тронуты — проверено: feed.test 8/8, client 39/39, tsc чистый, vite build зелёный.
- Наряд №W17-004 (волна W17, P1): фиксация решения владельца по W16-005 — вариант B («Металогос расширен», чат 2026-12-13); fail-closed сверка с публичным репозиторием ShkodnikAI/Metalogos-: последний релиз v0.42.0 (2026-12-11), поиск issues «MX-007» — 0 совпадений, «graph»/«canvas»/«ADR-0236» — только закрытые №1065/№2215 (MX-005 по схеме ADR-0236 §2.2), коммиты main после тега — N1 niche specs C1–C9 (docs) и version bump 0.42.1 без релиза → расширения нет; W16-005 остаётся NEEDS_INFO до релиза, схема/граф-экземпляр/экспорт не изменены (ADR-0236 §3) — проверено: запросы GitHub API зафиксированы в commands_run наряда, наряд остаётся валидным по ticket-v1.
- Наряд №W17-005 (волна W17, P1): docs волны — API.md (+36 export: auth persist/server, sessions feed/server, client feed), claims.json 35 утверждений (+8), limitations #1/#12/#13/#16/#28/#29 приведены к факту, ROADMAP (строка W17 DONE), CONTEXT (секция W17, новые «Чего нет» и «Следующий шаг»), METALOGOS_EXTENSIONS MX-007 (решение владельца B + сверка), CHANGELOG, README статус-блок — проверено: гейты 05/06/08/09/10/11, runner 11 гейтов PASS, валидатор ticket-v1: наряды W17 VALID.
- Параллельность волны доказана dry-run planWave + LockMatrix: батчи [W17-001 ∥ W17-002 ∥ W17-004] → [W17-003] → [W17-005] (непересекающиеся targets; общие docs вынесены в W17-005). Реализация в основном дереве: worktree без node_modules не позволяет гонять тесты (то же решение, что в W13–W15).
- Проверено волной: orchestrator 247/247 с MLOG_BIN 0.42.0 (229 pass / 18 skip без бинаря), client 39/39, design 18, gtm 19, autopsy 13, docs 8, companion 6; tsc оркестратора и клиента чистый; vite build зелёный.

## Волна W16 (2026-12-13, сверка Metalogos 0.42.0 — волна вне очереди)

- Наряд №W16-004 (волна W16, P1): docs волны — METALOGOS_EXTENSIONS: таблица evidence по MX-001…006 (проверено живыми прогонами бинаря 0.42.0: md-память, wave plan/report, skill add/approve + approved-only гейт, graph round-trip), заведены MX-007 (схема холста ↔ ADR-0236) и MX-008 (тип evidence в событии попытки); limitations #1/#2/#7/#16 приведены к факту + #29; claims.json 27 (+5); API.md +14 export; CONTEXT.md — секция W16, новый «Следующий шаг», удалён повреждённый дублированный хвост после навигационного футера; ROADMAP строка W16; README статус-блок — проверено: гейты 05 (links 151/broken 0), 06 (claims 27/missing 0), 08, 09, 10 (checked 281/missing 0), 11; валидатор ticket-v1: 5 нарядов VALID.
- Наряд №W16-003 (волна W16, P1): интероп скиллов с реестром Metalogos (MX-006) — renderSkillMd пишет YAML-фронтматтер (name/description первыми строками, description одной строкой: свёрнутый блок mlog читает как «>-»), parseSkillMd читает YAML и исторический JSON без новых зависимостей; skills/find-skills/SKILL.md сконвертирован с сохранением тела байт-в-байт и sha256 из _index.json — проверено: skills.test 10/10, живой прогон `mlog skill add` даёт name=find-skills с описанием 182 символов и status=pending (до правки — «SKILL» с пустым описанием), `skill_read` до аппрува → [SKILL_NOT_APPROVED].
- Наряд №W16-002 (волна W16, P1): мост к нативному wave-runtime Metalogos (MX-003, ADR-0235) — projectWaveTickets (ticket-v1 → ровно 11 полей закрытой схемы, unknown status/missing id → loud WAVE_PROJECT), unprojectStatus, parseWaveError, MlogWaveRuntime (carrier во временном каталоге: plan/planDocument/report); MlogClient + CLI-поверхности 0.42.0 (wavePlan/waveReport, skillAdd/skillFind/skillApprove/skillList, graphCompile/graphParse); planner.ts не тронут и остаётся фолбэком без MLOG_BIN — проверено: mlog-wave.test 15/15 (6 на реальном бинаре: carrier, [WAVE_CYCLE], анти-героизм 3 fail → paused + эскалация rc=3, [WAVE_ATTEMPT] по paused, resume, асимметрия evidence), tsc чисто, полный suite 200/200 с MLOG_BIN.
- Наряд №W16-005 (волна W16, P1): NEEDS_INFO [ЧЕЛОВЕК] — `mlog graph compile` отвергает наш docs/machine-graph.json ([GRAPH_VERSION]: «1.0.0» против «machine-graph-v1»; у узлов нет kind/body; рёбра id/source/target против from/to; id «node-initializer» не идентификатор .mlog). ADR-0236 §3 требует сведения расхождений на приёмке у владельца, молчаливое расширение схемы запрещено → код не пишется. Варианты A/B/C зафиксированы в наряде.
- Наряд №W16-001 (волна W16, P0): intake Metalogos поднят v0.40.2 → v0.42.0 (source commit 4b1eadbde89b), пин SHA256 9fba6295e7c1… сверен с SHA256SUMS релиза и хешем скачанного файла; в комментарии скрипта отмечено, что №1061/№1065 вышли в 0.41.0, а №1062/№1063/№1064/№1067 — только в 0.42.0, то есть прежний пин не содержал ни одной строки MX — проверено: fetch на чистом каталоге rc=0, `mlog --version` → 0.42.0, CLI `wave|graph|skill` присутствуют.

## Волна W15 (2026-12-08, техдолг M10 по решению владельца)

- Наряд №W15-005 (волна W15, P1): docs волны — API.md (+17 export: session-store/design-server/gtm-server/journal), claims.json 22 утверждения (+4), limitations #25–#28 обновлены по факту, ROADMAP (W15 DONE), CONTEXT, README (статус-блок приведён к факту) — проверено: гейты 05/06/08/09/10/11, runner 11 гейтов PASS.
- Наряд №W15-004 (волна W15, P1): реальные записи бюджета — UsageJournal (append-only JSONL, appendFileSync+fsync, load fail-closed с номером строки), validateUsageRecord, replayLedger (исходные costUsd/at сохраняются); BudgetLedger.record принимает опциональный at (amendment раскрыт в наряде); WaveRunner персистит usage (опция journal); report-cli строит docs/budget-report.md из журнала docs/budget-usage.jsonl с бюджетами из frontmatter нарядов; синтетическое демо удалено, журнал пуст до первого измеренного прогона — проверено: journal.test 10/10, budget.test 6/6, report.test 6/6, runner.test 6/6, полный suite 182 (171 pass + 11 skip), tsc OK.
- Наряд №W15-003 (волна W15, P1): HTTP-сервис gtm-worker — startGtmServer (node:http, без runtime-зависимостей): GET /health, POST /build (OK 200 / REJECTED 422 / NEEDS_INFO 400), POST /check (200 { violations }); exists инъектируется, main.ts — ФС с guard корня; null-элемент claims → fail-closed NEEDS_INFO вместо 500; лимит тела 1 MiB, 400/404/405/413 — проверено: server.test 11/11, gtm.test 8/8 без изменений, tsc воркера чистый.
- Наряд №W15-002 (волна W15, P1): HTTP-сервис design-worker — startDesignServer (node:http, без runtime-зависимостей): GET /health, POST /normalize (OK 200 / REJECTED 422 / NEEDS_INFO 400, brand guard сохранён); лимит тела 1 MiB → 413, невалидный JSON → 400, 404/405; main.ts (npm start, PORT/HOST) — проверено: server.test 8/8, design.test 10/10 без изменений, tsc воркера чистый.
- Наряд №W15-001 (волна W15, P1): интеграция AttentionQueue в app.tsx — очередь внимания в сайдбаре, onOpen/onNext применяют markRead (снимает только unread); session-store.ts (parseSessions fail-closed, serializeSessions детерминированный, openSession, load/save через инъектируемое хранилище); сессии персистентны (localStorage) + импорт/экспорт JSON; живой фид оркестратора не подключён (limitations #28); attention.ts/AttentionQueue.tsx не тронуты — проверено: session-store.test 10/10, client 31/31, tsc клиента чистый.
- Параллельность волны доказана dry-run planWave + LockMatrix: батчи [W15-001 ∥ W15-002 ∥ W15-003 ∥ W15-004] → [W15-005] (непересекающиеся targets; общие docs вынесены в W15-005). Реализация в основном дереве: worktree без node_modules не позволяет гонять тесты.

## Волна M10 (2026-12-07, Дизайн-Оркестратор / GTM / аналитика-бюджет / карточка №4)

- Наряд №M10-006 (волна M10, P1): docs волны — API.md (+31 export: design/gtm/report/attention), claims.json 18 утверждений (+5), limitations #20 обновлён + #25–#28 (границы design/gtm/budget/attention), MONETIZATION §3 матрица → [ЧЕЛОВЕК] (аппрув владельца), ROADMAP M10 DONE (billing NEEDS_INFO), CONTEXT, docs/budget-report.md (синтетический демо-прогон, помечен) — проверено: гейты 05/06/08/10/11, runner 11 гейтов PASS.
- Наряд №M10-005 (волна M10, P1): billing-worker (PaywallGate) — NEEDS_INFO. Матрица и границы Free аппрувлены владельцем (matrix_free=approve); цены/провайдер/триал отложены (billing_values=defer_prices) → billing-код не пишется, цифры не выдумываются (§14).
- Наряд №M10-004 (волна M10, P1): карточка №4 needs-attention-queue (clean-room, approved-by-human) — приоритет failed > unreachable > needs-input > unread, работающая сессия внимания не требует, nextAttention одной командой, markRead снимает только unread (не ошибки/вопросы); attention.ts (чистая логика) + AttentionQueue.tsx (палитра DESIGN_SPECS) — проверено: attention.test 7/7, client 21/21, tsc клиента чистый. Интеграция в app.tsx — отдельный наряд.
- Наряд №M10-003 (волна M10, P1): аналитика/бюджет — buildBudgetReport поверх BudgetLedger (группировки по волнам/тикетам/моделям, доли стоимости, флаги превышений с семантикой BudgetGuard), renderBudgetMarkdown (детерминированный) — проверено: report.test 6/6, полный suite 172/172, tsc OK. ledger.ts read-only.
- Наряд №M10-002 (волна M10, P1): GTM-воркер + гейт 11_gtm_honesty — копирайтинг только из verified claims с evidence (buildGtm/checkHonesty), marketing не обгоняет инженерию; landing.md + seo.json сгенерированы из claims.json; гейт 11 (BLOCKING) добавлен в манифест, счётчик гейтов в runner.test обновлён 10→11 — проверено: gtm.test 8/8, гейт 11 checked=22 violations=0, tsc воркера чистый.
- Наряд №M10-001 (волна M10, P1): Дизайн-Оркестратор (design-worker) — нормализация вывода движков в токены DESIGN_SPECS §1 и карту компонентов (normalizeDesign/canonicalHex), brand guard (off-palette → REJECTED), NEEDS_INFO для неизвестных форматов, детерминированный выход — проверено: design.test 10/10, tsc воркера чистый.
- Параллельность волны доказана dry-run planWave + LockMatrix: батчи [M10-001 ∥ M10-002 ∥ M10-003 ∥ M10-004] → [M10-006] (непересекающиеся targets; общие docs вынесены в M10-006). Реализация в основном дереве: worktree без node_modules не позволяет гонять тесты. Из аппрува all5_w13 реализованы все 5 карточек (№4 — здесь).

## Волна W14_PATTERNS (2026-12-07, очередь владельца all5_w13)

- Наряд №W14-003 (волна W14_PATTERNS, P1): docs волны — API.md (секции checkpoint и hygiene, 19 export), limitations #19 обновлён + #23/#24 (границы checkpoint и гигиены), ROADMAP (W14 DONE), claims.json 13 утверждений, CONTEXT — проверено: гейты 05/06/08/09/10, runner 10 гейтов PASS.
- Наряд №W14-002 (волна W14_PATTERNS, P1): гигиена памяти агента (паттерн №5, clean-room) — admission rule (в память только меняющее поведение: предпочтения/факты/ограничения; work-log без руководства отклоняется), delete-on-completion (pruneCompleted; операционные события step N: frontier-protected), MemoryHygiene.remember/prune + MarkdownMemory.rewriteJournal (атомарно tmp+fsync+rename) — проверено: hygiene.test 7/7, markdown.test 5/5, полный suite 166/166, tsc OK.
- Наряд №W14-001 (волна W14_PATTERNS, P1): verified-checkpoint-move (паттерн №3, clean-room) — манифест checkpoint.json с SHA-256 потоково (чанки 64 KiB, без материализации), allowlist нагрузок (секреты/.env в архив не попадают), frontier журнала (append допустим, подмена принятого префикса → fail), copyCheckpoint с verify после передачи, FactorySession.verifiedSwap (teardown только после ok; провал → CHECKPOINT_VERIFY_FAILED, старый роутер нетронут) — проверено: checkpoint.test 7/7, hot-swap.test 6/6, полный suite 166/166, tsc OK.
- Параллельность волны доказана dry-run planWave + LockMatrix: батчи [W14-001 ∥ W14-002] → [W14-003]. Из аппрува all5_w13 реализованы №1/№2/№3/№5; №4 needs-attention-queue — с M10 (UI).

## Волна W13_PATTERNS (2026-12-07, вне очереди по решению владельца all5_w13)

- Аппрув владельца: все 5 clean-room карточек mjolnir → approved-by-human (approvePattern ×5, patterns/_index.json + 5 yaml). Очереди: W13 = №1+№2, W14 = №3+№5, №4 — с M10.
- Наряд №W13-003 (волна W13_PATTERNS, P1): docs волны — API.md (секции review-verdict и quota, 23 export), limitations #2/#19 обновлены + #21/#22 (SKIP гейта 04 без ревьювера; caller-supplied квоты, планировщик resume не реализован), ROADMAP (W13 DONE, W14 PENDING), claims.json 11 утверждений, CONTEXT — проверено: гейты 05/06/08/09/10, runner 10 гейтов PASS.
- Наряд №W13-002 (волна W13_PATTERNS, P0): quota-runway роутинг (паттерн №2, clean-room) — окна квот, sustainable pace, runway с резервным полом 1%, тиры подписка→unknown→usage→без-runway, автопродолжение ≤16 часов, quota-advisor в ModelRouter (только priority; manual не затронут); ошибка провайдера квоту не меняет — проверено: quota.test 14/14, router.test 7/7, полный suite 149/149, tsc OK.
- Наряд №W13-001 (волна W13_PATTERNS, P0): fail-closed вердикт ревью (паттерн №1, clean-room) — classifyReviewOutput (CLEAN только сентинел «No findings.», пустой ответ → FAILED, хвост ≤64 KiB) + ReviewBase (advance только на CLEAN, override с причинами базу не двигает) + гейт 04_ai_review реализован (без ревьювера — явный SKIP) — проверено: review-verdict.test 10/10 включая subprocess-прогон гейта, полный suite 149/149, tsc OK.
- Параллельность волны доказана dry-run planWave + LockMatrix: батчи [W13-001 ∥ W13-002] → [W13-003] (непересекающиеся targets; общие docs вынесены в W13-003). Реализация в основном дереве: worktree без node_modules не позволяет гонять тесты.

## Волна W12_RECON (2026-12-07, вне очереди по запросу владельца)

- Наряд №W12-002 (волна W12_RECON, P0): аппрув владельца модели монетизации зафиксирован — Устав §5 [ГИПОТЕЗА] → [ЧЕЛОВЕК]; создан docs/MONETIZATION.md (тарифы/матрица — черновик [ГИПОТЕЗА], цены/провайдер NEEDS_INFO); billing-код не тронут — проверено: гейты 05/06/08, runner 10 гейтов PASS.
- Наряд №W12-001 (волна W12_RECON, P1): конкурентная разведка BrokkAi/mjolnir (S2) — карантинный clone @41e4a970, вердикт Патологоанатома ЧАСТИЧНО 2.80/5 [ЭВРИСТИКА] с раскрытыми ограничениями npm-only runner; docs/COMPETITIVE_ANALYSIS.md + evidence-отчёт; 5 clean-room карточек pending-human-approval (fail-closed-review-verdict, quota-runway-routing, verified-checkpoint-move, needs-attention-queue, agent-memory-hygiene), cleanRoomCheck пройден, код не копировался (GPL-3.0-only) — проверено: autopsy-прогон, proposePattern ×5, гейты 01/05/06/08/09/10, orchestrator 125/125.

## Волна W11_M9 (2026-12-06)

- Наряд №W11-003 (волна W11_M9, P1): планировщик параллельной волны (DAG + Intersection Check + worktree + атомарный мерж, эскалации) — проверено: parallel.test 6/6, полный suite 116/116; волна M9 закрыта (3/3).
- Наряд №W11-002 (волна W11_M9, P0): изолированные worktree (--detach) + атомарный мерж волны, конфликт → FAILED с чистым деревом — проверено: worktree.test 6/6 на fixture-репозиториях.
- Наряд №W11-001 (волна W11_M9, P0): матрица блокировок файлов (B9) — проверено: locks.test 8/8.

## Волна W10_SKILLS (2026-12-06, вне очереди по запросу владельца)

- Наряд №W10-002 (волна W10_SKILLS, P1): use-мост скиллов в contextMarkdown mlog + docs/SKILLS.md — проверено: use.test 5/5 (вкл. интеграцию buildPrepareSource), skills 7/7, tsc OK; волна W10_SKILLS закрыта (2/2).
- Наряд №W10-001 (волна W10_SKILLS, P0): реестр скиллов + find/install/update/approve с provenance и human approval; первый скилл find-skills (vercel-labs/skills@773fb2c) установлен, pending-human-approval — проверено: skills.test 7/7, реальный fetch.

## Волна W09_M8 (2026-12-06)

- Наряд №W09-003 (волна W09_M8, P1): гейты docs_examples + docs_freshness, docs/API.md по коду — проверено: fails=0/missing=0, runner 10 гейтов PASS; волна M8 закрыта (3/3).

- Наряд №W09-002 (волна W09_M8, P0): гейты честности docs_claims (реализован) + docs_no_hype (новый BLOCKING) — проверено: 06 checked=6/0, 08 OK, runner 8 гейтов PASS; инцидент преждевременного сообщения DONE раскрыт и исправлен follow-up.

- Наряд №W09-001 (волна W09_M8, P0): Tech Writer пост-процессор (OUTPUT_SCHEMA, права docs-only, claims evidence, hype loud) — проверено: 8/8 тестов, tsc.

## Волна W08_M7 (2026-12-06)

- Наряд №W08-002 (волна W08_M7, P0): Техничка — clean-room карточки паттернов с provenance, регистрация только после human approval, антипаттерны для МУСОР — проверено: 6/6 тестов, воркер 13/13, tsc; волна M7 закрыта (2/2).

- Наряд №W08-001 (волна W08_M7, P0): Патологоанатом (карантинный clone, as-is, 5 критериев, вердикт по коду B5) — проверено: 7/7 тестов, tsc.

## Волна W07_M6 (2026-12-06)

- Наряд №W07-003 (волна W07_M6, P1): local-companion (allowlist путей, подтверждение критичных, журнал, Ollama) — проверено: 6/6 тестов, tsc; волна M6 закрыта (3/3).

- Наряд №W07-002 (волна W07_M6, P0): превью проектов (статический сервер, guard путей на сыром пути, 403/404) — проверено: 4/4 тестов, tsc; фикс URL-нормализации раскрыт.

- Наряд №W07-001 (волна W07_M6, P0): песочница на нативных гейтах mlog (check до run, capability-профиль, cwd проекта) — проверено: 5/5 тестов реальным бинарем, tsc.

## Волна W06_M5 (2026-12-06)

- Follow-up W06-003: перепрогон с MLOG_BIN — 84/84, 0 skipped; отчёт наряда поправлен (первая формулировка заявила прогон с бинарем, которого не было).

- Наряд №W06-003 (волна W06_M5, P1): отчёт волны Markdown + секция «Честность» — проверено: 4/4 тестов, orchestrator 75/75; волна M5 закрыта (3/3), без зависимости от MX-доработок.

- Наряд №W06-002 (волна W06_M5, P0): runner волн (потолок попыток, per-ticket precheck + post-step budget check, пауза+эскалация, CONTEXT после шага, ledger totals) — проверено: 6/6 тестов, tsc.

- Наряд №W06-001 (волна W06_M5, P0): планировщик волн (DAG, WAVE_CYCLE, blocked-причины, budget precheck) — проверено: 8/8 тестов, tsc; не зависит от MX-доработок.

## Волна W05_REBASE (2026-12-06)

- Follow-up W05-003: фикс escape-теста (санитизированный id в поиске entity-строки); инцидент преждевременного DONE при 13/14 раскрыт в наряде; финально 14/14, pipefail в проверочных цепочках.

- Наряд №W05-003 (волна W05_REBASE, P0): граф машины → .mlog flows + кнопка экспорта в превью — проверено: 14/14 клиентских тестов, tsc/build, mlog check+run сгенерированного кода; волна W05_REBASE закрыта (3/3).

- Наряд №W05-002 (волна W05_REBASE, P0): агентный шаг на mlog (нативные llm-блок/failover/breaker/compress) — проверено: 5/5 тестов, tsc; аудит исправлен (breaker ЕСТЬ), MX-002 сужен.

- Наряд №W05-001 (волна W05_REBASE, P0): intake runtime Metalogos v0.40.2 (SHA256 pin) + MlogClient + аудит + задания MX-001…005 владельцу — проверено: 4/4 тестов против реального бинаря, tsc. Пересборка на Metalogos по команде владельца.

## Волна W04_M4 (2026-12-06)

- Наряд №W04-003 (волна W04_M4, P0): hot-swap провайдера (pause/swap/resume, снимок state.json, сквозной ledger) — проверено: 4/4 тестов, orchestrator 57/57; волна M4 закрыта (3/3).

- Наряд №W04-002 (волна W04_M4, P0): сжатие контекста (flush до сжатия, хвост N токенов нетронут, pinned целы, summarizer-хук, защита от «сжатия без выигрыша») — проверено: 5/5 тестов.

- Наряд №W04-001 (волна W04_M4, P0): память Markdown (CONTEXT.md/MEMORY.md, атомарность, flush) + docs/METALOGOS_EXTENSIONS.md (аудит NEEDS_INFO, план MX-нарядов) — проверено: 4/4 тестов, tsc.

## Волна W03_M3 (2026-12-06)

- Наряд №W03-003 (волна W03_M3, P0): HTTP-провайдер OpenAI-совместимого API (env-секреты, timeout, классификация отказов, usage) — проверено: 5/5 тестов против локального stub-сервера; волна M3 закрыта (3/3).

- Наряд №W03-002 (волна W03_M3, P0): ledger токенов/стоимости + Budget Guard (max_tokens/max_cost/max_attempts) — проверено: 6/6 тестов; prices.json — заглушка на подтверждение владельцем.

- Наряд №W03-001 (волна W03_M3, P0): Model Router manual+priority, circuit breaker, события для UI — проверено: 7/7 тестов.

## Волна W02_M2 (2026-12-06)

- Наряд №W02-002 (волна W02_M2, P1): живое превью холста (vite, точка входа, App с экспортом графа) — проверено: build, server-render smoke, HTTP 200 включая preview-host; браузерный рендер — у владельца (limitations #15).

- Наряд №W02-001 (волна W02_M2, P0): холст графа машины (React Flow) + инспектор блоков с валидацией config до сохранения — проверено: 10/10 тестов, tsc --noEmit, lock без ML; amendment зависимостей раскрыт.

## Волна W01_M1 (2026-12-06)

- Аппрув владельца W01-002 (чат, 2026-12-06): REVIEW → DONE; волна W01_M1 закрыта полностью (6/6 нарядов DONE).

- Наряд №W01-003 (волна W01_M1, P0): хранилище артефактов (scaffold docs-worker + ArtifactStore с коммитом в репозиторий проекта, защита path escape) — проверено: 4/4 тестов, гейт 05 на сгенерированном дереве, коммит b45fd20e.

- Наряд №W01-002 (волна W01_M1, P0): скелет аутентификации (scrypt, сессии HttpOnly+SameSite, серверный logout) — проверено: 8/8 тестов + 6 проверок AuthGate; статус REVIEW, ждёт ручного аппрува владельца (human_approval: true).

- Наряд №W01-005 (волна W01_M1, P0): gate-runner (манифест, exit codes, stderr, таймауты, контракт попыток) + гейт 01 с аргументами target_files — проверено: tsx --test 7/7, CLI verdict PASS; amendment раскрыт в теле наряда.

- Наряд №W01-004 (волна W01_M1, P0): валидатор JSON-схем orchestrator/src/schemas/validator.ts + 7 тестов — проверено: tsx --test 7/7, lock без ML; amendment target_files раскрыт в теле наряда.

- Наряд №W01-006 (волна W01_M1, P2): логотип в шапке README — проверено: наличие файла, гейт 05; основание — распоряжение владельца.
- Наряд №W01-001 (волна W01_M1, P0): переведён в DONE по распоряжению владельца; runtime healthcheck не проверен — limitations.md #11.

- Наряд №W01-001 (волна W01_M1, P0): инфраструктура compose и quickstart, npm-скрипты check/compose:* — проверено: гейты 01/05, статическая проверка compose, пустые lock-файлы на чистом клоне, скан секретов; runtime healthcheck НЕ проверен (нет Docker) — NEEDS_INFO, статус REVIEW.

## Волна W00 — скелет (2026-12-06)

- Структура репозитория по Разделу 5 ТЗ (4 уровня, 7 воркеров, компаньон) — проверено: дерево файлов, гейт 01.
- PROJECT_BRIEF.md, Устав, ROADMAP, CONTEXT, limitations, DESIGN_SPECS, ADDENDUM_01_INTAKE — проверено: гейт 05 (ссылки).
- Контракты: схемы machine-graph-v1/ticket-v1 + экземпляр docs/machine-graph.json — проверено: локальный валидатор схем.
- Бренд-активы в marketing/brand/ (5 SVG, size-test.png, ref-cell2.png) — проверено: тест компактности 16/32/64/128 px.
- .gates/manifest.yaml профиля «Продакшн»; 01 и 05 реализованы, остальные заглушки SKIP — проверено: запуск 01 и 05.

## Наряды созданы (PENDING, волна W01_M1)

- Наряд №W01-001 (волна W01_M1, P0): создан наряд инициализации репозитория — проверено валидатором схемы ticket-v1.
- Наряд №W01-002 (волна W01_M1, P0): создан наряд скелета аутентификации — проверено валидатором схемы ticket-v1.
- Наряд №W01-003 (волна W01_M1, P0): создан наряд хранилища артефактов — проверено валидатором схемы ticket-v1.
- Наряд №W01-004 (волна W01_M1, P0): создан наряд валидатора JSON-схем — проверено валидатором схемы ticket-v1.
- Наряд №W01-005 (волна W01_M1, P0): создан наряд первого CI-гейта — проверено валидатором схемы ticket-v1.
