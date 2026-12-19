# packages/validator — общий пакет валидации схем

Единая реализация валидатора JSON-схем контрактов Stapel (подмножество draft-07 для
`machine-graph-v1` и `ticket-v1`): `validate`, `assertValid`, `SchemaValidationError`
(код `SCHEMA_VALIDATION_FAILED`, ТЗ Раздел 1.2). Наряд W19-003 устранил дубль
client/orchestrator (limitations #14).

Инварианты:

- без runtime-зависимостей и без сборки — подключается как исходник (ТЗ §17.4);
- уровни не смешиваются (ТЗ Раздел 5): L1 — `client/src/schemas/validator.ts`,
  L2 — `orchestrator/src/schemas/validator.ts`; обе — тонкие обёртки над
  `packages/validator/src/validator.ts`, публичные API обёрток не ломаются;
- пакет не знает о вызывающих: только чистые функции и типы;
- схемы контрактов лежат в `client/src/schemas/*.json` (источник истины), пакет их не дублирует.

Поведение валидации не меняется относительно пре-W19-003 реализации: регрессия —
`orchestrator/src/schemas/validator.test.ts` (7 тестов) и `client/src/schemas/validator.test.ts`.
