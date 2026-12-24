# Спек: sessions-feed — фид сессий

Назначение: персональный фид состояний сессий (контракт L1 attention) с
append-only журналом событий, мостом событий ModelRouter (MX-002) и
персистентностью на пользователя. Источники поведения: W17-002, W18-004,
W19-008.

Требования и сценарии извлечены из существующих тестов (W20-002); ссылки —
`файл :: имя теста`.

### Requirement: feed.1 — фид персональный и закрытый
Все роуты фида кроме GET /health ДОЛЖНЫ требовать cookie-сессию
(401 UNAUTHENTICATED); пользователь ДОЛЖЕН видеть и менять только свои
сессии (чужая сессия → 404 тем же кодом, что несуществующая); фиды разных
пользователей ДОЛЖНЫ быть изолированы.
#### Scenario: без сессии и чужие данные недоступны
GIVEN запрос без cookie / с мусорным или просроченным sid / чужой sessionId
WHEN обращение к роутам фида
THEN 401 UNAUTHENTICATED либо 404 (изоляция, без раскрытия существования)
Тест: `orchestrator/src/sessions/server.test.ts` :: `без сессии → 401 UNAUTHENTICATED на всех роутах фида`
Тест: `orchestrator/src/sessions/server.test.ts` :: `мусорный и просроченный sid → 401 (fail-closed)`
Тест: `orchestrator/src/sessions/server.test.ts` :: `изоляция: пользователи видят и меняют ТОЛЬКО свои сессии; чужая → 404`
Тест: `orchestrator/src/sessions/e2e-login-feed.test.ts` :: `e2e: без cookie-сессии фид закрыт — 401 UNAUTHENTICATED`
Тест: `orchestrator/src/sessions/e2e-login-feed.test.ts` :: `e2e: фиды изолированы — новый пользователь не видит чужих сессий`

### Requirement: feed.2 — реестр сессий с детерминированным snapshot
upsert ДОЛЖЕН отклонять пустой id/title и неизвестное состояние
(FeedInputError с причинами); snapshot ДОЛЖЕН быть детерминированным
(сортировка по id) и возвращать копии записей.
#### Scenario: upsert и snapshot
GIVEN набор сессий в разном порядке
WHEN upsert и snapshot
THEN FeedInputError на мусор; сортировка по id, записи — копии
Тест: `orchestrator/src/sessions/feed.test.ts` :: `upsert + snapshot: детерминированная сортировка по id, копии записей`
Тест: `orchestrator/src/sessions/feed.test.ts` :: `upsert fail-closed: пустой id/title, неизвестное состояние → FeedInputError с причинами`

### Requirement: feed.3 — переходы состояний
transition ДОЛЖЕН писать событие from→to (updatedAt — по инъектированным
часам); переход в read ДОЛЖЕН допускаться только из unread
(семантика markRead, иначе ReadNotUnreadError); операции над неизвестной
сессией ДОЛЖНЫ давать SessionNotFoundError.
#### Scenario: read только из unread
GIVEN сессия в состоянии read / не-unread
WHEN transition в read
THEN первое — ок, повторное — ReadNotUnreadError
Тест: `orchestrator/src/sessions/feed.test.ts` :: `transition: запись события from→to, updatedAt по инъектированным часам`
Тест: `orchestrator/src/sessions/feed.test.ts` :: `transition в read: только из unread (семантика markRead); иначе ReadNotUnreadError`
Тест: `orchestrator/src/sessions/feed.test.ts` :: `неизвестная сессия → SessionNotFoundError (transition/markFailed/applyRouterEvent)`
Тест: `orchestrator/src/sessions/feed.test.ts` :: `markFailed/markNeedsInput: состояние + событие с detail`

