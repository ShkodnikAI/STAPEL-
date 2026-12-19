---
{
  "id": "W18-003",
  "wave_id": "W18",
  "priority": "P1",
  "status": "DONE",
  "requires": [],
  "tags": ["auth", "ui", "client", "tech-debt"],
  "target_files": [
    { "path": "client/src/components/AuthGate.tsx", "action": "MODIFY" },
    { "path": "client/src/components/AuthGate.test.ts", "action": "CREATE" },
    { "path": "client/src/components/auth-api.ts", "action": "CREATE" },
    { "path": "client/src/components/auth-api.test.ts", "action": "CREATE" },
    { "path": "client/src/app.tsx", "action": "MODIFY" }
  ],
  "forbidden_files": ["orchestrator/**", "client/src/components/attention.ts", "client/src/components/session-store.ts", "client/src/components/feed.ts", "client/src/schemas/**", "workers/**", ".gates/**", "docs/**"],
  "context_refs": [
    "client/src/components/AuthGate.tsx",
    "orchestrator/src/auth/server.ts",
    "docs/limitations.md",
    "docs/API.md",
    "client/src/app.tsx"
  ],
  "acceptance_criteria": [
    "AuthGate.tsx: JSX-рендер по gateDecision (show-login / show-app / show-locked); существующие контракты и чистая логика не ломаются (аддитивно)",
    "auth-api.ts: fetch-обёртки POST /auth/register|login|logout, GET /auth/me (cookie HttpOnly, credentials: include); транспорт инъектируется для тестов",
    "Fail-closed: сервер недоступен/невалидный ответ → show-login + сообщение, App не падает; пароль не сохраняется в localStorage",
    "Ошибки сервера 409/401/400 отображаются детерминированно (по кодам ответа W17-001); после логина sessionValid проверяется через /auth/me; сервер перепроверяет сессию независимо — клиент не граница безопасности",
    "app.tsx: гейт оборачивает App; attention.ts / session-store.ts / feed.ts (W17-003) не тронуты",
    "Тесты: auth-api (mock-транспорт), рендер-логика AuthGate; полный client suite зелёный, tsc + vite build чистые"
  ],
  "rollback_strategy": "git restore client/src/components/AuthGate.tsx client/src/app.tsx && git clean -fd client/src/components/auth-api.ts client/src/components/auth-api.test.ts client/src/components/AuthGate.test.ts",
  "budget": { "max_tokens": 24000, "max_cost_usd": 0.3, "max_attempts": 3 },
  "human_approval": false,
  "model_role": "coder",
  "agent_report": {
    "summary": "Форма авторизации AuthGate + клиентский auth-api реализованы. auth-api.ts (CREATE): fetch-обёртки register/login/fetchMe/logout (POST /auth/register|login|logout, GET /auth/me) с credentials:'include' (HttpOnly-cookie stapel_sid — M1 контракт AUTH_COOKIE сохранён), инъектируемый транспорт AuthFetcher (тесты без сети), база authBase() = VITE_AUTH_URL ?? '/auth' (DEFAULT_AUTH_BASE), типизированные коды ошибок AuthErrorCode: INVALID_INPUT(400)/DUPLICATE_REGISTRATION(409)/INVALID_CREDENTIALS(401)/UNAUTHENTICATED(401)/UNREACHABLE(сеть)/INVALID_RESPONSE(форма ответа) — по кодам W17-001; мёртвая ветвь callAuth (недостижимый else после throw) устранена. AuthGate.tsx (MODIFY, аддитивно): JSX-рендер по gateDecision — show-app → children, show-locked → экран блокировки, show-login → форма вход/регистрация (переключение режима, валидация полей validateCredentials, disabled при занятости); authErrorText(code, fields?) — детерминированные русские сообщения на все 6 кодов (исчерпывающий switch с default-never под strict); чистая логика M1 (gateDecision, validateCredentials, AUTH_COOKIE) не менялась — только экспортирована. app.tsx (MODIFY): гейт оборачивает App — decision !== 'show-app' → AuthGate; fetchMe при монтировании (fail-closed: сеть/невалидный ответ → show-login + сообщение, App не падает; не-401 ошибки не считаются выходом из сессии); submitAuth(mode) с ОБЯЗАТЕЛЬНОЙ перепроверкой /auth/me после успеха (сервер — граница безопасности, клиент ей не доверяет); doLogout — локальный сброс всегда, честное сообщение при сетевом сбое; пароль НЕ сохраняется в localStorage (только состояние формы в памяти); сайдбар: панель сессии (email + «Выйти»). attention.ts/session-store.ts/feed.ts/schemas не тронуты (git diff пуст). ПОПРАВКА (ТЗ §17.4): client/package.json не входил в target_files — test script дополнен auth-api.test.ts и AuthGate.test.ts (без правки новые тесты не запускались бы npm test). vite dev-proxy для /auth НЕ добавлялся — vite.config.ts вне target_files; для разработки documented VITE_AUTH_URL (полный URL auth-сервера). Ограничение честно: DOM-тест-раннера в клиенте нет (jsdom отсутствует, зависимости не добавлялись), поэтому AuthGate.test.ts — 5 тестов ЧИСТОЙ логики (gateDecision-матрица 6 кейсов, authErrorText: все 6 кодов непустые/детерминированные/различные, интерполяция полей INVALID_INPUT, validateCredentials, контракты M1), а JSX-рендер проверен компиляцией tsc + vite build (не визуальными снапшотами); визуальная приёмка формы — W18-002 (Docker/DEC-002, в песочнице неисполним). Тесты: auth-api.test.ts 13 (fake-транспорт: успехи/коды ошибок/сеть/форма ответа/база URL), AuthGate.test.ts 5. Найден и исправлен баг теста: пароль 'короткий' — ровно 8 символов — проходил валидацию минимум-8, кейс заменён на 'коротк' (6). Верификация: tsc client чисто; client suite 57/57 pass; vite build OK (dist/assets/index-*.js 307.02 kB, gzip 100.03 kB).",
    "commands_run": [
      "client: ./node_modules/.bin/tsc --noEmit — OK",
      "client: env -u NODE_TEST_CONTEXT npm test — 57/57 pass (canvas 12, mlog-export, attention, session-store, feed, auth-api 13, AuthGate 5)",
      "client: npm run build (tsc -b && vite build) — OK, 307.02 kB / gzip 100.03 kB",
      "git diff по forbidden (attention.ts, session-store.ts, feed.ts, schemas/, orchestrator/, workers/, .gates/, docs/) — пусто"
    ],
    "needs_info_questions": []
  }
}
---

