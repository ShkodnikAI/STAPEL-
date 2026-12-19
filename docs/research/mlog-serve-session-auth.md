# MX-004: живой HTTP-прогон `mlog serve` с `session_auth` (v0.42.0)

Дата: 2026-12-19. Наряд: W18-006 (issue #10). Закрывает limitations #29(б):
ранее MX-004 был проверен только чтением исходников тега v0.42.0
(«ПРИНЯТО ЧАСТИЧНО (без прогона)»). Вердикт этого прогона: **ПРОВЕРЕНО ПРОГОНОМ,
16/16 совпадений с эталоном** (REFERENCE §«Session auth» + контракт-тест
upstream `metalogos-server/tests/naryad_1064_session_auth.rs`).

## 1. Окружение [факт]

| Параметр | Значение |
|---|---|
| Бинарь | `mlog-linux-x86_64`, tag v0.42.0 (source commit 4b1eadbde89b, 2026-12-11) |
| Intake | `scripts/fetch-mlog.sh` (пин W16-001): SHA256 `9fba6295e7c12aae3c8c8c5dac2d3f68131c6af0e301f8c9718954d4245e9806` — listed и actual совпали |
| Запуск | `mlog --version` → `mlog mlog 0.42.0, grammar rev: 1`; предупреждение загрузчика `weak version GLIBC_2.39 not found` (glibc песочницы 2.36) — НЕ блокирует: все команды отработали (тот же факт, что в W18-000) |
| Сервер | `mlog serve <probe.mlog>`, backend `vm` (ADR-0171), listening 127.0.0.1:8090 |
| HTTP-клиент | node fetch (curl в песочнице нет); `mlog health URL` не использован — он трактует аргумент как точный URL и для голой базы возвращает 404 [факт прогона] |

Программа-зонд (форма — копия `SOURCE` из контракт-теста №1064):

```text
mlogserver {
  port: 8090
  session_auth: "true"
  middleware: [csrf, session, rate_limit]
  route "/public" method=GET { return "public-area" }
  route "/admin-only" method=GET requires=[admin] { return "secret-area" }
}
```

Ключевые строки стартового лога [факт]: `strict-by-default (Naryad #457)`;
`route exec: denied` / `route env: denied` (без METALOGOS_SERVE_ALLOW_*);
`LLM UNCONFIGURED` (№898, /health x-llm-mode: unconfigured);
`[WARN] METALOGOS_HMAC_KEY env var not set — generating random key; sessions
will not survive restart`; `rate limit: 100 req/min per client (№263)`;
`CSRF token cleanup active (60s interval, 15-min TTL)`.

## 2. Матрица прогона: 16/16 [факт]

Воспроизведение: `MLOG_BIN=<путь> bash scripts/mlog-serve-check.sh [PORT]`
(выход 0 — вся матрица совпала; 1 — расхождение или сервер не поднялся).
Прогон 2026-12-19, порт 8090 — все строки OK:

| # | Проверка | Эталон | Факт |
|---|---|---|---|
| 1 | GET /public без сессии | 200 `public-area` | 200 |
| 2 | GET выдаёт `_mlog_csrf` (JS-readable, без HttpOnly — №125) | cookie выдан | выдан |
| 3 | GET /admin-only (`requires=[admin]`) без сессии | 401 | 401 |
| 4 | POST /_auth/login без CSRF-пары | 403 | 403 |
| 5 | POST /_auth/register без CSRF-пары | 403 | 403 |
| 6 | POST /_auth/register (пара, `roles:[admin]`) | 201 | 201 |
| 7 | POST /_auth/register дубль имени | 409 | 409 |
| 8 | POST /_auth/login неверный пароль | 401 | 401 |
| 9 | POST /_auth/login неизвестный пользователь | 401, тело идентично #8 (нет перечисления пользователей) | 401, тела идентичны |
| 10 | POST /_auth/login верный пароль | 200 | 200 |
| 11 | Set-Cookie сессии | `_mlog_session=…; HttpOnly; Secure; SameSite=Strict; Path=/; Max-Age=86400` | совпало |
| 12 | GET /admin-only с сессией (роль прошла через login) | 200 `secret-area` | 200 |
| 13 | GET с сессией выдаёт session-bound `_mlog_csrf` (№262) | новый токен ≠ исходного | выдан |
| 14 | POST /_auth/logout с НЕсвязанным CSRF-токеном | 403 (binding mismatch №262) | 403 |
| 15 | POST /_auth/logout со связанной парой | 200 + очистка `Max-Age=0` | 200, очистка cookie: true |
| 16 | GET /admin-only тем же cookie после logout | 401 (сессия убита серверно) | 401 |

## 3. Что НЕ проверено (честно)

- Персистентность пользователей/сессий между перезапусками: старт-лог прямо
  предупреждает — без `METALOGOS_HMAC_KEY` ключ случайный, «sessions will not
  survive restart»; upstream-ограничения LIM-SAUTH-1..3 (in-memory store,
  open registration, Secure-flag transport assumption) прогоном не опровергались
  и не подтверждались — перезапуск сервера в матрицу не входил.
- Форма argon2id-хеша в хранилище (REFERENCE декларирует PHC) — хранилище не читалось.
- Валидации порога пароля (8+), charset/длины username, потолка 10 000 пользователей —
  отдельными запросами не probing'овались (в матрицу №1064 не входят).
- Rate limit 100 req/min — не нагружался (лог факт подтверждает, поведение — нет).
- Boot-guard зарезервированного префикса (программный роут под `/_auth/` при
  включённой опции → отказ старта) — не запускался.
- Cookie несёт флаг `Secure`, прогон шёл по http://127.0.0.1 — для raw-клиента
  флаг не блокирующий; браузер по http такую cookie не принял бы (транспортное
  допущение LIM-SAUTH-3 — раскрыто, не проверялось).

## 4. Следствия для STAPEL

- MX-004 в [METALOGOS_EXTENSIONS.md](../METALOGOS_EXTENSIONS.md): статус
  «ПРИНЯТО ЧАСТИЧНО (без прогона)» → «ПРОВЕРЕНО ПРОГОНОМ»; последний пункт
  «проверено чтением» в сверке MX-001…006 закрыт.
- Продуктовый auth Стапеля (`orchestrator/src/auth`, W17-001/W18-003/W18-004)
  остаётся своим слоем — решение владельца подтверждено нарядом; интеграция
  mlog session_auth в продуктовый auth в объём не входила.
- Практический вывод для будущего compose-деплоя (W18-002, заблокирован):
  `METALOGOS_HMAC_KEY` обязателен для стабильных сессий serve-поверхности;
  `mlog health` требует ПОЛНЫЙ URL (включая путь) — для контейнерного
  HEALTHCHECK это `http://localhost:8080/health`.

Связи: [METALOGOS_AUDIT.md](../METALOGOS_AUDIT.md) · [limitations.md](../limitations.md) #29(б) ·
скрипт [mlog-serve-check.sh](../../scripts/mlog-serve-check.sh) · intake [fetch-mlog.sh](../../scripts/fetch-mlog.sh)
