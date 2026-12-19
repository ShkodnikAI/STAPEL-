---
{
  "id": "W18-004",
  "wave_id": "W18",
  "priority": "P1",
  "status": "DONE",
  "requires": [],
  "tags": ["sessions", "feed", "auth", "persistence", "tech-debt"],
  "target_files": [
    { "path": "orchestrator/src/sessions/persist.ts", "action": "CREATE" },
    { "path": "orchestrator/src/sessions/persist.test.ts", "action": "CREATE" },
    { "path": "orchestrator/src/sessions/feed.ts", "action": "MODIFY" },
    { "path": "orchestrator/src/sessions/feed.test.ts", "action": "MODIFY" },
    { "path": "orchestrator/src/sessions/server.ts", "action": "MODIFY" },
    { "path": "orchestrator/src/sessions/server.test.ts", "action": "MODIFY" },
    { "path": "orchestrator/src/sessions/main.ts", "action": "MODIFY" }
  ],
  "forbidden_files": ["orchestrator/src/auth/**", "orchestrator/src/router/**", "client/**", "workers/**", ".gates/**", "docs/**", "marketing/**"],
  "context_refs": [
    "orchestrator/src/sessions/feed.ts",
    "orchestrator/src/sessions/server.ts",
    "orchestrator/src/auth/persist.ts",
    "orchestrator/src/auth/server.ts",
    "client/src/components/attention.ts",
    "docs/limitations.md"
  ],
  "acceptance_criteria": [
    "HTTP-фид требует валидную сессию (проверка cookie через SessionStore из W17-001, без изменения auth-кода): без сессии → 401; /sessions, /events и POST-роуты возвращают/меняют ТОЛЬКО свои сессии; чужой sessionId → 404 (без утечки факта существования)",
    "Персистентность: JSON-файлы, атомарная запись tmp+fsync+rename (семантика W17-001); fail-closed загрузка (FEED_PERSIST_LOAD_FAILED с путём); in-memory дефолт сохранён (аддитивно)",
    "seq монотонен после перезапуска; cap 1000 и семантика transition в read только из unread не меняются; applyRouterEvent по-прежнему пишет события без изменения состояния",
    "main.ts: STAPEL_FEED_DIR → .data/sessions вне git; STAPEL_AUTH_DIR общий с auth-сервером; PORT 8784 сохранён",
    "Тесты: persist (перезапуск, повреждённый файл → fail), server (401 без cookie, изоляция двух пользователей), интеграционный smoke; полный suite оркестратора зелёный, tsc чистый",
    "Клиентская интеграция (логин → свой фид) — после W18-003; этот наряд серверный, client/** не трогаем"
  ],
  "rollback_strategy": "git restore orchestrator/src/sessions && git clean -fd orchestrator/src/sessions/persist.ts orchestrator/src/sessions/persist.test.ts",
  "budget": { "max_tokens": 28000, "max_cost_usd": 0.35, "max_attempts": 3 },
  "human_approval": false,
  "model_role": "coder",
  "agent_report": {
    "summary": "Фид сессий стал персональным и персистентным. server.ts: все роуты кроме GET /health требуют cookie-сессию — sessionStoreAuth(SessionStore) через parseSessionCookie (auth-код использован импортом БЕЗ изменения: session.ts/persist.ts не тронуты); без/мусорная/просроченная сессия → 401 UNAUTHENTICATED. Разделение по пользователям: FeedUserStore (feedFor/persist), фиды — отдельные SessionFeed на userId; чужой sessionId → 404 FEED_SESSION_NOT_FOUND тем же кодом, что для несуществующего (без утечки). Персистентность: sessions/persist.ts — JSON-файл на пользователя (<dir>/<санитизированный userId>.json), атомарная запись через jsonFileStore из auth/persist.ts (tmp+fsync+rename, семантика W17-001); fail-closed загрузка — повреждённый файл/запись неверной формы → FEED_PERSIST_LOAD_FAILED с путём (HTTP 500, отказ локален: другие пользователи работают); добавлен код FEED_PERSIST_SAVE_FAILED на сбой записи (fail-loud, сверх DoD). feed.ts аддитивно: opts.restore (засев sessions/events/seq с защитой cap-хвоста и монотонности seq) + exportState() (глубокие копии) + FEED_EVENT_KINDS; in-memory дефолт сохранён — без restore поведение W17-002 не меняется (inMemoryUserFeeds), seq монотонен после перезапуска (тест), cap 1000 и read-только-из-unread не меняются, applyRouterEvent по-прежнему без изменения состояния. main.ts: STAPEL_FEED_DIR → .data/sessions (вне git), STAPEL_AUTH_DIR общий с auth-сервером (.data/auth, sessions.json), PORT 8784 сохранён; повреждённый auth-файл → PERSIST_LOAD_FAILED, процесс не стартует (fail-closed W17-001). API-изменение (по target_files server.ts MODIFY): startSessionServer({feed}) → startSessionServer({auth, users}) — внешних импортёров нет (grep по репо), main.ts и тесты обновлены в наряде. Клиент не трогал (client/** forbidden): поллинг W17-003 без cookie получит 401 до e2e-связки (вне наряда, будет в интеграции после W18-003). Тесты: persist.test.ts 10 (round-trip, атомарность, повреждённый файл, 11 fail-closed кейсов parse, рестарт seq, cap-защита, копии exportState), feed.test.ts +3 (restore-засев, копии входа, контракт FEED_EVENT_KINDS), server.test.ts переписан под auth: 16 (401-матрица 5 роутов, мусорный/просроченный sid, всё покрытие W17-002 под cookie, изоляция двух пользователей, персистентный рестарт-smoke, повреждённый файл → 500 с путём, in-memory дефолт). Верификация: tsc orchestrator чисто; sessions 43/43; полный suite 258 pass/0 fail (18 skipped — существующие mlog-зависимые); гейты 02 (7 проектов) и 07 (135 файлов) PASS.",
    "commands_run": [
      "orchestrator: ./node_modules/.bin/tsc --noEmit — OK",
      "orchestrator: env -u NODE_TEST_CONTEXT tsx --test src/sessions/*.test.ts — 43/43 pass",
      "orchestrator: npm test (tsx --test src/*/*.test.ts) — 258 pass / 0 fail / 18 skipped",
      "bash .gates/02_lint.sh — projects_checked=7 failed=0; bash .gates/07_formatting.sh — files_checked=135 findings=0",
      "grep по репо: внешних импортёров startSessionServer/SessionFeed нет — API-изменение локализовано модулем"
    ],
    "needs_info_questions": []
  }
}
---

