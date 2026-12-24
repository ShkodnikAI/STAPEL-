---
{
  "id": "W20-001",
  "wave_id": "W20",
  "priority": "P1",
  "status": "DONE",
  "requires": [],
  "tags": [
    "spec-driven",
    "convention",
    "openspec"
  ],
  "target_files": [
    {
      "path": "docs/SPEC_DELTA.md",
      "action": "CREATE"
    },
    {
      "path": ".tickets/w20-001-spec-delta-convention.md",
      "action": "CREATE"
    }
  ],
  "forbidden_files": [
    "client/src/schemas/ticket-v1.json",
    "client/src/schemas/machine-graph-v1.json",
    "orchestrator/src/**",
    "client/src/**",
    "workers/**",
    ".gates/**",
    "marketing/**",
    "patterns/**"
  ],
  "context_refs": [
    "docs/research/openspec-recon.md",
    "docs/DISPATCH.md",
    "client/src/schemas/ticket-v1.json",
    "docs/specs/README.md"
  ],
  "acceptance_criteria": [
    "Конвенция зафиксирована в docs/SPEC_DELTA.md: секция «Spec Delta» в markdown-теле наряда (ADDED/MODIFIED/REMOVED Requirements, RFC-2119, сценарии GIVEN/WHEN/THEN), lite-режим 1–4 сценария на дельту",
    "Схема ticket-v1 НЕ меняется: дельта живёт в markdown-теле наряда, машинный JSON frontmatter не трогается; валидатор тело не проверяет — ограничение зафиксировано честно",
    "Для нарядов без изменения поведения — явная строка «Spec Delta: NONE (документация)» / «Spec Delta: NONE (рефакторинг)», аналог skip_specs OpenSpec",
    "Правило слияния: дельты волны сливаются в docs/specs/<domain>/spec.md на docs-наряде волны; каждый сценарий ссылается на свой тест (файл :: имя теста) — соответствие сценарий↔тест 1:1",
    "Пилот конвенции: наряд W20-003 несёт реальную ADDED-дельту (машинные коды gate-runner), W20-004 сливает её в docs/specs/gates/spec.md"
  ],
  "rollback_strategy": "git restore docs/SPEC_DELTA.md && git rm -f .tickets/w20-001-spec-delta-convention.md",
  "budget": {
    "max_tokens": 12000,
    "max_cost_usd": 0.15,
    "max_attempts": 3
  },
  "human_approval": false,
  "model_role": "documenter",
  "agent_report": {
    "summary": "Конвенция «Spec Delta» введена (рекомендация R1 из docs/research/openspec-recon.md, решение владельца в issue #20 от 2026-12-19 «Если это улучшает наш проект, то заводи полноценные наряды»): docs/SPEC_DELTA.md — формат дельты поведения в теле наряда без изменения схемы ticket-v1, маркер Spec Delta: NONE для нарядов без дельт, правило слияния дельт волны в docs/specs/<domain>/spec.md на docs-наряде.",
    "changed_files": [
      "docs/SPEC_DELTA.md",
      ".tickets/w20-001-spec-delta-convention.md"
    ],
    "verification": "Гейты 01/05/06/08/09/10 через gate-runner — PASS; схема ticket-v1 не менялась (git diff пуст по client/src/schemas); тикет валиден по ticket-v1.",
    "notes": "Сам наряд — документационный: Spec Delta: NONE (документация). Пилот живой дельты — W20-003, слияние — W20-004."
  }
}
---

Spec Delta: NONE (документация)

## Контекст и DoD

Рекомендация R1 разведки OpenSpec ([docs/research/openspec-recon.md](../docs/research/openspec-recon.md),
§4): acceptance-критерии наряда «умирают» вместе с нарядом — живого источника
правды о поведении нет. Полный контекст — issue #20
(<https://github.com/ShkodnikAI/STAPEL-/issues/20>); решение владельца (комментарий
2026-12-19): «Если это улучшает наш проект, то заводи полноценные наряды».

Критерии приёмки — в frontmatter выше; наряд исполнен по DoD без расширения объёма.

## Исполнение

Машиночитаемый отчёт — в frontmatter (`agent_report`). Конвенция —
[docs/SPEC_DELTA.md](../docs/SPEC_DELTA.md); живые спеки — [docs/specs/](../docs/specs/README.md).