### Requirement: feed.4 — мост событий роутера (MX-002)
applyRouterEvent ДОЛЖЕН писать все 5 типов RouterEvent и НЕ менять состояние;
неизвестный тип — FeedInputError; routerFeedBridge ДОЛЖЕН проглатывать
NOT_FOUND и переводить сессию в failed по onExhausted; в HTTP API
POST /sessions/router-event → 400 на неизвестный тип, 404 на неизвестную
сессию.
#### Scenario: события роутера в фиде
GIVEN сессия и события fallback_used / exhausted
WHEN applyRouterEvent / мост
THEN события видны в /events, состояние не изменилось; exhausted → failed
Тест: `orchestrator/src/sessions/feed.test.ts` :: `applyRouterEvent: все 5 типов RouterEvent пишутся, состояние НЕ меняется`
Тест: `orchestrator/src/sessions/feed.test.ts` :: `applyRouterEvent fail-closed: неизвестный тип → FeedInputError`
Тест: `orchestrator/src/sessions/feed.test.ts` :: `routerFeedBridge: onEvent игнорирует NOT_FOUND, onExhausted → failed`
Тест: `orchestrator/src/sessions/feed.test.ts` :: `интеграция: реальный ModelRouter через мост пишет fallback_used в фид`
Тест: `orchestrator/src/sessions/feed.test.ts` :: `интеграция: exhausted-цепочка → onExhausted → failed в фиде`
Тест: `orchestrator/src/sessions/server.test.ts` :: `POST /sessions/router-event: fallback_used виден в /events, состояние не меняется`
Тест: `orchestrator/src/sessions/server.test.ts` :: `POST /sessions/router-event: неизвестный тип → 400; неизвестная сессия → 404`

### Requirement: feed.5 — журнал append-only с монотонным seq
Журнал ДОЛЖЕН быть append-only с монотонным seq; cap (1000) ДОЛЖЕН вытеснять
старые события, не сбрасывая seq; eventsSince ДОЛЖЕН фильтровать по seq;
набор видов событий — закрытый (FEED_EVENT_KINDS, 6 видов); контракт состояний
ДОЛЖЕН совпадать с L1 attention.ts; restore ДОЛЖЕН копировать вход и
защищаться от событий сверх cap.
#### Scenario: cap и продолжение seq
GIVEN журнал с событиями сверх cap
WHEN запись и eventsSince
THEN старые вытеснены, seq продолжает монотонно, фильтр корректен
Тест: `orchestrator/src/sessions/feed.test.ts` :: `журнал: монотонный seq, cap вытесняет старые, seq не сбрасывается, eventsSince фильтрует`
Тест: `orchestrator/src/sessions/feed.test.ts` :: `контракт состояний совпадает с L1 attention.ts`
Тест: `orchestrator/src/sessions/feed.test.ts` :: `FEED_EVENT_KINDS: закрытый набор из 6 видов (контракт FeedEventKind)`
Тест: `orchestrator/src/sessions/feed.test.ts` :: `restore: засев сессий и событий; snapshot детерминирован; eventsSince работает`
Тест: `orchestrator/src/sessions/feed.test.ts` :: `restore: вход копируется — мутация переданных массивов не влияет на фид`

