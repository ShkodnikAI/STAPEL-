---
{
  "id": "W17-002",
  "wave_id": "W17",
  "priority": "P1",
  "status": "DONE",
  "requires": [],
  "tags": [
    "sessions",
    "feed",
    "http",
    "MX-002",
    "tech-debt"
  ],
  "target_files": [
    {
      "path": "orchestrator/src/sessions/feed.ts",
      "action": "CREATE"
    },
    {
      "path": "orchestrator/src/sessions/feed.test.ts",
      "action": "CREATE"
    },
    {
      "path": "orchestrator/src/sessions/server.ts",
      "action": "CREATE"
    },
    {
      "path": "orchestrator/src/sessions/server.test.ts",
      "action": "CREATE"
    },
    {
      "path": "orchestrator/src/sessions/main.ts",
      "action": "CREATE"
    }
  ],
  "forbidden_files": [
    "orchestrator/src/auth/**",
    "orchestrator/src/router/**",
    "orchestrator/package.json",
    "client/**",
    "workers/**",
    ".gates/**",
    "marketing/**",
    "docs/**"
  ],
  "context_refs": [
    "orchestrator/src/router/types.ts",
    "client/src/components/attention.ts",
    "docs/METALOGOS_EXTENSIONS.md",
    "workers/design-worker/src/server.ts"
  ],
  "acceptance_criteria": [
    "SessionFeed (чистая логика, now() инъектируется): состояния совпадают с контрактом L1 attention.ts — running/failed/unreachable/needs-input/unread/read/done; snapshot детерминирован (сортировка по id)",
    "Журнал событий append-only с монотонным seq, cap 1000 (старые вытесняются, seq не сбрасывается); eventsSince(seq) отдаёт хвост; вход не мутируется",
    "upsert fail-closed: пустой id/title, неизвестное состояние, дубликаты полей → FeedInputError (FEED_INVALID_INPUT) со списком причин; неизвестная сессия в transition/router-event → SessionNotFoundError (FEED_SESSION_NOT_FOUND)",
    "transition в 'read' допустим только из 'unread' (семантика markRead из attention.ts) — иначе FEED_READ_NOT_UNREAD; остальные переходы записываются событием",
    "applyRouterEvent записывает события RouterEvent (fallback_used/provider_unavailable/provider_recovered/attempt_skipped/quota_deferred) в журнал БЕЗ изменения состояния сессии — видимость failover (MX-002); неизвестный type → FEED_INVALID_INPUT",
    "markFailed(sessionId, reason) и markNeedsInput(sessionId, question) меняют состояние и пишут событие с detail",
    "routerFeedBridge(feed, sessionId): onEvent — обработчик для ModelRouter (opts.onEvent), FEED_SESSION_NOT_FOUND игнорируется (фид не роняет роутер); onExhausted(err) → markFailed с причиной",
    "HTTP-сервис startSessionServer (node:http, без runtime-зависимостей): GET /health; GET /sessions → {sessions, seq}; GET /events?since=N → {events, seq} (невалидный/отрицательный since → 400); POST /sessions → upsert (200 / 400); POST /sessions/transition (200 / 400 / 404); POST /sessions/router-event (200 / 400 / 404); 404/405/413/INVALID_JSON — семантика design/gtm-сервисов",
    "main.ts: PORT=8784 / HOST=0.0.0.0 из окружения; фид in-memory (персистентность фида — НЕ этот наряд, раскрывается в limitations)",
    "tsc оркестратора чистый; полный suite оркестратора зелёный"
  ],
  "rollback_strategy": "git clean -fd orchestrator/src/sessions",
  "budget": {
    "max_tokens": 24000,
    "max_cost_usd": 0.3,
    "max_attempts": 3
  },
  "human_approval": false,
  "model_role": "coder",
  "agent_report": {
    "summary": "DONE: SessionFeed (состояния по контракту L1 attention.ts; детерминированный snapshot; append-only журнал с монотонным seq, cap 1000; transition в read только из unread; applyRouterEvent пишет все 5 типов RouterEvent без изменения состояния — видимость MX-002; routerFeedBridge: NOT_FOUND проглатывается, onExhausted → failed) + startSessionServer (GET /health, GET /sessions, GET /events?since=N, POST /sessions, /sessions/transition, /sessions/router-event; 400/404/405/409/413 детерминированы) + main.ts (PORT 8784, фид in-memory).",
    "commands_run": [
      "npx tsx --test src/sessions/feed.test.ts — 13/13 (включая 2 интеграционных на реальном ModelRouter: fallback_used 429 → событие в журнале, состояние running; exhausted → failed)",
      "npx tsx --test src/sessions/server.test.ts — 11/11",
      "npx tsc --noEmit — чисто",
      "интеграционный smoke: POST /sessions → POST /sessions/router-event (fallback_used) → POST /sessions/transition (unread) → GET /sessions {sessions,seq:3} → GET /events?since=1 [router/fallback_used, transition/unread]"
    ]
  }
}
---

# Наряд W17-002: фид сессий оркестратора (реестр + события + HTTP)

## Контекст
limitations #16: события failover из кольца mlog/роутера в UI не поданы (MX-002).
limitations #28: живой фид состояния сессий от оркестратора не подключён —
данные App локальные/импортированные. Волна W17 (техдолг) выбрана владельцем
2026-12-13.

## Границы
- Клиентская сторона фида (poll + merge в App) — наряд W17-003.
- Кольцо `llm_failover_events` самого mlog не читается (MX-002 нативно) —
  мостится onEvent нашего ModelRouter (легитимный адаптер до подтверждения
  mlog-first, риск B7). Раскрывается в limitations.
- Персистентность фида и интеграция в WaveRunner — отдельными нарядами.
