# Спек: auth — аутентификация и персистентность

Назначение: серверная аутентификация Stapel — регистрация/вход по email+пароль,
серверные сессии на HttpOnly-cookie, персистентность пользователей и сессий в
JSON-файлах. Источники поведения: W17-001, W18-003, W19-008. Клиент — не
граница безопасности: истина о сессии только на сервере.

Требования и сценарии извлечены из существующих тестов (W20-002); ссылки —
`файл :: имя теста`.

### Requirement: auth.1 — пароли только в виде scrypt-хеша
Пароль ДОЛЖЕН храниться только в виде scrypt-хеша формата
`scrypt$N$r$p$salt$hash`; plaintext пароль НЕ ДОЛЖЕН попадать ни в память
хранилища, ни на диск, ни в сообщения об ошибках.
#### Scenario: формат и верификация хеша
GIVEN корректный пароль
WHEN хеш создаётся и проверяется
THEN формат `scrypt$...`, верификация верного пароля — true
Тест: `orchestrator/src/auth/auth.test.ts` :: `хеш scrypt: формат и верификация`
#### Scenario: plaintext не утекает
GIVEN неверный пароль при verify и повторная регистрация
WHEN возвращается ошибка
THEN результат null / DUPLICATE_REGISTRATION, сообщения без plaintext
Тест: `orchestrator/src/auth/auth.test.ts` :: `негатив: неверный пароль → null, без утечки plaintext`
Тест: `orchestrator/src/auth/auth.test.ts` :: `негатив: повторная регистрация → DUPLICATE_REGISTRATION, сообщение без plaintext`
Тест: `orchestrator/src/auth/persist.test.ts` :: `пароли на диск не попадают: в файле только scrypt-хеш`

### Requirement: auth.2 — регистрация уникальна и fail-closed
Повторная регистрация того же email ДОЛЖНА отклоняться
(DUPLICATE_REGISTRATION); хранилище НЕ ДОЛЖНО загружать записи с дубликатом
email, ненормализованным email или паролем не в форме scrypt.
#### Scenario: дубликаты и форма записей отклоняются
GIVEN файл пользователей с дубликатом email / ненормализованным email / не-scrypt hash
WHEN хранилище загружается
THEN PERSIST_LOAD_FAILED или отказ парсера (fail-closed)
Тест: `orchestrator/src/auth/persist.test.ts` :: `parseUserRecords: дубликат email и ненормализованный email отклоняются`
Тест: `orchestrator/src/auth/persist.test.ts` :: `fail-closed: запись неверной формы (hash не scrypt) → PERSIST_LOAD_FAILED`
Тест: `orchestrator/src/auth/auth.test.ts` :: `негатив: повторная регистрация → DUPLICATE_REGISTRATION, сообщение без plaintext`

### Requirement: auth.3 — вход по email+пароль
Вход ДОЛЖЕН создавать серверную сессию только при точном совпадении пароля;
неизвестный email и неверный пароль ДОЛЖНЫ давать одинаковый по смыслу отказ
без раскрытия причины (401 для HTTP).
#### Scenario: отказ без исключений и утечек
GIVEN неизвестный email или неверный пароль
WHEN выполняется вход
THEN null / 401 INVALID_CREDENTIALS, исключений нет
Тест: `orchestrator/src/auth/auth.test.ts` :: `неизвестный email → null (без исключения)`
Тест: `orchestrator/src/auth/auth.test.ts` :: `негатив: неверный пароль → null, без утечки plaintext`
Тест: `orchestrator/src/auth/server.test.ts` :: `POST /auth/login: верный пароль → 200 + cookie; неверный → 401`

### Requirement: auth.4 — сессии серверные, cookie HttpOnly
Сессия ДОЛЖНА жить только на сервере; cookie `stapel_sid` ДОЛЖЕН быть
HttpOnly + SameSite=Lax (Secure при secureCookies); GET /auth/me без/с
просроченной cookie — 401; logout ДОЛЖЕН инвалилидировать сессию серверно и
быть идемпотентным; invalidateAllForUser ДОЛЖЕН убирать все сессии пользователя.
#### Scenario: жизненный цикл сессии
GIVEN зарегистрированный пользователь
WHEN create → get → logout → get
THEN сессия действительна до logout, после — недействительна
Тест: `orchestrator/src/auth/auth.test.ts` :: `сессия: create/get, logout инвалидирует на сервере`
Тест: `orchestrator/src/auth/auth.test.ts` :: `cookie: HttpOnly + SameSite, parse roundtrip, clear Max-Age=0`
Тест: `orchestrator/src/auth/auth.test.ts` :: `invalidateAllForUser убирает все сессии пользователя`
Тест: `orchestrator/src/auth/server.test.ts` :: `logout: идемпотентный 200, серверная инвалидация, me → 401`
#### Scenario: просрочка и отсутствие сессии
GIVEN просроченная или отсутствующая cookie
WHEN GET /auth/me
THEN 401
Тест: `orchestrator/src/auth/auth.test.ts` :: `просроченная сессия недействительна`
Тест: `orchestrator/src/auth/server.test.ts` :: `GET /auth/me: с cookie → 200 {id,email}; без cookie → 401`
Тест: `orchestrator/src/auth/server.test.ts` :: `просроченная сессия: me → 401 (без клика cookie)`

