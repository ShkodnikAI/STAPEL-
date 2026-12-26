---
{
  "id": "W22-002",
  "wave_id": "W22",
  "priority": "P1",
  "status": "PENDING",
  "requires": ["W22-001"],
  "tags": ["multi-project", "router", "models"],
  "target_files": [
    { "path": "orchestrator/src/router/router.ts", "action": "MODIFY" },
    { "path": "orchestrator/src/router/router.test.ts", "action": "MODIFY" },
    { "path": "orchestrator/src/projects/router-scope.ts", "action": "CREATE" },
    { "path": "orchestrator/src/projects/router-scope.test.ts", "action": "CREATE" }
  ],
  "forbidden_files": [
    "client/src/**",
    "orchestrator/src/billing/**",
    ".gates/**"
  ],
  "context_refs": [
    ".tickets/w22-001-project-registry.md",
    "orchestrator/src/router/types.ts",
    "orchestrator/src/billing/prices.json"
  ],
  "acceptance_criteria": [
    "Скоуп роутера «проект → RouterConfig»: каждый проект несёт свою конфигурацию моделей (manual/priority/quota-runway, маппинг роль→модель); разные проекты ОДНОВРЕМЕННО работают на разных моделях",
    "Без конфигурации проекта — действующий дефолт инстанса (обратная совместимость); смена конфига проекта не требует перезапуска L2 (паттерн verifiedSwap W14/W19-005)",
    "Журнал бюджета и quota-runway учитывают расход в разрезе projectId; расчёт стоимости — по prices.json (цены подтверждены DEC-002)",
    "Тесты: два проекта на разных моделях параллельно (фейковый провайдер, детерминированно), дефолт, скоуп бюджета; suite зелёный, tsc чистый, гейты PASS"
  ],
  "rollback_strategy": "git revert коммита наряда; router-scope.ts удаляется, router.ts восстанавливается",
  "budget": { "max_tokens": 40000, "max_cost_usd": 0.8, "max_attempts": 3 },
  "human_approval": true,
  "model_role": "coder"
}
---

# Наряд W22-002: скоуп моделей на проект (несколько проектов на разных моделях)

## Статус
PENDING. Основание: линия ① владельца 2026-12-26. Требует W22-001 (реестр
проектов). Отвечает на вопрос владельца «можно ли, чтобы одновременно работали
несколько проектов на разных моделях» — после наряда ДА: RouterConfig
привязан к проекту, а не к инстансу оркестратора.

## Границы
- Контракт ModelRouter (types.ts) не ломается: скоуп — обёртка/фабрика конфигов,
  провайдеры и circuit breaker не меняются.
- Монетизация/биллинг не трогаются (отсрочка владельца до W18-002, issue #1).
