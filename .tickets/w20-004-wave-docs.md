---
{
  "id": "W20-004",
  "wave_id": "W20",
  "priority": "P2",
  "status": "DONE",
  "requires": [
    "W20-001",
    "W20-002",
    "W20-003"
  ],
  "tags": [
    "docs",
    "wave-docs",
    "spec-driven"
  ],
  "target_files": [
    {
      "path": "docs/API.md",
      "action": "MODIFY"
    },
    {
      "path": "docs/claims.json",
      "action": "MODIFY"
    },
    {
      "path": "docs/ROADMAP.md",
      "action": "MODIFY"
    },
    {
      "path": "docs/CONTEXT.md",
      "action": "MODIFY"
    },
    {
      "path": "docs/DISPATCH.md",
      "action": "MODIFY"
    },
    {
      "path": "docs/specs/gates/spec.md",
      "action": "MODIFY"
    },
    {
      "path": "CHANGELOG.md",
      "action": "MODIFY"
    },
    {
      "path": "README.md",
      "action": "MODIFY"
    },
    {
      "path": ".tickets/w20-004-wave-docs.md",
      "action": "CREATE"
    }
  ],
  "forbidden_files": [
    "orchestrator/src/**",
    "client/src/**",
    "workers/**",
    ".gates/**",
    "marketing/**",
    "patterns/**",
    "skills/**",
    "connectors/**"
  ],
  "context_refs": [
    "docs/CONTEXT.md",
    "docs/ROADMAP.md",
    "docs/DISPATCH.md",
    "docs/SPEC_DELTA.md",
    "docs/GATE_CODES.md",
    "CHANGELOG.md"
  ],
  "acceptance_criteria": [
    "docs/API.md: новые публичные экспорты волны упомянуты (7 имён codes.ts; гейт 10_docs_freshness зелёный)",
    "docs/claims.json: утверждения волны с evidence (гейт 06); маркетинг не обгоняет инженерию (гейты 08/11)",
    "Дельта gates.7 наряда W20-003 слита в docs/specs/gates/spec.md (Requirement gates.7 со ссылкой на codes.test) — первый полный цикл конвенции W20-001",
    "ROADMAP: строка W20 с честным статусом; CONTEXT: шапка + секция волны + «Следующий шаг»; DISPATCH: полоса R1–R3 снята; CHANGELOG; README статус-блок",
    "limitations.md не менялся — нечему приводить к факту (код других подсистем только документирован чтением в GATE_CODES.md)",
    "Гейты 01–11 зелёные; внутренние ссылки резолвятся (гейт 05)"
  ],
  "rollback_strategy": "git restore docs/API.md docs/claims.json docs/ROADMAP.md docs/CONTEXT.md docs/DISPATCH.md docs/specs/gates/spec.md CHANGELOG.md README.md && git rm -f .tickets/w20-004-wave-docs.md",
  "budget": {
    "max_tokens": 16000,
    "max_cost_usd": 0.2,
    "max_attempts": 3
  },
  "human_approval": false,
  "model_role": "documenter",
  "agent_report": {
    "summary": "docs волны W20: API.md +7 имён (секция orchestrator/src/gate-runner/codes) + индекс; claims.json 52 → 55 (Spec Delta, каталог спеков, машинные коды — evidence на файлы); ROADMAP строка W20 DONE; CONTEXT шапка + секция «Волна W20» + переписанный «Следующий шаг» (полоса заблокированного — в DISPATCH); DISPATCH: R1–R3 сняты с заблокированной полосы, пункт 3 диспатча помечен исполненным; CHANGELOG — запись волны; README — статус-блок. Дельта gates.7 (W20-003) слита в docs/specs/gates/spec.md как Requirement gates.7 — пилот конвенции Spec Delta прошёл полный цикл.",
    "changed_files": [
      "docs/API.md",
      "docs/claims.json",
      "docs/ROADMAP.md",
      "docs/CONTEXT.md",
      "docs/DISPATCH.md",
      "docs/specs/gates/spec.md",
      "CHANGELOG.md",
      "README.md",
      ".tickets/w20-004-wave-docs.md"
    ],
    "verification": "Гейты 01–11 PASS вердиктом runner'а (05 ссылки, 06 claims 55/0 missing, 10 freshness без missing); NEEDS_INFO волны не объявлялись DONE — их нет; limitations.md не менялся (критерий честности выполнен).",
    "notes": "Spec Delta: NONE (docs волны; применяет ADDED-дельту W20-003 к docs/specs/gates/spec.md). Открытые решения владельца (issue #1/#3/#4/#9, W18-002) не затронуты."
  }
}
---

Spec Delta: NONE (docs волны; применяет ADDED-дельту W20-003 к docs/specs/gates/spec.md)

## Контекст и DoD

docs волны по конвенции W13-003 / W14-003 / W15-005 / W17-005 / W19-007:
API.md, claims.json, ROADMAP, CONTEXT, DISPATCH, CHANGELOG, README + слияние
дельт волны в живые спеки (новое правило [SPEC_DELTA](../docs/SPEC_DELTA.md)).
Честность: утверждения только с evidence; незакрытые решения владельца
(issues #1/#3/#4/#9, W18-002) не объявляются закрытыми.

Критерии приёмки — в frontmatter; наряд исполнен по DoD без расширения объёма.

## Исполнение

Машиночитаемый отчёт — в frontmatter (`agent_report`).