### Requirement: auth.5 — персистентность атомарна и fail-closed
Пользователи и сессии ДОЛЖНЫ переживать перезапуск (JSON-файл, путь
переопределяется STAPEL_AUTH_DIR); запись ДОЛЖНА быть атомарной
(tmp+fsync+rename, без .tmp-мусора, каталог создаётся); повреждённый файл или
запись неверной формы ДОЛЖНЫ давать PERSIST_LOAD_FAILED, а не молчаливый
сброс; просроченные сессии ДОЛЖНЫ отбрасываться при загрузке.
#### Scenario: round-trip и повреждение
GIVEN сохранённые пользователи/сессии, затем повреждённый JSON
WHEN хранилище перезапускается
THEN round-trip восстанавливает записи; повреждение → PERSIST_LOAD_FAILED с путём
Тест: `orchestrator/src/auth/persist.test.ts` :: `нет файла → пустое хранилище, регистрация создаёт файл`
Тест: `orchestrator/src/auth/persist.test.ts` :: `round-trip: пользователи переживают перезапуск хранилища`
Тест: `orchestrator/src/auth/persist.test.ts` :: `fail-closed: повреждённый JSON → PERSIST_LOAD_FAILED с путём`
Тест: `orchestrator/src/auth/persist.test.ts` :: `сессии: round-trip, invalidate персистентен`
Тест: `orchestrator/src/auth/persist.test.ts` :: `просроченные сессии отбрасываются при загрузке, файл перезаписывается`
Тест: `orchestrator/src/auth/persist.test.ts` :: `атомарность: после save не остаётся .tmp, вложенный каталог создаётся`
Тест: `orchestrator/src/auth/persist.test.ts` :: `parseSessionRecords: неверные поля и дубликат id отклоняются`

### Requirement: auth.6 — межпроцессная свежесть сессий
Постоянное хранилище сессий ДОЛЖНО перечитывать файл на get() (cross-process
источник истины, W19-008); при crossProcess:false ДОЛЖНО сохраняться прежнее
поведение без перечитывания; get() просроченной сессии синхронизирует файл.
#### Scenario: два процесса над одним файлом
GIVEN auth- и feed-процессы над общим файлом сессий
WHEN первый создаёт/инвалидирует сессию, второй читает
THEN второй видит create и invalidate (401 после logout из другого процесса)
Тест: `orchestrator/src/auth/persist.test.ts` :: `W19-008: cross-process свежесть сессий — второй store видит create и invalidate первого`
Тест: `orchestrator/src/auth/persist.test.ts` :: `W19-008: crossProcess:false — прежнее поведение без перечитывания`
Тест: `orchestrator/src/auth/persist.test.ts` :: `get() просроченной сессии синхронизирует файл (onChange)`

### Requirement: auth.7 — валидация ввода и HTTP-контракт
Правила ввода (email, пароль ≥ 8) ДОЛЖНЫ совпадать на сервере и в AuthGate;
невалидный JSON → 400 INVALID_JSON; тело > 1 MiB → 413; неизвестный путь → 404,
неверный метод → 405; слабый ввод → 400 INVALID_INPUT с перечнем полей;
GET /health → 200 {status, service}.
#### Scenario: детерминированные коды ошибок HTTP
GIVEN мусорный JSON / тело > 1 MiB / неизвестный путь / неверный метод
WHEN запрос приходит на auth-сервер
THEN 400 / 413 / 404 / 405 соответственно
Тест: `orchestrator/src/auth/server.test.ts` :: `validateCredentialsInput: правила совпадают с AuthGate (email + ≥8)`
Тест: `orchestrator/src/auth/server.test.ts` :: `невалидный JSON → 400 INVALID_JSON; тело > 1 MiB → 413`
Тест: `orchestrator/src/auth/server.test.ts` :: `404 неизвестный путь; 405 неверный метод`
Тест: `orchestrator/src/auth/server.test.ts` :: `негатив: слабый ввод → 400 INVALID_INPUT с полями`
Тест: `orchestrator/src/auth/server.test.ts` :: `GET /health → 200 {status, service}`
Тест: `orchestrator/src/auth/server.test.ts` :: `secureCookies: флаг Secure в cookie`
Тест: `orchestrator/src/auth/server.test.ts` :: `POST /auth/register → 201 + cookie HttpOnly SameSite=Lax`
