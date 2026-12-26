# Разведка: песочница на компонентах Metalogos (W23-001 recon)

Дата: 2026-12-26. Основание: наводка владельца («в Металогос есть возможности
строить песочницы») + вопрос о встроенной локальной песочнице «типа GitHub».
Все пробы — ЖИВЬЁМ на релизном бинаре v0.43.0 (пин intake, SHA256
`365d6d9d…bf30bfad`) и исходниках ShkodnikAI/Metalogos- (sparse-клон v0.43.0).

## Что уже есть в Metalogos (подтверждено)

1. **Файловая песочница-фасад (№475, issue #723)** — `src/fs_gate.rs`: ЕДИНАЯ
   точка входа для всех файловых операций программы, три слоя:
   - sandbox (№131/№252): относительные пути, отказ `..`, symlink-safe
     канонизация (TOCTOU-safe write opens);
   - deny-словарь №455 на чтение И запись (`*.pem`, `*.key`, `id_rsa*`, …)
     с allowlist-«краном» третьего слоя;
   - контейнмент data-каталога serve-роутов: обработчик маршрута трогает
     только `METALOGOS_DATA_DIR` (по умолчанию `./data`, `src/builtins/io.rs`).
   - HARD-deny записи (task 5 №475): `*.mlog`, `.env*`, `metalogos.toml`,
     `.git/**` — отказы ВСЕГДА, allowlist не применяется (целостность образа
     приложения — не политика деплоя).
   - Храповик CI: `clippy.toml` запрещает сырой `std::fs` вне модуля.
2. **Декларация `sandbox` в грамматике** (`grammar.pest` L210–217):
   `sandbox <имя> { allowed: [...], forbidden: [...], timeout: N }` —
   POLICY-декларация (ast.rs `SandboxDecl`); исполнение — на рантайме.
3. **Громкие коды отказов**: `[SANDBOX_VIOLATION]` (ADR-0131, наряд №254 —
   нарушение песочницы отличимо от опечатки), `[SANDBOX_SENSITIVE_PATH]`,
   метки потока данных (№316/№391/№967): private-данные не выходят в
   public-sink без `redact()` — `[PII_EGRESS_OUTPUT]`.
4. **Контейнерная обвязка**: `mlog health` (№511) — HEALTHCHECK контейнера без
   curl; `mlog serve` — HTTP из `mlogserver`-блока с контейнментом data-dir.
5. **Смежные поверхности доверия**: `mlog audit` (ADR-0057, статический
   анализ), `mlog ledger` (ADR-0167, внешняя верификация журнала действий),
   `mlog approve` (ADR-0211, мандат человеческого надзора ВНЕ программы,
   host-owned store), `mlog skill` (MX-006, реестр навыков с provenance и
   approved-only инъекцией), exec-гейт `METALOGOS_ALLOW_EXEC`.

## Живые пробы 2026-12-26 (бинарь 0.43.0, каталог /tmp/mlog-sandbox-probe)

| # | Программа | Ожидание | Факт |
| --- | --- | --- | --- |
| 1 | `write_file("probe_ok.txt", …)` | запись внутри sandbox | OK, файл создан в CWD, rc=0 |
| 2 | `write_file("../escape.txt", …)` | громкий отказ | `error: [SANDBOX_VIOLATION] file I/O sandbox: path traversal ('..') not allowed` |
| 3 | `write_file("app.mlog", …)` | HARD-deny образа | `error: [SANDBOX_SENSITIVE_PATH] … writes to the application image (*.mlog, .env*, metalogos.toml, .git/**) are ALWAYS refused` |
| 4 | `read_file("secret.pem")` → print в public-выход | блокировка метки | `error: Category A security invariant violated: [PII_EGRESS_OUTPUT] … redact() … sanctioned downward move` |

## Вывод для продукта (контур «песочница STAPEL»)

- **Изолированное исполнение кода проекта** (L3 sandbox-worker, сейчас
  скелет) можно строить НЕ на самописном Docker-обёрточном слое, а на
  компонентах Metalogos: `.mlog`-программа-обёртка с `sandbox`-политикой +
  `METALOGOS_DATA_DIR` на проект + `mlog serve` для превью + `mlog health`
  для healthcheck + `mlog audit` как предисполнительный гейт. Это тот же
  паттерн, что W21-001 (дизайн-движок): внутренний движок на компонентах
  Metalogos вместо внешнего сервиса.
- **Локальный «GitHub»**: дублировать git-хостинг (PR/issues/CI) локально —
  scope creep за границы V1 (внешний GitHub остаётся системой записи).
  Полезный минимум — git-слой в компаньоне/песочнице: bare-репозиторий на
  проект в рабочей папке (`D:\AI_projectS\`), история/чекауты офлайн, опора
  verified-checkpoint (W14-001) и BASELINE для M11. Обратите внимание:
  `.git/**` уже в HARD-deny записи Metalogos — исполняемый код проекта НЕ
  может испортить историю; git-операции делает хозяин (компаньон/оркестратор),
  а не программа. Это ровно та граница, которая нужна по Уставу («история
  принадлежит пользователю»).
- Ограничение честности: пробы — файловый контур песочницы. Сетевой контур
  (`http_download`, serve-роуты) и Docker-уровень в песочнице агента не
  проверялись (нет Docker — limitations #11); проверка — в W18-002 на машине
  владельца.
