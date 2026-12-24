# Спек: design-contract — контракт дизайн-вывода

Назначение: нормализация вывода дизайн-движков в канонический
EngineDesignOutput (токены DESIGN_SPECS §1 + карта компонентов), brand guard
палитры и HTTP-сервис; контракт адаптеров внешних движков (W18-005) без
подключения самих движков до решения владельца (ТЗ S5). Источники поведения:
M10-001, W15-002, W18-005.

Требования и сценарии извлечены из существующих тестов (W20-002); ссылки —
`файл :: имя теста`.

### Requirement: design.1 — нормализатор каноничен и brand-guard закрыт
Нормализатор ДОЛЖЕН резолвить цвета движка в 5 токенов палитры DESIGN_SPECS §1
по канонизированному HEX (#RGB → #RRGGBB; не-HEX → null); off-palette цвет
ДОЛЖЕН отклоняться (REJECTED с причиной); карта компонентов ДОЛЖНА
дедуплицироваться и сортироваться, ссылки на неизвестный токен — REJECTED;
неизвестные формы входа — NEEDS_INFO; пустой вывод (только engine) — OK с
пустыми токенами/компонентами.
#### Scenario: off-palette отклоняется brand guard
GIVEN цвет вне палитры DESIGN_SPECS §1
WHEN normalizeDesign
THEN REJECTED с причиной; HEX-цвета палитры — OK с токенами
Тест: `workers/design-worker/src/design.test.ts` :: `палитра: 5 токенов DESIGN_SPECS §1`
Тест: `workers/design-worker/src/design.test.ts` :: `canonicalHex: #RGB → #RRGGBB, регистр, пробелы; не-HEX → null`
Тест: `workers/design-worker/src/design.test.ts` :: `цвета движка резолвятся в токены по HEX, имя цвета не важно`
Тест: `workers/design-worker/src/design.test.ts` :: `brand guard: off-palette цвет → REJECTED с причиной`
Тест: `workers/design-worker/src/design.test.ts` :: `не-HEX и не-строка в colors → REJECTED`
Тест: `workers/design-worker/src/design.test.ts` :: `карта компонентов: дедупликация, сортировка, валидация токенов и пропсов`
Тест: `workers/design-worker/src/design.test.ts` :: `компонент со ссылкой на неизвестный токен → REJECTED`
Тест: `workers/design-worker/src/design.test.ts` :: `NEEDS_INFO: не объект, нет engine, неверные формы colors/components`
Тест: `workers/design-worker/src/design.test.ts` :: `пустой вывод движка (только engine) → OK с пустыми токенами/компонентами`

### Requirement: design.2 — детерминизм
Нормализатор и референсный адаптер ДОЛЖНЫ быть детерминированы: порядок
ключей/компонентов входа не влияет на результат, вход и результат НЕ
мутируются, никакого Date/random.
#### Scenario: одинаковый вход — одинаковый выход
GIVEN два прогона на одном входе с разным порядком ключей
WHEN normalizeDesign / toEngineOutput
THEN результаты побайтово совпадают, вход не изменён
Тест: `workers/design-worker/src/design.test.ts` :: `детерминизм: порядок ключей/компонентов на входе не влияет; вход не мутируется`
Тест: `workers/design-worker/src/adapters.test.ts` :: `референсный адаптер детерминирован: одинаковый вход → одинаковый выход (без Date/random)`

### Requirement: design.3 — HTTP-контракт /normalize
POST /normalize ДОЛЖЕН давать 200 OK (HEX канонизирован) / 422 REJECTED
(brand guard) / 400 NEEDS_INFO (нет engine) / 400 INVALID_JSON; тело > 1 MiB —
413 BODY_TOO_LARGE; неизвестный путь — 404; неверный метод — 405; GET /health —
200 ok.
#### Scenario: коды ошибок детерминированы
GIVEN мусорный JSON / тело > 1 MiB / GET на /normalize
WHEN запрос на design-сервер
THEN 400 INVALID_JSON / 413 BODY_TOO_LARGE / 405
Тест: `workers/design-worker/src/server.test.ts` :: `GET /health → 200 ok`
Тест: `workers/design-worker/src/server.test.ts` :: `POST /normalize: палитра → 200 OK, HEX канонизирован`
Тест: `workers/design-worker/src/server.test.ts` :: `POST /normalize: off-palette → 422 REJECTED (brand guard)`
Тест: `workers/design-worker/src/server.test.ts` :: `POST /normalize: без engine → 400 NEEDS_INFO`
Тест: `workers/design-worker/src/server.test.ts` :: `POST /normalize: невалидный JSON → 400 INVALID_JSON`
Тест: `workers/design-worker/src/server.test.ts` :: `неизвестный путь → 404`
Тест: `workers/design-worker/src/server.test.ts` :: `неверный метод → 405 (GET /normalize, POST /health)`
Тест: `workers/design-worker/src/server.test.ts` :: `тело > 1 MiB → 413 BODY_TOO_LARGE`

### Requirement: design.4 — контракт адаптеров (W18-005)
DesignEngineAdapter ДОЛЖЕН переводить сырой вывод движка в EngineDesignOutput
(id/description/toEngineOutput); реестр ДОЛЖЕН fail-fast отклонять дубликат id
и давать детерминированный ids(); adaptDesign ДОЛЖЕН возвращать OK/REJECTED/
NEEDS_INFO: неизвестный движок — NEEDS_INFO с перечнем реестра, мусорный raw —
NEEDS_INFO (AdapterInputError, ADAPTER_NEEDS_INFO), off-palette в raw —
REJECTED через brand guard нормализатора (design.ts не меняется); референсный
адаптер reference-local — детерминированный генератор на токенах DESIGN_SPECS
§1 без внешних зависимостей; POST /adapt — та же семантика кодов, что
/normalize, с opts.adapters-инъекцией.
#### Scenario: сквозной путь адаптера
GIVEN сырой payload референсного движка / неизвестный engine / off-palette payload
WHEN POST /adapt
THEN 200 OK с токенами палитры и картой компонентов / 400 NEEDS_INFO / 422 REJECTED
Тест: `workers/design-worker/src/adapters.test.ts` :: `контракт DesignEngineAdapter: референсный адаптер — id/description/toEngineOutput`
Тест: `workers/design-worker/src/adapters.test.ts` :: `референсный генератор: палитра DESIGN_SPECS §1 полностью + каркас и секции`
Тест: `workers/design-worker/src/adapters.test.ts` :: `sections по умолчанию 3; невалидные sections/цвета/форма → AdapterInputError (fail-closed)`
Тест: `workers/design-worker/src/adapters.test.ts` :: `adaptDesign OK: референсный вывод нормализуется — токены палитры и карта компонентов`
Тест: `workers/design-worker/src/adapters.test.ts` :: `off-palette цвет проходит сквозь адаптер → REJECTED brand guard нормализатора`
Тест: `workers/design-worker/src/adapters.test.ts` :: `неизвестный движок → NEEDS_INFO с вопросом (внешние адаптеры — после выбора владельца)`
Тест: `workers/design-worker/src/adapters.test.ts` :: `adaptDesign: пустой/не-строковый engine и мусорный raw → NEEDS_INFO (детерминированные вопросы)`
Тест: `workers/design-worker/src/adapters.test.ts` :: `реестр: ids() детерминирован, дубликат id отклоняется при создании`
Тест: `workers/design-worker/src/server.test.ts` :: `POST /adapt: референсный движок → 200 OK, токены палитры и карта компонентов`
Тест: `workers/design-worker/src/server.test.ts` :: `POST /adapt: payload по умолчанию (без sections) → детерминированные 3 секции`
Тест: `workers/design-worker/src/server.test.ts` :: `POST /adapt: неизвестный движок → 400 NEEDS_INFO с именем движка`
Тест: `workers/design-worker/src/server.test.ts` :: `POST /adapt: off-palette в payload → 422 REJECTED (brand guard нормализатора)`
Тест: `workers/design-worker/src/server.test.ts` :: `POST /adapt: мусорный payload и тело не-объект → 400 NEEDS_INFO; невалидный JSON → 400; >1 MiB → 413; GET → 405`

### Requirement: design.5 — внешние движки только после решения владельца
Внешние AI-UI движки НЕ ДОЛЖНЫ подключаться до выбора владельцем первого
движка (ТЗ S5: внешний генератор | внутренний на компонентах Metalogos |
мудборд/референсы); до решения в реестре только reference-local; выбор —
NEEDS_INFO владельца (issue #9).
#### Scenario: реестр без внешних движков
GIVEN текущий реестр адаптеров
WHEN ids()
THEN только reference-local
Тест: `workers/design-worker/src/adapters.test.ts` :: `неизвестный движок → NEEDS_INFO с вопросом (внешние адаптеры — после выбора владельца)`
