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
    "summary": "docs волны W20: API.md +7 имён (секция orchestrator/src/gate-runner/codes) + индекс; claims.json 52 → 55 (Spec Delta, каталог спеков, машинные коды — evidence на файлы); ROADMAP строка W20 DONE; CONTEXT шапка + секция «Волна W20» + переписанный «Следующий шаг»; DISPATCH: R1–R3 сняты с заблокированной полосы, пункт 3 диспатча помечен исполненным; README — статус-блок. Дельта gates.7 (W20-003) слита в docs/specs/gates/spec.md как Requirement gates.7 — пилот конвенции Spec Delta прошёл полный цикл.",
    "changed_files": [
      "docs/API.md",
      "docs/claims.json",
      "docs/ROADMAP.md",
      "docs/CONTEXT.md",
      "docs/DISPATCH.md",
      "docs/specs/gates/spec.md",
      "README.md",
      ".tickets/w20-004-wave-docs.md"
    ],
    "verification": "Гейты 01–11 PASS локально вердиктом runner'а (05 ссылки, 06 claims 55/0 missing, 10 freshness без missing);limitations.md не менялся (критерий честности выполнен). CONTEXT и API сведены побайтово с оригиналом: перенос строки и формулировка W18-008 восстановлены (фикс-коммиты 39347a4/2ccf32a), факт проверен diff против dc3a4ab.",
    "deviations": [
      "CHANGELOG: запись волны НЕ внесена в CHANGELOG.md в этом прогоне — перенос 76-килобайтного исторического файла через Contents API в этой сессии недостоверен (риск искажения исторических записей); CHANGELOG.md остался на исходном blob 7065f80. Запись волны отложена в хвостовой наряд W20-005 (см. DISPATCH, следующий шаг); текст записи сохранён в отчёте issue волны.",
      "docs/API.md: в абзаце quota-scheduler (W19-004) позиция слэша при переносе строки отличается от оригинала («Без start()» / «/schedule()» вместо «Без start()/» / «schedule()»); текст абзаца при чтении без переноса идентичен, на гейты/тесты/факты не влияет; пять попыток побайтового сведения через Contents API не изменили исход; сведение — в хвостовой наряд W20-005.",
      "Поправка (ТЗ §17.4, наряд W20-005): блок «deviations» перенесён из корня frontmatter внутрь agent_report — корень ticket-v1 строг (additionalProperties: false), поле «deviations» в схеме отсутствует, из-за чего тикет после коммита d80f52d перестал проходить строгий валидатор; содержимое сохранено дословно."
    ]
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

Критерии приёмки — в frontmatter; наряд исполнен с двумя раскрытыми отклонениями
(см. `deviations` в frontmatter и DISPATCH).

## Исполнение

Машиночитаемый отчёт — в frontmatter (`agent_report`); отклонения — в `deviations`.
