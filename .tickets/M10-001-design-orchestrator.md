---
{
  "id": "M10-001",
  "wave_id": "M10",
  "priority": "P1",
  "status": "DONE",
  "requires": [],
  "tags": [
    "design",
    "worker"
  ],
  "target_files": [
    {
      "path": "workers/design-worker/src/design.ts",
      "action": "CREATE"
    },
    {
      "path": "workers/design-worker/src/design.test.ts",
      "action": "CREATE"
    },
    {
      "path": "workers/design-worker/package.json",
      "action": "MODIFY"
    },
    {
      "path": "workers/design-worker/tsconfig.json",
      "action": "CREATE"
    },
    {
      "path": "workers/design-worker/README.md",
      "action": "MODIFY"
    }
  ],
  "forbidden_files": [
    "orchestrator/src/**",
    "workers/gtm-worker/**",
    "workers/billing-worker/**",
    "client/**",
    ".gates/**",
    "src/billing/**"
  ],
  "context_refs": [
    "docs/DESIGN_SPECS.md",
    "workers/design-worker/README.md",
    "workers/docs-worker/package.json"
  ],
  "acceptance_criteria": [
    "Нормализация вывода дизайн-движка в токены: цвета маппятся на палитру DESIGN_SPECS (brass/brass-ink/steel/graphite/paper), off-palette цвет отклоняется с причиной (brand guard)",
    "Карта компонентов: нормализация имён/пропсов, дедупликация, валидация ссылок на токены",
    "Выход нормализатора детерминирован; NEEDS_INFO вместо догадок для неизвестных движков/форматов",
    "Тесты покрывают палитру, off-palette, карту компонентов, NEEDS_INFO; tsc воркера чистый",
    "Изоляция воркера: свои devDeps (tsx/typescript), runtime-зависимостей нет"
  ],
  "rollback_strategy": "git restore workers/design-worker/",
  "budget": {
    "max_tokens": 8000,
    "max_cost_usd": 0.1,
    "max_attempts": 3
  },
  "human_approval": false,
  "model_role": "coder",
  "agent_report": {
    "summary": "Дизайн-Оркестратор: normalizeDesign/canonicalHex — токены DESIGN_SPECS §1, brand guard (off-palette → REJECTED), карта компонентов (дедупликация/сортировка/валидация токенов), NEEDS_INFO для неизвестных форматов, детерминизм.",
    "commands_run": [
      "npm test (design.test 10/10)",
      "npx tsc --noEmit (чистый)"
    ]
  }
}
---

# Наряд M10-001: Дизайн-Оркестратор (design-worker)

## Цель
Нормализация вывода дизайн-движков в токены палитры DESIGN_SPECS и карту
компонентов. Brand guard: off-palette цвета не проходят.

## Объём
Только workers/design-worker/. Параллельно с M10-002/003/004. Docs — M10-006.

## Отчёт
См. agent_report во frontmatter.
