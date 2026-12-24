---
{
  "id": "W20-002",
  "wave_id": "W20",
  "priority": "P1",
  "status": "DONE",
  "requires": [],
  "tags": [
    "spec-driven",
    "specs",
    "documentation"
  ],
  "target_files": [
    {
      "path": "docs/specs/README.md",
      "action": "CREATE"
    },
    {
      "path": "docs/specs/auth/spec.md",
      "action": "CREATE"
    },
    {
      "path": "docs/specs/sessions-feed/spec.md",
      "action": "CREATE"
    },
    {
      "path": "docs/specs/gates/spec.md",
      "action": "CREATE"
    },
    {
      "path": "docs/specs/design-contract/spec.md",
      "action": "CREATE"
    },
    {
      "path": ".tickets/w20-002-live-specs.md",
      "action": "CREATE"
    }
  ],
  "forbidden_files": [
    "orchestrator/src/**",
    "client/src/**",
    "workers/**",
    ".gates/**",
    "docs/claims.json",
    "docs/API.md",
    "marketing/**"
  ],
  "context_refs": [
    "docs/research/openspec-recon.md",
    "docs/SPEC_DELTA.md",
    "orchestrator/src/auth/auth.test.ts",
    "orchestrator/src/sessions/feed.test.ts",
    "orchestrator/src/gate-runner/runner.test.ts",
    "workers/design-worker/src/design.test.ts"
  ],
  "acceptance_criteria": [
    "Каталог docs/specs/ создан: README-индекс + 4 домена первой очереди — auth, sessions-feed, gates, design-contract (рекомендация R2 openspec-recon)",
    "Формат спека: Purpose → Requirement (RFC-2119) → Scenario (GIVEN/WHEN/THEN); каждый сценарий ссылается на свой тест «файл :: имя теста» — соответствие сценарий↔тест 1:1",
    "Сценарии извлечены ИЗ НАПИСАННЫХ тестов (W17-001/W18-003, W17-002/W18-004, W18-001/W19-002, W15-002/W18-005) — спек описывает ТЕКУЩЕЕ поведение, без выдуманных требований",
    "Спеки описывают только существующее поведение: код и тесты в этом наряде не меняются; новые дельты поведения идут через Spec Delta (W20-001)"
  ],
  "rollback_strategy": "git rm -rf docs/specs && git rm -f .tickets/w20-002-live-specs.md",
  "budget": {
    "max_tokens": 24000,
    "max_cost_usd": 0.3,
    "max_attempts": 3
  },
  "human_approval": false,
  "model_role": "documenter",
  "agent_report": {
    "summary": "Каталог живых спеков docs/specs/ создан (R2 openspec-recon): README-индекс + 4 домена — auth (7 требований), sessions-feed (7), gates (7 + место для дельт), design-contract (5). Формат Purpose → Requirement (RFC-2119) → Scenario (GIVEN/WHEN/THEN) со ссылкой «Тест: файл :: имя» на каждый сценарий; сценарии извлечены из существующих тестов, код и тесты не менялись.",
    "changed_files": [
      "docs/specs/README.md",
      "docs/specs/auth/spec.md",
      "docs/specs/sessions-feed/spec.md",
      "docs/specs/gates/spec.md",
      "docs/specs/design-contract/spec.md",
      ".tickets/w20-002-live-specs.md"
    ],
    "verification": "Все ссылки сценариев сверены с заголовками тестов в исходниках (grep «^test(»): auth 26 тестов, sessions 60, gate-runner 45, design-worker 32; гейты 01/05/06/08/09/10 PASS; код не менялся (git status чист по src/).",
    "notes": "Spec Delta: NONE (документация) — спеки фиксируют существующее поведение. Покрытие доменов расширяется дельтами будущих нарядов (W20-001)."
  }
}
---

Spec Delta: NONE (документация)

## Контекст и DoD

Рекомендация R2 разведки [OpenSpec](../docs/research/openspec-recon.md): нет
живого источника правды о текущем поведении — acceptance-критерии «умирают»
вместе с нарядом. Домены первой очереди по разведке: auth (W17-001/W18-003),
sessions-feed (W17-002/W18-004), gates (W18-001/W19-002), design-contract
(W15-002/W18-005). Решение владельца — issue #20, комментарий 2026-12-19.

Критерии приёмки — в frontmatter; наряд исполнен по DoD без расширения объёма.

## Исполнение

Машиночитаемый отчёт — в frontmatter (`agent_report`). Индекс каталога —
[docs/specs/README.md](../docs/specs/README.md).