### Requirement: feed.6 — персистентность фида на пользователя
Фид ДОЛЖЕН храниться в JSON-файле на пользователя (имя — детерминированная
санитизация userId; пустой userId отклоняется); запись — атомарная
(tmp+fsync+rename, без .tmp-мусора); повреждённый файл ДОЛЖЕН давать
FeedPersistLoadError (HTTP 500 FEED_PERSIST_LOAD_FAILED с путём), не задевая
фиды других пользователей; после рестарта состояние и seq ДОЛЖНЫ
продолжаться; отсутствие файла — пустое состояние; in-memory дефолт (без
STAPEL_FEED_DIR) сохраняет семантику W17-002 (перезапуск очищает реестр).
#### Scenario: рестарт и повреждение
GIVEN сохранённый фид / повреждённый файл
WHEN новый процесс открывает store
THEN state+seq восстановлены; повреждение — 500 с путём, чужие фиды целы
Тест: `orchestrator/src/sessions/persist.test.ts` :: `parseFeedState: undefined (нет файла) → пустое состояние пользователя`
Тест: `orchestrator/src/sessions/persist.test.ts` :: `parseFeedState: валидное состояние → точная копия`
Тест: `orchestrator/src/sessions/persist.test.ts` :: `parseFeedState fail-closed: версия, userId, форма записей, seq`
Тест: `orchestrator/src/sessions/persist.test.ts` :: `feedFileName: детерминированная санитизация; пустой userId отклоняется`
Тест: `orchestrator/src/sessions/persist.test.ts` :: `openFeedStore: round-trip save→load; атомарность (нет .tmp мусора, файл — валидный JSON)`
Тест: `orchestrator/src/sessions/persist.test.ts` :: `openFeedStore: повреждённый файл → FeedPersistLoadError c кодом и путём`
Тест: `orchestrator/src/sessions/persist.test.ts` :: `перезапуск: exportState → save → load → новый SessionFeed; seq монотонен и продолжается`
Тест: `orchestrator/src/sessions/persist.test.ts` :: `restore защищается: события сверх cap → хвост; seq ≥ max seq событий`
Тест: `orchestrator/src/sessions/persist.test.ts` :: `exportState: глубокие копии — мутация результата не влияет на фид`
Тест: `orchestrator/src/sessions/server.test.ts` :: `персистентный перезапуск: состояние и seq переживают процесс (интеграционный smoke)`
Тест: `orchestrator/src/sessions/server.test.ts` :: `повреждённый файл фида → 500 FEED_PERSIST_LOAD_FAILED с путём; другие пользователи не затронуты`
Тест: `orchestrator/src/sessions/server.test.ts` :: `in-memory дефолт сохранён: перезапуск без каталога очищает реестр (семантика W17-002)`

### Requirement: feed.7 — HTTP-контракт фида
GET /health ДОЛЖЕН быть открыт (200 {status, service}); GET /sessions —
{sessions, seq}; POST /sessions — upsert с последующим появлением сессии в
фиде; GET /events?since=N — фильтр по seq (parseSince: отсутствует → 0,
целое → число, мусор → null → 400); невалидный JSON → 400; тело > 1 MiB →
413; тело-массив → 400 INVALID_INPUT; 404/405 — детерминированы; e2e: cookie
register → свой фид 200, logout возвращает фид в 401.
#### Scenario: e2e логин → свой фид
GIVEN зарегистрированный пользователь с cookie
WHEN POST /sessions и GET /sessions, затем logout
THEN своя сессия видна в своём фиде; после logout фид снова 401
Тест: `orchestrator/src/sessions/server.test.ts` :: `GET /health открыт: 200 {status, service} без cookie`
Тест: `orchestrator/src/sessions/server.test.ts` :: `GET /sessions: пустой фид → {sessions:[], seq:0}`
Тест: `orchestrator/src/sessions/server.test.ts` :: `POST /sessions → upsert; GET /sessions показывает сессию`
Тест: `orchestrator/src/sessions/server.test.ts` :: `GET /events?since: фильтр по seq, невалидный since → 400`
Тест: `orchestrator/src/sessions/server.test.ts` :: `parseSince: отсутствует → 0, целое → число, мусор → null`
Тест: `orchestrator/src/sessions/server.test.ts` :: `невалидный JSON → 400; тело > 1 MiB → 413; 404; 405`
Тест: `orchestrator/src/sessions/server.test.ts` :: `тело-массив → 400 INVALID_INPUT (не объект)`
Тест: `orchestrator/src/sessions/e2e-login-feed.test.ts` :: `e2e: register → cookie stapel_sid → свой фид 200 (пустой)`
Тест: `orchestrator/src/sessions/e2e-login-feed.test.ts` :: `e2e: своя сессия появляется в своём фиде после POST /sessions`
Тест: `orchestrator/src/sessions/e2e-login-feed.test.ts` :: `e2e: login после register восстанавливает доступ к своему фиду`
Тест: `orchestrator/src/sessions/e2e-login-feed.test.ts` :: `e2e: logout убивает сессию серверно — фид снова 401`
