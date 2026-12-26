# limitations — честный реестр ограничений

> Обновляется каждой волной. Формулировка: «Реализовано X. НЕ реализовано Y. Проверено Z».

1. Реализованы L1–L3 и компаньон (волны W01–W17). НЕ реализовано: адаптеры
   дизайн-движков, billing-код (NEEDS_INFO), end-to-end приёмочный прогон «идея → сайт».
   Проверено: полный suite 2026-12-13 (W17) — orchestrator 247 (229 pass / 18 skip без
   MLOG_BIN, 247/247 с бинарём), client 39, design 18, gtm 19, autopsy 13, docs 8,
   companion 6.
2. Гейты 02_lint, 03_unit_tests, 07_formatting — по-прежнему заглушки SKIP (exit 0
   с пометкой) и НЕ являются проверками. 04_ai_review реализован (W13-001, fail-closed),
   06_docs_claims реализован (M8). Проверено: прогон 01–11 (rc=0), тексты .gates/.
3. Название НЕ проверено по товарным знакам и доменам. Реализовано: поиск явных
   коллизий (stapel-tools / stapel.io — смежная ниша). Проверено: web-поиск 2026-12-06.
   Решение владельца 2026-12-26 (issue #3): проверку ЗАКАЗАТЬ — МКТУ 9/42,
   ФИПС/EUIPO, патентный поверенный (чек-лист в Уставе §7 п.4); исполнение вне
   агентской песочницы (платные базы). До заключения поверенного пункт остаётся
   открытым честно.
4. Wordmark нарисован вручную (геометрические капитали), НЕ лицензионный шрифт;
   градиент референса уплощён в плоский токен. Проверено: DESIGN_SPECS §1–2.
5. Контраст пар brass-ink/paper и steel/paper НЕ измерен инструментально.
   Проверено: только визуальный контроль рендера.
6. Тест компактности знака выполнен собственным растеризатором (SSAA ×4),
   НЕ в браузерных движках. Реализовано: marketing/brand/size-test.png.
7. Аудит Metalogos проведён (docs/METALOGOS_AUDIT.md, W05-001), сверен с 0.42.0
   (W16-004) и поднят до пина 0.43.0 (W16-005, 2026-12-23): MX-001/002/003/005/006
   подтверждены живыми прогонами, MX-004 — живым HTTP-прогоном дважды (W18-006 на
   0.42.0; 2026-12-26 на 0.43.0, матрица 16/16). Metalogos-first остаётся
   стратегическим риском B7: вторая половина критерия (приёмочный прогон W18-002)
   не выполнена; решение владельца 2026-12-26 (issue #3) — подтверждение B7
   ОТЛОЖЕНО до зелёного W18-002.
8. docs/MONETIZATION.md создан (W12-002, модель [ЧЕЛОВЕК], тарифы [ГИПОТЕЗА]);
   docs/COMPETITIVE_ANALYSIS.md создан (W12-001, разведка mjolnir).
   TECH_STACK_DECISION.md НЕ создан — создаётся стадией S4. Проверено: дерево docs/.
9. Границы V1 (M1–M6) и ADDENDUM §12 УТВЕРЖДЕНЫ владельцем 2026-12-26 (issue #3);
   волна M11 (intake brownfield) в план НЕ взята — возврат после приёмки MVP.
10. CI в GitHub Actions настроен (W19-001): .github/workflows/ci.yml — гейты 01–11
    + suite на push/PR (Node 20, npm ci по lock-файлам, permissions contents:read),
    compose healthcheck и mlog-бинарь — отдельные job (см. ниже #11). Ранее:
    гейты запускались только локально оркестратором (M5).
11. Runtime healthcheck PostgreSQL НЕ проверен живьём: в песочнице агента нет Docker.
    Владелец распорядился продолжать (2026-12-06), принят статический критерий.
    W19-001 дал площадку: job compose-healthcheck в CI (docker compose up -d --wait),
    но до настройки владельцем секрета CI_POSTGRES_PASSWORD job даёт явный SKIP —
    живого подтверждения по-прежнему нет (первый зелёный healthcheck закроет пункт).
    Проверено: yaml-парс конфига + 8 утверждений. Повторить при первом реальном прогоне compose.

---
Навигация: [Устав](PROJECT_CHARTER.md) · [Дизайн](DESIGN_SPECS.md) · [План](ROADMAP.md) ·
[Состояние](CONTEXT.md) · [Ограничения](limitations.md) · [Приёмка](ADDENDUM_01_INTAKE.md) ·
[ТЗ](../PROJECT_BRIEF.md)
12. Персистентность auth и HTTP-роуты реализованы (W17-001): JSON-файлы
    users/sessions (атомарная запись tmp+fsync+rename), fail-closed загрузка
    (PERSIST_LOAD_FAILED с путём), просроченные сессии отбрасываются при открытии;
    startAuthServer (node:http, без runtime-зависимостей): POST
    /auth/register|login|logout, GET /auth/me, cookie HttpOnly+SameSite=Lax,
    серверная инвалидация. НЕ реализовано: продакшн-закалка (TLS-терминация,
    rate-limit, подтверждение email, сброс пароля), клиентская форма AuthGate к
    роутам не подключена (#13), фид сессий не разделён по пользователям (#28).
    Проверено: persist.test 11/11, server.test 12/12, auth.test 8/8 без изменений,
    интеграционный smoke по HTTP (register→me→logout→401; на диске только
    scrypt-хеш, plaintext отсутствует).
13. AuthGate.tsx — контракты и логика без JSX-рендера; серверные роуты auth есть
    (W17-001, #12), клиентская форма не подключена. Проверено: 6 проверок логики
    через tsx.
14. Дубль валидатора УСТРАНЁН (W19-003): единая реализация packages/validator/src/
    validator.ts (без зависимостей и сборки), client и orchestrator — тонкие обёртки
    с прежним API; уровни L1/L2 не смешиваются. Проверено: orchestrator validator.test
    7/7 без изменений, client validator.test 4/4, tsc/vite чистые.
15. Браузерный рендер холста агентом НЕ проверяется (нет браузера в песочнице).
    Реализовано: vite build, server-render smoke, HTTP-проверки dev-сервера (200,
    включая preview-host). Проверено: отчёт наряда W02-002. Визуальный контроль —
    у владельца в живом превью.
16. Metalogos подключён глубже, но не полностью: пин intake поднят на v0.42.0 с
    SHA256-сверкой (W16-001), wave-runtime вызывается нативно через проектор
    ticket-v1 → ADR-0235 (W16-002), формат скиллов совместим с реестром mlog
    (W16-003). Временные адаптеры остаются: память (`orchestrator/src/memory/markdown.ts`
    правится из L2, builtin'ы MX-001 подключаются только на шаге агента), роутер
    (события failover нашего ModelRouter мостятся в фид сессий — W17-002/W17-003;
    нативное кольцо llm_failover_events mlog по-прежнему не читается), планировщик волн (фолбэк без
    MLOG_BIN), экспорт графа. Полное поведение SmartRouter и memory-фаз 4–6
    по-прежнему не проверялось прогонами.
17. Windows-инсталлятор компаньона не собирается и не проверяется в песочнице
    (нет Windows-окружения/подписи). Реализовано: кроссплатформенный node-скелет
    local-companion с allowlist/confirm/журналом (6 тестов). Проверено: отчёт
    W07-003. Сборка/подпись инсталлятора — отдельное решение владельца.
18. As-is runner Патологоанатома исполняет только npm-скрипты: для Rust/Go-репо
    (mjolnir, W12-001) build/test дали exit 254/127 — артефакт runner, не
    измерение качества; cargo-прогон НЕ выполнялся (нет тулчейна). Вердикт
    «ЧАСТИЧНО 2.80/5» по mjolnir читать с поправками docs/research/mjolnir-autopsy.md.
    Реализовано: npm-only as-is + честное раскрытие. НЕ реализовано: cargo/go
    as-is. Проверено: отдельные npm-прогоны на корне и в web/ mjolnir.
19. Clean-room карточки mjolnir (5 шт., patterns/) — approved-by-human (владелец,
    чат 2026-12-07, опция all5_w13). Реализованы №1 fail-closed-review-verdict
    (W13-001) и №2 quota-runway-routing (W13-002); №3 verified-checkpoint-move и
    №5 agent-memory-hygiene — очередь W14; №4 needs-attention-queue — с M10 (UI).
    Проверено: cleanRoomCheck пройден, provenance repo@commit:file в _index.json,
    approvePattern ×5. Аппрув карточки ≠ обязательство немедленной реализации.
20. Монетизация: модель утверждена [ЧЕЛОВЕК] (W12-002); entitlement-матрица и
    границы Free аппрувлены [ЧЕЛОВЕК] (M10, 2026-12-07). Цены, платёжный
    провайдер и триал — NEEDS_INFO (отложены владельцем, docs/MONETIZATION.md §5).
    Billing-код НЕ реализован (наряд M10-005 NEEDS_INFO). Проверено: текст
    MONETIZATION.md, Устав §5.
21. Гейт 04_ai_review: классификация выхода ревьювера (W13-001) НЕ менялась
    (CLEAN только сентинел «No findings.», пустой ответ → FAILED, хвост ≤65536 байт).
    W19-002 добавил живой вызов LLM-ревьювера через ModelRouter (роль reviewer,
    STAPEL_AI_REVIEWER=router, конфиг из env) и персистентность ReviewBase между
    прогонами (review-base.ts: JSON, атомарная запись, fail-closed загрузка; на CLEAN
    база двигается на HEAD). Без настроенного ревьювера — прежний явный SKIP exit 0
    (это НЕ проверка). Проверено: review-verdict.test + review-base.test 16/16
    (mock-HTTP провайдер, subprocess-прогоны гейта, битая база → FAILED).
22. Quota-runway (W13-002) + W19-004: opt-in авто-поллинг лимитов провайдеров
    (QuotaPoller: HTTP-опрос, QuotaTracker.set из реальных ответов; ошибка/мусор квоту
    не меняют) и планировщик отложенного запуска (QuotaResumeScheduler: scheduleQuotaResume
    ≤16 ч → реальный таймер с onResume и отменой). Без start()/schedule() поведение
    прежнее: отчёты подаются вызывающим, recordProviderError — no-op, resumeAt без
    планировщика — данные. Проверено: quota-scheduler.test 13/13 (фейковые часы/таймеры,
    mock-fetch), quota.test/router.test без изменений.
23. Verified checkpoint (W14-001) + W19-005: verifiedSwap авто-интегрирован в
    WaveRunner opt-in (RunnerSwapConfig: verify перед сменой; провал → волна честно
    остановлена, старый роутер цел) и типизирован для вызывающего
    (CheckpointVerifyFailedError); prune журнала → новый чекпоинт
    (pruneAndRecheckpoint, frontier пересчитан, W14-002). НЕ реализовано: сетевая
    передача чекпоинта (copyCheckpoint — только локальная ФС) и клиентский hot-swap UI —
    отдельные наряды. Frontier журнала построчный: append после чекпоинта допустим,
    изменение принятого префикса → frontier-fail. Проверено: checkpoint.test 7/7,
    hot-swap.test 8/8, runner.test 9/9 (вкл. провал verify → старый роутер нетронут).
24. Гигиена памяти (W14-002): классификатор эвристический (regex-маркеры
    RU/EN), НЕ семантический; unknown-записи remember отклоняет (fail-closed),
    но prune сохраняет (консервативно). MemoryHygiene — обёртка для вызывающего:
    FactorySession.step пишет операционные события журнала напрямую (они
    frontier-protected и памятью агента не считаются). После prune нужен новый
    чекпоинт (frontier пересчитывается). Проверено: hygiene.test 7/7,
    markdown.test 5/5.
25. Дизайн-Оркестратор (M10-001, W15-002): нормализатор работает с каноническим
    контрактом EngineDesignOutput; HTTP-сервис реализован (GET /health,
    POST /normalize, POST /adapt; OK 200 / REJECTED 422 / NEEDS_INFO 400, лимит
    тела 1 MiB). Реализованы: контракт адаптеров + референсный reference-local
    (W18-005) и ПЕРВЫЙ БОЕВОЙ движок mlog-internal (W21-001, решение владельца
    2026-12-26 в issue #9) — .mlog-программа исполняется реальным бинарём
    Metalogos 0.43.0 (check+run), без MLOG_BIN — честный NEEDS_INFO. ВНЕШНИЕ
    AI-UI движки НЕ подключены (до отдельного решения владельца). Brand guard
    проверяет только HEX-палитру DESIGN_SPECS §1 (5 токенов); контраст пар
    инструментально не измерен (см. DESIGN_SPECS). Проверено: design suite
    42/42 живым прогоном на бинаре (37/5-skip без MLOG_BIN), tsc воркера чистый.
26. GTM (M10-002, W15-003): генератор строит лендинг/SEO только из verified
    claims; HTTP-сервис реализован (POST /build, POST /check; exists
    инъектируется, в main.ts — ФС с guard корня). Запись файлов сервис не
    делает — возвращает контент. Гейт 11_gtm_honesty — лексический (формат
    цитаты + hype-лексикон гейта 08), НЕ семантическая проверка достоверности;
    landing.md — черновик до релиза. Проверено: gtm.test 8/8 + server.test 11/11.
27. Бюджет-отчёт (M10-003, W15-004): журнал usage append-only JSONL
    (docs/budget-usage.jsonl), WaveRunner персистит записи (опция journal),
    report-cli строит docs/budget-report.md из журнала с бюджетами из нарядов.
    Журнал ПУСТ до первого измеренного прогона — реальных затрат ещё нет,
    демо-данные удалены. Цены моделей в prices.json **подтверждены владельцем
    2026-12-26** (issue #4, DEC-002); состав моделей приёмочного прогона W18-002
    (основная/резервная) — остаётся за владельцем. Флаги повторяют семантику BudgetGuard (tokens >,
    cost >, attempts >=). Проверено: journal.test 10/10, budget.test 6/6,
    report.test 6/6, runner.test 6/6.
28. Очередь внимания (M10-004, W15-001, W17-003): интеграция в app.tsx выполнена —
    AttentionQueue в сайдбаре, onOpen/onNext применяют markRead (снимает только
    unread), локальные сессии персистентны (localStorage, ключ stapel.sessions.v1),
    импорт/экспорт JSON (fail-closed валидация). Живой фид подключён (W17-002/003):
    оркестратор держит реестр сессий + append-only журнал событий (HTTP GET
    /sessions, /events?since=N, порт 8784), App опрашивает /api/sessions каждые
    5 секунд через vite dev-proxy (VITE_FEED_URL), слияние fail-closed (фид
    авторитетен, локальное прочтение — overlay), при сбое фида App продолжает
    работу с локальными сессиями (индикатор «фид: off»). Обновление W18-004
    (2026-12-19): серверный фид ПЕРСОНАЛЬНЫЙ и ПЕРСИСТЕНТНЫЙ — все роуты кроме
    GET /health требуют cookie-сессию stapel_sid (без валидной → 401
    UNAUTHENTICATED; SessionStore W17-001 используется импортом, auth-код не
    менялся), фиды изолированы по пользователям (чужой sessionId → 404 тем же
    кодом, что для несуществующего), состояние — JSON на пользователя в
    STAPEL_FEED_DIR (.data/sessions, вне git) с атомарной записью tmp+fsync+rename
    и fail-closed загрузкой (FEED_PERSIST_LOAD_FAILED с путём → 500, отказ
    локален); seq монотонен после перезапуска; in-memory дефолт сохранён
    (аддитивно: opts.restore/exportState). W19-008 (2026-12-19): e2e-связка
    «логин → свой фид» ЗАКРЫТА — pollFeed шлёт credentials:'include'
    (defaultFeedFetcher), vite dev-proxy ведёт и /auth на auth-сервис (логин
    same-origin, cookie ставится на origin приложения); найден и исправлен
    РЕАЛЬНЫЙ межпроцессный дефект: auth- и feed-процессы держали раздельные
    in-memory SessionStore над общим файлом — cookie register не виделась
    фид-процессом (401); openPersistentSessionStore теперь освежает карту из
    файла на каждый get() (cross-process, отключается crossProcess:false; mtime
    не применяется — на квантованных ФС он маскирует изменения, проверено).
    Проверено прогоном scripts/e2e-login-feed.sh (vite dev-proxy, путь браузера):
    8/8 PASS (401 без cookie, register 201, свой фид 200, изоляция, logout → 401);
    e2e-login-feed.test 6/6 (in-process), persist.test 13/13. НЕ реализовано:
    SSE/long-polling нет; браузерный рендер агентом не проверяется (см. #15).

29. Реализована сверка Metalogos и переход wave-runtime на нативный путь
    (W16-001…004; пин intake **v0.43.0** с 2026-12-23, было v0.42.0). НЕ реализовано/не проверено: (а) ~~холстовая схема graph не сводится с
    ADR-0236~~ — **сведена и проверена живьём 2026-12-23**: `mlog graph compile`
    на **0.43.0** принимает наш `docs/machine-graph.json` (`check → OK`, round-trip
    12/12, идемпотентность `compile(parse(compile(doc))) == compile(doc)`
    байт-в-байт); на **0.42.0** тот же документ отвергался
    (`[GRAPH_VERSION]`, `[GRAPH_ID]`) — сравнение прогнано на обоих бинарях.
    Решение владельца 2026-12-13 — вариант B
    (Metalogos расширяется). Сверка 2026-12-14 (W16-006): расширение смержено в main
    (№1106, ADR-0238 canvas-диалект, коммит c40a98d4f0f6; наш граф — байт-в-байт
    intake-фикстура их теста round-trip, CI merge-коммита зелёный — 63 проверки),
    но релиза с ним НЕТ (последний v0.42.0; «the machine never publishes» — публикация
    акт владельца, поезд пн 21.12 либо внеочередной cut); живой прогон расширения
    в песочнице до релизного бинаря невозможен (glibc 2.36 против CI-артефактов
    ubuntu-latest 2.43); решение владельца 2026-12-14 — ждать поезд; W16-005 остаётся
    NEEDS_INFO (MX-007), переход подготовлен
    ([intake-runbook](research/mlog-release-intake-runbook.md)). Сверка 2026-12-17
    (W18-000): расширение в main цело (`src/graph_compile.rs` — только №1106,
    `c40a98d` предок HEAD); main был RED с 16.12 по единственному blocking-гейту
    `Honest boundary protocol (№604)` — ложное срабатывание словаря в строке
    CHANGELOG №1116. Обновление того же дня (W18-008): внеочередной P1 фикс
    PR #2367 смержен (HEAD `dd199e27`, 17.12 10:51 MSK, diff — 2 docs-файла,
    `src/` не тронут) — main GREEN по всем blocking-гейтам (71 проверка:
    68 success / 2 skipped / 1 failure `coverage (non-blocking)` — flake одного
    юнит-теста в неблокирующем lane, не регресс). Поезд rc 19.12 → публикация
    21.12 по расписанию (RED-риск В111 §2 снят); пин v0.42.0 не меняется;
    сверка 2026-12-20 (W19-009): main GREEN (HEAD `6c7042d8`, 64 проверки:
    63 success / 1 skipped / 0 failure), волна RSI-1 смержена полностью
    (№1116–1129), расширение цело (`graph_compile.rs` — только №1106); релиза
    с MX-007 по-прежнему нет — rc-тег поезда 21.12 на 20.12 не нарезан
    (release.yml не запускался с 11.12), публикация остаётся актом владельца;
    вердикт: исполнять наряды можно, пин v0.42.0 не меняется.
    **ЗАКРЫТО 2026-12-23 (W16-005 → DONE): v0.43.0 опубликован 10:20:59Z, пин intake
    поднят, переход исполнен по runbook (шаги 0–5) и проверен живым прогоном.**
    (б) `mlog serve` с `session_auth` — проверен ЖИВЫМ прогоном (W18-006,
    2026-12-19, бинарь v0.42.0 intake SHA256 W16-001): матрица 16/16 совпала с
    эталоном REFERENCE §«Session auth»/контракт-теста №1064 — register 201
    (дубль 409), неизвестный пользователь и неверный пароль — идентичные 401,
    login 200 + `_mlog_session` (HttpOnly; Secure; SameSite=Strict; Max-Age=86400),
    роли из регистрации доходят до `requires=[admin]`, CSRF №125 (403 без пары)
    и session-binding №262 (403 с несвязанным токеном), logout убивает сессию
    серверно (тот же cookie → 401); воспроизведение — `scripts/mlog-serve-check.sh`,
    отчёт — [research/mlog-serve-session-auth.md](research/mlog-serve-session-auth.md).
    Остались непроверенными: персистентность между перезапусками (без
    METALOGOS_HMAC_KEY ключ случайный, сессии не переживают рестарт — WARN
    стартового лога; LIM-SAUTH-1..3 upstream), форма argon2id-хеша в хранилище,
    пороги валидации (пароль 8+, username charset, потолок 10 000), rate-limit
    100 req/min, boot-guard зарезервированного префикса `/_auth/`;
    (в) проектор волн теряет поля наряда, которых нет в закрытой схеме ADR-0235
    (target_files, forbidden_files, acceptance_criteria, model_role) — они остаются
    только у локального планировщика/гейтов; (г) приёмочный сценарий «идея → сайт»
    end-to-end через mlog wave-поверхность не прогонялся.
    Проверено: mlog-wave.test 15/15 и skills.test 10/10 на реальном бинаре 0.42.0
    (MLOG_BIN задан), без бинаря те же наряды снимаются как SKIP; полный suite
    orchestrator 200/200 с бинарем, 182 pass / 18 skip без него. Сверка 2026-12-14:
    GitHub API (releases/tags/compare v0.42.0...main/check-runs/issue #2310),
    байт-сравнение фикстуры №1106 с нашим графом — совпадает; fetch v0.42.0 + smoke OK;
    прогон расширения НЕ выполнялся (релизного бинаря нет, CI-артефакт не запускается).
