---
{
  "id": "W22-003",
  "wave_id": "W22",
  "priority": "P2",
  "status": "DONE",
  "requires": [
    "W22-001"
  ],
  "tags": [
    "multi-project",
    "client",
    "feed"
  ],
  "target_files": [
    {
      "path": "client/src/components/ProjectSwitcher.tsx",
      "action": "CREATE"
    },
    {
      "path": "client/src/app.tsx",
      "action": "MODIFY"
    },
    {
      "path": "client/src/components/feed.ts",
      "action": "MODIFY"
    },
    {
      "path": "client/src/components/*.test.tsx",
      "action": "MODIFY"
    },
    {
      "path": "client/src/components/projects-api.ts",
      "action": "CREATE"
    },
    {
      "path": "client/src/components/ProjectSwitcher.test.ts",
      "action": "CREATE"
    },
    {
      "path": "client/vite.config.ts",
      "action": "MODIFY"
    },
    {
      "path": "client/package.json",
      "action": "MODIFY"
    },
    {
      "path": "orchestrator/src/sessions/feed.ts",
      "action": "MODIFY"
    },
    {
      "path": "orchestrator/src/sessions/persist.ts",
      "action": "MODIFY"
    },
    {
      "path": "orchestrator/src/sessions/server.ts",
      "action": "MODIFY"
    },
    {
      "path": "orchestrator/src/sessions/project-filter.test.ts",
      "action": "CREATE"
    },
    {
      "path": "scripts/live-stand.sh",
      "action": "MODIFY"
    }
  ],
  "forbidden_files": [
    "orchestrator/src/router/**",
    "client/src/canvas/graph-utils.ts",
    ".gates/**"
  ],
  "context_refs": [
    ".tickets/w22-001-project-registry.md",
    "client/src/app.tsx",
    "docs/specs/client-contract/spec.md"
  ],
  "acceptance_criteria": [
    "Переключатель проектов в шапке: список из GET /projects, активный проект, холст грузит граф выбранного проекта (fallback — defaultGraph, обратная совместимость)",
    "Фид и очередь внимания фильтруются по активному проекту (параметр projectId; без него — прежнее поведение)",
    "Отказ API проектов не роняет экран: честная ошибка в UI, холст на defaultGraph (fail-closed, без имитации)",
    "Тесты client suite зелёные (62+ новых), tsc чистый, vite build OK, гейты PASS"
  ],
  "rollback_strategy": "git revert коммита наряда; ProjectSwitcher.tsx удаляется",
  "budget": {
    "max_tokens": 32000,
    "max_cost_usd": 0.6,
    "max_attempts": 3
  },
  "human_approval": true,
  "model_role": "coder",
  "agent_report": {
    "summary": "DONE 2026-12-26: клиент — переключатель проектов + фильтр фида. client/src/components/projects-api.ts (CREATE): listProjects/createProject/fetchProjectGraph — fail-closed API-слой (сеть → unreachable, 401 → unauthenticated, не-200/мусор → invalid, частичного импорта нет), credentials:'include' (паттерн W19-008), parseProjectMeta по полному контракту, validateProjectName (UX; сервер перепроверяет). ProjectSwitcher.tsx (CREATE): select + поле имени + «Создать»; чистая проекция switcherView (unavailable/list + подпись «свои модели» при hasCustomRouter) — тестируется без DOM (контракт M1); отказ API не роняет экран — честная ошибка, холст на defaultGraph. app.tsx: загрузка реестра после входа, граф активного проекта через loadGraph (клиентская перепроверка схемой), создание проекта, фид опрашивается с ?projectId= активного проекта. Серверная часть фильтра (раскрытое расширение target_files — критерий «фид несёт projectId» из W22-001): sessions/feed.ts — FeedSession.projectId опционален (аддитивно, upsert валидирует fail-closed), persist.ts — разбор projectId, server.ts — GET /sessions?projectId=X фильтрует (пустой параметр → 400; без параметра — прежнее поведение). vite.config.ts — proxy /projects → ORCH_PROJECTS_URL (8785); scripts/live-stand.sh — сервисы projects 8785 + sandbox 8786. Проверено: client suite 71/71 (+9: switcherView ×2, validateProjectName, parseProjectMeta, listProjects ×2, createProject, fetchProjectGraph, JSX-экспорт), orchestrator 372/372 (+6 project-filter: upsert/мусор/фильтр/пустой параметр/400/персистентность), tsc ×2 чистый, vite build OK; живой стенд — зонд путём браузера: register → /projects → create → graph → /api/sessions?projectId → 200.",
    "commands_run": [
      "npm --prefix client test → 71 pass / 0 fail / 0 skipped",
      "MLOG_BIN=<0.43.0> npm --prefix orchestrator test → 372 pass / 0 fail / 0 skipped",
      "tsc --noEmit (client, orchestrator) → чисто; vite build → OK",
      "зонд стенда: GET /api/sessions?projectId=vtoraya-mashina → 200 {sessions:[], seq:0}"
    ]
  }
}
---

# Наряд W22-003: клиент — переключатель проектов, фильтр фида

## Статус
PENDING. Основание: линия ① владельца 2026-12-26. Требует W22-001. Закрывает
мультипроект на уровне экрана: владелец видит несколько проектов, каждый со
своим холстом и своим фидом; модели проектов — W22-002 (независимо).