# Наряд W18-003: AuthGate — форма авторизации + клиентский auth-api

## Цель
Закрыть limitations (клиент без формы авторизации): JSX-рендер AuthGate по
gateDecision, fetch-обёртки auth-роутов W17-001 с инъектируемым транспортом,
fail-closed интеграция гейта в App. Источник: issue #7.

## Объём
- `auth-api.ts` (CREATE): register/login/fetchMe/logout, AuthErrorCode (6 кодов
  по ответам W17-001), credentials:'include', VITE_AUTH_URL ?? '/auth'.
- `AuthGate.tsx` (MODIFY, аддитивно): JSX-рендер show-login/show-app/show-locked,
  authErrorText — детерминированные сообщения; чистая логика M1 сохранена.
- `app.tsx` (MODIFY): гейт оборачивает App, fetchMe при монтировании,
  перепроверка /auth/me после логина, «Выйти» в сайдбаре.
- Тесты: auth-api.test.ts (13, mock-транспорт), AuthGate.test.ts (5, чистая
  логика — DOM-раннера в клиенте нет, раскрыто в отчёте).

## Поправка (ТЗ §17.4)
client/package.json: test script дополнен двумя новыми тест-файлами (файл вне
target_files наряда). vite.config.ts не тронут (вне target_files) — dev-база
auth-сервера задаётся VITE_AUTH_URL.

## Отчёт
agent_report заполнен выше.