# Наряд W18-004: фид сессий — разделение по пользователям + персистентность

## Цель
Фид сессий (L2, W17-002) был глобальным и in-memory (limitations #28).
Наряд делает его персональным (cookie stapel_sid → SessionStore W17-001) и
персистентным (JSON по пользователям, атомарная запись, fail-closed загрузка).
Источник: issue #8; frontmatter скопирован оттуда, статус PENDING → DONE.

## Объём
- `persist.ts` (CREATE): FeedPersistState v1, parseFeedState (fail-closed,
  11 проверок формы), feedFileName (санитизация), openFeedStore поверх
  jsonFileStore из auth/persist.ts (атомарность tmp+fsync+rename — импорт,
  auth-код не менялся); ошибки FEED_PERSIST_LOAD_FAILED / SAVE_FAILED с путём.
- `feed.ts` (MODIFY, аддитивно): opts.restore, exportState(), FEED_EVENT_KINDS.
- `server.ts` (MODIFY): FeedAuth/sessionStoreAuth, FeedUserStore
  (inMemoryUserFeeds — дефолт W17-002, persistentUserFeeds — STAPEL_FEED_DIR),
  401 UNAUTHENTICATED на всех роутах кроме /health, изоляция по userId.
- `main.ts` (MODIFY): STAPEL_FEED_DIR → .data/sessions, STAPEL_AUTH_DIR общий,
  PORT 8784.
- Тесты: persist.test.ts (10), feed.test.ts (+3), server.test.ts (16, переписан).

## Границы
orchestrator/src/auth/** и router/** не менялись (использование импортом);
client/** не тронут — e2e-связка логин→фид после W18-003 отдельной задачей;
limitations #28 обновляет W18-007; SSE не добавлялся (polling 5s остаётся).

## Отчёт
agent_report заполнен выше.
