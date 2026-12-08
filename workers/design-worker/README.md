# design-worker (L3)

Дизайн-Оркестратор: нормализация вывода движков в токены и карту компонентов.
Реализован нарядом M10-001 (`src/design.ts`).

## Контракт
- Вход: `EngineDesignOutput { engine, colors?, components? }` — канонический
  формат; адаптеры конкретных движков приводят их вывод к нему (отдельные наряды).
- Выход: `OK { tokens, components }` — цвета резолвятся в токены палитры
  DESIGN_SPECS §1 по HEX (имя цвета в движке не важно); компоненты
  дедуплицируются по имени и сортируются, ссылки на токены валидируются.
- Brand guard: off-palette цвет → `REJECTED` с причиной.
- Неизвестный формат/движок → `NEEDS_INFO` с вопросами (без догадок).
- Детерминированный выход; вход не мутируется.

## HTTP-сервис (W15-002)
`npm start` (entry `src/main.ts`; `PORT` по умолчанию 8781, `HOST` — 0.0.0.0).
Обёртка node:http без runtime-зависимостей (`src/server.ts`, `startDesignServer`).

| Маршрут | Метод | Ответ |
|---|---|---|
| `/health` | GET | 200 `{ status: "ok", worker: "design" }` |
| `/normalize` | POST | тело `EngineDesignOutput` → `OK` 200 / `REJECTED` 422 / `NEEDS_INFO` 400 |

Ошибки контракта: невалидный JSON → 400 `INVALID_JSON`; тело > 1 MiB → 413
`BODY_TOO_LARGE`; неизвестный путь → 404; неверный метод → 405.

## Проверка
- `npm test` — tsx --test src/design.test.ts src/server.test.ts
- `npm run typecheck` — tsc --noEmit

## Изоляция
- Свои зависимости и lock-файл; общие зависимости запрещены.
- Общение с оркестратором только по HTTP/JSON.
- Падение воркера не роняет систему.
- Статус: нормализатор (M10) и HTTP-сервис (W15) реализованы; адаптеры
  конкретных движков — следующие наряды ([ROADMAP](../../docs/ROADMAP.md)).
