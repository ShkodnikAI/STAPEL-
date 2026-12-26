---
{
  "id": "W22-003",
  "wave_id": "W22",
  "priority": "P2",
  "status": "PENDING",
  "requires": ["W22-001"],
  "tags": ["multi-project", "client", "feed"],
  "target_files": [
    { "path": "client/src/components/ProjectSwitcher.tsx", "action": "CREATE" },
    { "path": "client/src/app.tsx", "action": "MODIFY" },
    { "path": "client/src/components/feed.ts", "action": "MODIFY" },
    { "path": "client/src/components/*.test.tsx", "action": "MODIFY" }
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
  "budget": { "max_tokens": 32000, "max_cost_usd": 0.6, "max_attempts": 3 },
  "human_approval": true,
  "model_role": "coder"
}
---

# Наряд W22-003: клиент — переключатель проектов, фильтр фида

## Статус
PENDING. Основание: линия ① владельца 2026-12-26. Требует W22-001. Закрывает
мультипроект на уровне экрана: владелец видит несколько проектов, каждый со
своим холстом и своим фидом; модели проектов — W22-002 (независимо).
