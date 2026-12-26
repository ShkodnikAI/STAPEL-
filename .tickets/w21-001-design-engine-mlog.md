---
{
  "id": "W21-001",
  "wave_id": "W21",
  "priority": "P2",
  "status": "DONE",
  "requires": [
    "W18-005"
  ],
  "tags": [
    "design",
    "metalogos",
    "adapter"
  ],
  "target_files": [
    {
      "path": "workers/design-worker/src/mlog-engine.ts",
      "action": "CREATE"
    },
    {
      "path": "workers/design-worker/src/mlog-engine.test.ts",
      "action": "CREATE"
    },
    {
      "path": "workers/design-worker/src/server.ts",
      "action": "MODIFY"
    }
  ],
  "forbidden_files": [
    "workers/design-worker/src/adapters.ts",
    "workers/design-worker/src/normalizer.ts",
    "workers/design-worker/src/brand.ts",
    "orchestrator/src/**",
    "client/src/**",
    ".gates/**"
  ],
  "context_refs": [
    ".tickets/W18-005-design-adapters.md",
    "docs/DESIGN_SPECS.md",
    "docs/specs/design-contract/spec.md"
  ],
  "acceptance_criteria": [
    "Решение владельца 2026-12-26 (issue #9): первый боевой дизайн-движок — ВНУТРЕННИЙ на компонентах Metalogos (детерминированный .mlog-генератор), не внешний AI-UI сервис",
    "Адаптер mlog-engine регистрируется в существующем реестре DesignEngineAdapter (W18-005) без изменения контракта adapters.ts/normalizer.ts/brand.ts; id движка — 'mlog-internal'",
    "Генерация токенов/карты компонентов исполняется на реальном бинаре через MLOG_BIN (spawnSync в воркере — изоляция L3: MlogClient из L2 не импортируется, семантика та же) на .mlog-программе из токенов DESIGN_SPECS §1; mlog check программы — OK; без MLOG_BIN — явный NEEDS_INFO (fail-closed, без имитации)",
    "Вывод нормализуется существующим normalizeDesign; off-palette → REJECTED через brand guard (семантика W18-005 не меняется)",
    "POST /adapt c engine='mlog-internal' работает end-to-end; тесты: адаптер + серверный роут; design suite зелёный, tsc воркера чистый"
  ],
  "rollback_strategy": "git restore workers/design-worker/src/mlog-engine.ts workers/design-worker/src/mlog-engine.test.ts; регистрация адаптера снимается удалением файла",
  "budget": {
    "max_tokens": 24000,
    "max_cost_usd": 0.4,
    "max_attempts": 3
  },
  "human_approval": true,
  "model_role": "coder",
  "agent_report": {
    "summary": "DONE 2026-12-26: боевой дизайн-движок mlog-internal (решение владельца в issue #9). workers/design-worker/src/mlog-engine.ts (CREATE): buildDesignProgram (TOKEN/COMPONENT-строки палитры §1 + каркас + SectionPanel-1..N), parseEngineStdout (fail-loud MlogEngineError на мусор/пустоту), createMlogInternalAdapter (binPath инжектируется): без MLOG_BIN — AdapterInputError → NEEDS_INFO (fail-closed, без имитации); check → run через spawnSync релизного бинаря (пин v0.43.0), timeout 30s; детерминизм (ни Date, ни random); raw.colors — сквозная передача, off-palette отклоняет brand guard нормализатора (design.ts/adapters.ts НЕ тронуты). server.ts: дефолтный реестр — reference-local + mlog-internal. Изоляция L3 соблюдена: MlogClient (L2) не импортируется — spawnSync бинаря на месте (семантика та же; критерий наряда обновлён до кода). Spec Delta design-contract.5(MODIFIED)/.6(ADDED) слита в docs/specs/design-contract/spec.md. Проверено живым прогоном на бинаре 0.43.0: design suite 42/42 (было 32; +10: чистые функции 2, fail-closed 2, живые 5, HTTP end-to-end 200 OK), без MLOG_BIN — 37 pass / 5 skip (явные, конвенция W16), tsc воркера чистый; гейты и остальные suite зелёные.",
    "commands_run": [
      "проба грамматики на живом бинаре: entity design_spec + pattern Validate + flow Main → mlog run печатает TOKEN/COMPONENT строки; mlog check → OK: no issues found",
      "MLOG_BIN=<0.43.0> npm --prefix workers/design-worker test → 42 pass / 0 fail / 0 skipped",
      "env -u MLOG_BIN tsx --test (4 файла) → 37 pass / 0 fail / 5 skipped (явные skip живых тестов)",
      "node_modules/.bin/tsc --noEmit (design-worker) → чисто",
      "orchestrator runner.ts → 11 гейтов PASS (verdict_code=gates_verdict_pass); тикеты 88/88 VALID"
    ]
  }
}
---

# Наряд W21-001: первый боевой дизайн-движок — внутренний на компонентах Metalogos

## Статус
PENDING. Основание: решение владельца 2026-12-26 в issue #9 (выбран вариант
«внутренний генератор на компонентах Metalogos» из ТЗ S5). Контракт адаптеров и
референсный адаптер уже есть (W18-005, DONE) — наряд строит боевой движок поверх
готового контракта, НЕ меняя его.

## Spec Delta
### ADDED Requirements
**Requirement: design-contract.5** — реестр адаптеров ДОЛЖЕН содержать боевой
движок `mlog-internal`, исполняющий генерацию через реальный бинарь Metalogos
(MLOG_BIN); при отсутствии бинаря адаптер ДОЛЖЕН возвращать NEEDS_INFO
(fail-closed), а не имитировать вывод.
#### Scenario: генерация через mlog
GIVEN MLOG_BIN указывает на релизный бинарь 0.43.0
WHEN POST /adapt c engine='mlog-internal' и валидным payload
THEN ответ — нормализованные токены и карта компонентов (EngineDesignOutput), off-palette отклоняется brand guard
Тест: `workers/design-worker/src/mlog-engine.test.ts` :: `mlog-internal: живой прогон через MLOG_BIN`
#### Scenario: нет бинаря — честный отказ
GIVEN MLOG_BIN не задан или бинарь отсутствует
WHEN POST /adapt c engine='mlog-internal'
THEN адаптер возвращает NEEDS_INFO с причиной, HTTP-семантика реестра сохранена
Тест: `workers/design-worker/src/mlog-engine.test.ts` :: `mlog-internal: без MLOG_BIN → NEEDS_INFO`
