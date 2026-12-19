---
{
  "id": "W18-005",
  "wave_id": "W18",
  "priority": "P2",
  "status": "DONE",
  "requires": [],
  "tags": ["design", "adapters", "S5"],
  "target_files": [
    { "path": "workers/design-worker/src/adapters.ts", "action": "CREATE" },
    { "path": "workers/design-worker/src/adapters.test.ts", "action": "CREATE" },
    { "path": "workers/design-worker/src/server.ts", "action": "MODIFY" },
    { "path": "workers/design-worker/src/server.test.ts", "action": "MODIFY" },
    { "path": "workers/design-worker/src/main.ts", "action": "MODIFY" }
  ],
  "forbidden_files": ["workers/design-worker/src/design.ts", "orchestrator/**", "client/**", "workers/gtm-worker/**", ".gates/**", "docs/**", "marketing/**"],
  "context_refs": [
    "workers/design-worker/src/design.ts",
    "workers/design-worker/src/server.ts",
    "docs/DESIGN_SPECS.md",
    "docs/limitations.md",
    "PROJECT_BRIEF.md"
  ],
  "acceptance_criteria": [
    "Контракт DesignEngineAdapter: сырой вывод движка → EngineDesignOutput (канонический контракт M10-001); ошибки типизированы — OK / REJECTED / NEEDS_INFO (семантика нормализатора не меняется)",
    "Реестр адаптеров + первый референсный адаптер БЕЗ внешних зависимостей (детерминированный локальный генератор на компонентах DESIGN_SPECS §1); нормализатор и brand guard не меняются",
    "HTTP: POST /adapt (engine id + сырой payload) → нормализованные токены/карта компонентов; неизвестный движок → NEEDS_INFO 400; лимит тела 1 MiB и семантика ошибок существующего сервиса сохранены",
    "Тесты: контракт адаптера, референсный адаптер (вкл. off-palette → REJECTED через brand guard), серверный роут; design suite зелёный, tsc воркера чистый",
    "Выбор первого внешнего AI-UI движка — вопрос владельцу (ТЗ S5); до ответа внешние адаптеры НЕ реализуются, NEEDS_INFO фиксируется в отчёте наряда"
  ],
  "rollback_strategy": "git restore workers/design-worker && git clean -fd workers/design-worker/src/adapters.ts workers/design-worker/src/adapters.test.ts",
  "budget": { "max_tokens": 24000, "max_cost_usd": 0.3, "max_attempts": 3 },
  "human_approval": true,
  "model_role": "coder",
  "agent_report": {
    "summary": "Контракт адаптеров дизайн-движков + референсный адаптер реализованы; внешние движки НЕ реализовывались (ждут выбора владельца, ТЗ S5 — NEEDS_INFO ниже). adapters.ts: DesignEngineAdapter {id, description, toEngineOutput(raw) → EngineDesignOutput}; AdapterInputError (code ADAPTER_NEEDS_INFO, вопросы); createAdapterRegistry (дубликат id → fail-fast ADAPTER_DUPLICATE_ID); adaptDesign(registry, engineId, raw) → NormalizeResult: пустой/не-строковый engine → NEEDS_INFO, неизвестный движок → NEEDS_INFO с перечислением реестра и ссылкой на решение владельца, ошибки адаптера → NEEDS_INFO, далее normalizeDesign без изменений. REFERENCE_ADAPTER 'reference-local' — детерминированный локальный генератор БЕЗ внешних зависимостей (ни Date, ни random; одинаковый вход → одинаковый выход, тест): палитра DESIGN_SPECS §1 выдаётся полностью (brass/brass-ink/steel/graphite/paper), каркас AppShell/BrandMark/Wordmark + SectionPanel-1..N (sections: целое 1..8, дефолт 3, валидация fail-closed); raw.colors проходит СКВОЗЬ без фильтрации — off-palette HEX и подмена палитрного токена отклоняются brand guard нормализатора (REJECTED, design.ts не менялся — git diff пуст). server.ts аддитивно: POST /adapt {engine, payload} — коды OK→200 / REJECTED→422 / NEEDS_INFO→400 (семантика /normalize), лимит 1 MiB и INVALID_JSON/405/404 сохранены (переиспользован readBody), opts.adapters инъектируется (дефолт — реестр с референсным); тело не-объект → NEEDS_INFO 400 детерминированно. main.ts: лог перечисляет /adapt. ПОПРАВКА (ТЗ §17.4): workers/design-worker/package.json не входил в target_files — test script дополнен src/adapters.test.ts (без этого новые тесты не запускались бы npm test; прецедент W18-003). Тесты: adapters.test.ts 10 (контракт, детерминизм + немутация входа, состав генератора, fail-closed входы 9 кейсов, adaptDesign OK/REJECTED(2 кейса)/NEEDS_INFO(6 кейсов engine + мусор), реестр), server.test.ts +5 (/adapt OK с картой компонентов, дефолт-секции, неизвестный движок 400, off-palette 422, мусор/не-объект/INVALID_JSON/413/405). Верификация: tsc воркера чисто; design suite 32/32 (было 17: design 9 + server 8; добавилось 15); /normalize-покрытие W15-002 не менялось и зелёное.",
    "commands_run": [
      "workers/design-worker: npm run typecheck (tsc --noEmit) — OK",
      "workers/design-worker: env -u NODE_TEST_CONTEXT npm test — 32/32 pass",
      "git diff --stat workers/design-worker/src/design.ts — 0 строк (нормализатор и brand guard не менялись)",
      "grep target_files issue #9: package.json отсутствует — правка test script оформлена поправкой ТЗ §17.4"
    ],
    "needs_info_questions": [
      "ТЗ S5: какой внешний AI-UI движок подключить первым — внешний AI-UI генератор | внутренний генератор на компонентах Metalogos | мудборд/референсы? До ответа внешние адаптеры не реализуются (в реестре только reference-local); heavy-зависимости — только в design-worker (ТЗ §17.8)."
    ]
  }
}
---

# Наряд W18-005: дизайн-движки — контракт адаптеров + референсный адаптер

## Цель
Закрыть limitations #25 (нет адаптеров движков) контрактом DesignEngineAdapter
и первым референсным адаптером без внешних зависимостей. Выбор первого
внешнего движка (ТЗ S5) — вопрос владельцу; до ответа внешние адаптеры не
реализуются. Источник: issue #9; human_approval: true — исполнено в объёме,
не требующем внешних зависимостей и решения по движку.

## Объём
- `adapters.ts` (CREATE): контракт + AdapterInputError + реестр (fail-fast на
  дубликат id) + adaptDesign (OK/REJECTED/NEEDS_INFO) + REFERENCE_ADAPTER
  'reference-local' (детерминированный генератор на токенах DESIGN_SPECS §1).
- `server.ts` (MODIFY, аддитивно): POST /adapt, opts.adapters; семантика
  ошибок и лимит 1 MiB сохранены; /normalize не менялся.
- `main.ts` (MODIFY): лог с /adapt.
- Тесты: adapters.test.ts (10), server.test.ts (+5).
- design.ts (нормализатор + brand guard) НЕ менялся — forbidden, git diff пуст.

## Поправка (ТЗ §17.4)
workers/design-worker/package.json: test script дополнен src/adapters.test.ts
(файл вне target_files наряда; без правки новые тесты не запускались бы).

## Отчёт
agent_report заполнен выше; NEEDS_INFO владельцу (выбор движка) — в
needs_info_questions; issue #9 остаётся открытым до ответа.
