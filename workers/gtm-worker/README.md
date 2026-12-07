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

## Проверка
- `npm test` — tsx --test src/gtm.test.ts
- `npm run typecheck` — tsc --noEmit

## Изоляция
- Свои зависимости и lock-файл; общие зависимости запрещены.
- Общение с оркестратором только по HTTP/JSON.
- Падение воркера не роняет систему.
- Статус: генератор реализован (M10); HTTP-сервис — следующий наряд ([ROADMAP](../../docs/ROADMAP.md)).
