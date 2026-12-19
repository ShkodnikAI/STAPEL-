---
{
  "id": "W19-008",
  "wave_id": "W19",
  "priority": "P1",
  "status": "DONE",
  "requires": [
    "W18-003",
    "W18-004"
  ],
  "tags": [
    "e2e",
    "feed",
    "auth"
  ],
  "target_files": [
    {
      "path": "client/src/components/feed.ts",
      "action": "MODIFY"
    },
    {
      "path": "client/src/components/feed.test.ts",
      "action": "MODIFY"
    },
    {
      "path": "client/vite.config.ts",
      "action": "MODIFY"
    },
    {
      "path": "orchestrator/src/auth/session.ts",
      "action": "MODIFY"
    },
    {
      "path": "orchestrator/src/auth/persist.ts",
      "action": "MODIFY"
    },
    {
      "path": "orchestrator/src/auth/persist.test.ts",
      "action": "MODIFY"
    },
    {
      "path": "orchestrator/src/sessions/e2e-login-feed.test.ts",
      "action": "CREATE"
    },
    {
      "path": "scripts/e2e-login-feed.sh",
      "action": "CREATE"
    }
  ],
  "forbidden_files": [
    "orchestrator/src/router/**",
    "workers/**"
  ],
  "acceptance_criteria": [
    "pollFeed по умолчанию шлёт credentials:'include' — cookie-сессия доходит до фида",
    "логин same-origin: vite dev-proxy ведёт /auth на auth-сервис",
    "e2e-прогон путём браузера: 401 без cookie → register → свой фид 200 → logout → 401",
    "межпроцессная свежесть SessionStore: register в auth-процессе виден feed-процессу; контракт W17-001 (синхронизация файла на get просрочки) не ослаблен"
  ],
  "rollback_strategy": "git restore client/src/components/feed.ts client/src/components/feed.test.ts client/vite.config.ts orchestrator/src/auth/session.ts orchestrator/src/auth/persist.ts orchestrator/src/auth/persist.test.ts && git clean -fd orchestrator/src/sessions/e2e-login-feed.test.ts scripts/e2e-login-feed.sh",
  "budget": {
    "max_tokens": 24000,
    "max_attempts": 3
  },
  "human_approval": false,
  "model_role": "coder",
  "agent_report": {
    "summary": "E2E «логин → свой фид» закрыта: defaultFeedFetcher (credentials:'include'), vite dev-proxy /auth → auth-сервис (логин same-origin); найден и исправлен реальный межпроцессный дефект — auth- и feed-процессы держали раздельные in-memory SessionStore над общим файлом sessions.json (cookie register получала 401 от фида): SessionStoreOpts.refresh + перечитывание файла на каждый get() в openPersistentSessionStore (opt-out crossProcess:false). mtime-свежесть отклонена фактом: на квантованных ФС две записи подряд дают одинаковые mtimeNs. Контракт W17-001 не ослаблен: get() просрочки синхронизирует файл (тест сохранён и зелёный).",
    "changed_files": [
      "client/src/components/feed.ts",
      "client/src/components/feed.test.ts",
      "client/vite.config.ts",
      "orchestrator/src/auth/session.ts",
      "orchestrator/src/auth/persist.ts",
      "orchestrator/src/auth/persist.test.ts",
      "orchestrator/src/sessions/e2e-login-feed.test.ts",
      "scripts/e2e-login-feed.sh",
      "docs/API.md"
    ],
    "verification": "scripts/e2e-login-feed.sh (vite dev-proxy, путь браузера): 8/8 PASS — 401 без cookie, register 201 + stapel_sid, свой фид 200/пусто, POST своей сессии виден в своём фиде, logout 200 → фид 401; e2e-login-feed.test 6/6 (in-process HTTP-контракт auth+feed); persist.test 13/13 ×3 прогона (cross-process create/invalidate, crossProcess:false); orchestrator 300 pass/0 fail/18 skip; client 62/62; tsc orchestrator/client чистый; vite build ok.",
    "notes": "SSE/long-polling и браузерный рендер по-прежнему вне объёма (limitations #28/#15); refresh читает файл на каждый get() — корректность межпроцессного состояния важнее скорости при текущем масштабе (зафиксировано в API.md/limitations)."
  }
}
---

## Контекст и DoD

Пункт 1 «диспатча следующего шага» docs/DISPATCH.md (limitations #28): связать
логин и персональный фид в одном сценарии пути браузера. Исполнено по DoD без
расширения объёма; попутный межпроцессный дефект SessionScope исправлен тем же
нарядом (иначе e2e непроходим), факт зафиксирован в limitations #28 и API.md.

## Исполнение

Машиночитаемый отчёт — в frontmatter (`agent_report`); воспроизведение e2e —
`bash scripts/e2e-login-feed.sh`.
