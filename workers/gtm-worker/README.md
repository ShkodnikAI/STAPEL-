# gtm-worker (L3)

GTM-копирайтинг с evidence. Только marketing/**, код и docs read-only.
Реализован нарядом M10-002 (`src/gtm.ts`).

## Контракт
- Вход: `GtmInput { product, claims }` — claims только из docs/claims.json
  (verified); существование evidence проверяет вызывающая сторона (`exists`).
- Выход: `OK { files }` — marketing/landing.md + marketing/seo.json; каждое
  утверждение лендинга цитирует evidence и наряд-верификатор.
- Пустые claims → `NEEDS_INFO`: маркетинг не может обогнать инженерию.
- Несуществующий evidence / hype без метрики → `REJECTED`.
- `checkHonesty` — проверка готового лендинга; ей же пользуется гейт
  `.gates/11_gtm_honesty.py` (лексикон и формат цитаты совпадают).
- Запись только в `marketing/**` (`isMarketingPath`), обход `..` запрещён.

## HTTP-сервис (W15-003)
`npm start` (entry `src/main.ts`; `PORT` по умолчанию 8782, `HOST` — 0.0.0.0;
корень evidence — `STAPEL_REPO_ROOT` или репозиторий). Обёртка node:http без
runtime-зависимостей (`src/server.ts`, `startGtmServer`); `exists` инъектируется,
в main.ts — ФС с guard корня (traversal отклоняется, только файлы). Запись
файлов сервис НЕ делает: возвращает контент вызывающему.

| Маршрут | Метод | Ответ |
|---|---|---|
| `/health` | GET | 200 `{ status: "ok", worker: "gtm" }` |
| `/build` | POST | тело `GtmInput` → `OK` 200 / `REJECTED` 422 / `NEEDS_INFO` 400 |
| `/check` | POST | тело `{ markdown, claims }` → 200 `{ violations }`; невалидная форма → 400 `INVALID_INPUT` |

Ошибки контракта: невалидный JSON → 400 `INVALID_JSON`; тело > 1 MiB → 413
`BODY_TOO_LARGE`; неизвестный путь → 404; неверный метод → 405.

## Проверка
- `npm test` — tsx --test src/gtm.test.ts src/server.test.ts
- `npm run typecheck` — tsc --noEmit

## Изоляция
- Свои зависимости и lock-файл; общие зависимости запрещены.
- Общение с оркестратором только по HTTP/JSON.
- Падение воркера не роняет систему.
- Статус: генератор (M10) и HTTP-сервис (W15) реализованы ([ROADMAP](../../docs/ROADMAP.md)).
