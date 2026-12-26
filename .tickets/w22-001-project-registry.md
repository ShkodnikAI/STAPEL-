---
{
  "id": "W22-001",
  "wave_id": "W22",
  "priority": "P1",
  "status": "PENDING",
  "requires": [],
  "tags": ["multi-project", "orchestrator", "storage"],
  "target_files": [
    { "path": "orchestrator/src/projects/**", "action": "CREATE" },
    { "path": "orchestrator/src/projects/*.test.ts", "action": "CREATE" }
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
  "budget": { "max_tokens": 40000, "max_cost_usd": 0.8, "max_attempts": 3 },
  "human_approval": true,
  "model_role": "coder"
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
