---
{
  "id": "W22-001",
  "wave_id": "W22",
  "priority": "P1",
  "status": "DONE",
  "requires": [],
  "tags": [
    "multi-project",
    "orchestrator",
    "storage"
  ],
  "target_files": [
    {
      "path": "orchestrator/src/projects/**",
      "action": "CREATE"
    },
    {
      "path": "orchestrator/src/projects/*.test.ts",
      "action": "CREATE"
    }
  ],
  "forbidden_files": [
    "client/src/**",
    "orchestrator/src/auth/**",
    ".gates/**"
  ],
  "context_refs": [
    "docs/DISPATCH.md",
    "orchestrator/src/sessions/server.ts",
    "orchestrator/src/budget/journal.ts"
  ],
  "acceptance_criteria": [
    "Реестр проектов L2: проект = { projectId, имя, граф machine-graph-v1, память, журнал бюджета }; хранение JSON на проект (персистентность как у фида W18-004, fail-closed при повреждении)",
    "HTTP API: GET /projects, POST /projects, GET /projects/:id/graph — авторизованные (stapel_sid), чужой проект → 404/403 без утечки существования",
    "Сессии фида и записи журнала бюджета несут projectId; существующий однопользовательский путь не ломается (обратная совместимость: проект по умолчанию)",
    "Тесты: реестр + API + совместимость; suite оркестратора зелёный, tsc чистый, гейты PASS"
  ],
  "rollback_strategy": "git revert коммита наряда; каталог orchestrator/src/projects удаляется целиком",
  "budget": {
    "max_tokens": 40000,
    "max_cost_usd": 0.8,
    "max_attempts": 3
  },
  "human_approval": true,
  "model_role": "coder",
  "agent_report": {
    "summary": "DONE 2026-12-26: реестр проектов L2 (мультипроект, линия ① владельца). orchestrator/src/projects/: registry.ts — ProjectRecord {projectId, name, graph, router, createdAt, updatedAt}, хранение JSON на владельца (jsonFileStore из auth/persist.ts, атомарная запись tmp+fsync+rename, fail-closed PROJECTS_PERSIST_LOAD_FAILED/SAVE с путём); засев проектом по умолчанию stapel-mvp (обратная совместимость — фиксируется файлом сразу); projectSlug — детерминированный слаг с ТРАНСЛИТЕРАЦИЕЙ кириллицы («Вторая машина» → vtoraya-mashina) и числовым суффиксом при коллизии (без random); граф валидируется схемой machine-graph-v1 (общий пакет W19-003) при создании И загрузке; изоляция владельцев — чужой projectId неразличим с несуществующим (null/404). server.ts — HTTP 8785: GET /health; GET /projects (мета без графов); POST /projects {name, graph?} → 201; GET /projects/:id; GET /projects/:id/graph; auth — cookie stapel_sid через sessionStoreAuth фида (auth-код не менялся); коды PROJECTS_INVALID_INPUT 400 / PROJECT_NOT_FOUND 404 / 413 / 405 / 404 по конвенции фида. main.ts — entry (STAPEL_PROJECTS_DIR, схема и дефолтный граф из репозитория без копий). Проверено: orchestrator suite 372/372 живым прогоном с MLOG_BIN (+44 новых: registry 16, server 13, filter 6, scope 8, транслит 1), tsc чистый; живой стенд — register → GET /projects [stapel-mvp] → POST → 201 → GET graph 200 (nodes 5).",
    "commands_run": [
      "MLOG_BIN=<0.43.0> npm --prefix orchestrator test → 372 pass / 0 fail / 0 skipped",
      "node_modules/.bin/tsc --noEmit (orchestrator) → чисто",
      "зонд стенда: register 201 → GET /projects 200 [stapel-mvp] → POST /projects 201 → GET /projects/:id/graph 200 nodes=5",
      "гейты gate-runner → 11/11 PASS (verdict_code=gates_verdict_pass)"
    ]
  }
}
---

# Наряд W22-001: реестр проектов (мультипроект, хранение L2)

## Статус
PENDING. Основание: решение владельца 2026-12-26 в чате (линия ① «Мультипроект
+ скоуп моделей», волна W22). Сегодня система однопоектная: единственный граф
docs/machine-graph.json, один RouterConfig на инстанс L2. Наряд вводит сущность
«проект» на уровне оркестратора — фундамент для W22-002 (скоуп моделей) и
W22-003 (фильтр фида).

## Границы
- Только L2-хранение и API; клиент не трогается (W22-003), роутер не трогается
  (W22-002). Обратная совместимость обязательна: без projectId всё работает
  как сегодня (проект по умолчанию = stapel-mvp).
- Граф проекта — схема machine-graph-v1 без изменений (клиентский импорт
  defaultGraph остаётся fallback'ом).
