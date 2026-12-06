# METALOGOS_EXTENSIONS — задания владельцу на доработку Metalogos

Правило ТЗ (строка 222): недостающий функционал не обходится костылём в Стапеле —
он фиксируется здесь как задание, и владелец дорабатывает Metalogos до нужных
функций и паттернов. Аудит-основание: [METALOGOS_AUDIT.md](METALOGOS_AUDIT.md).
Каждое задание: что добавить, контракт приёмки, evidence отсутствия.

## MX-001 — Провайдер памяти Markdown (P0)
**Что:** first-class провайдер памяти Markdown: чтение/запись секций `CONTEXT.md`,
append-only `MEMORY.md`, атомарная запись (tmp+rename+fsync), `flush()` перед сжатием.
**Зачем:** ТЗ Стапеля требует Markdown-память (CONTEXT.md/MEMORY.md) как источник правды
для модели; в mlog память = SQLite KV/FTS + session HashMap (`src/builtins/memory.rs`,
`docs/MEMORY_ROADMAP.md`) — Markdown-провайдера нет.
**Приёмка:** builtin'ы `md_context_read/md_context_write/md_journal_append/md_flush`;
контракт-тесты: round-trip секций, сохранность соседних секций, append-only порядок,
fsync до сжатия; пример pattern'а, читающего CONTEXT.md в контекст learnable-паттерна.
**Временный адаптер Стапеля:** `orchestrator/src/memory/markdown.ts` (до доработки).

## MX-002 — Цепочка провайдеров + circuit breaker по ТЗ §9 (P0)
**Что:** fallback-цепочка провайдеров с retryable-набором {429, 403, 5xx, timeout},
circuit breaker на провайдера (порог провалов → open → cooldown → half-open),
события `fallback_used / provider_unavailable / provider_recovered` наружу (MCP/CLI).
**Зачем:** в mlog retry-ladder трактует 403 как fatal (`src/llm.rs:317,425`), SmartRouter
покрывает local fallback (ADR-0208), но цепочки удалённых провайдеров с breaker и
событиями для UI нет; ТЗ Стапеля §9 требует именно её (боль B1).
**Приёмка:** контракт-тесты по семантике `orchestrator/src/router/router.test.ts`
(7 кейсов: manual/priority/403/503/timeout/400-стоп/breaker/cooldown/exhausted);
события доступны MCP-клиенту.
**Временный адаптер Стапеля:** `orchestrator/src/router/*` (до доработки).

## MX-003 — Runtime-API волн и нарядов (DAG + анти-героизм) (P1)
**Что:** runtime-планировщик: `wave_plan(tickets with requires)` → порядок/запрет
параллелизма до отдельного решения; лимиты попыток/бюджета на наряд → пауза+эскалация;
`wave_report` (статусы, evidence, отчёт волны).
**Зачем:** процесс наряды/волны в Metalogos есть как governance (коммиты, GOVERNANCE.md),
но runtime-API планировщика нет; ТЗ Стапеля §волны требует DAG и анти-героизм в runtime.
**Приёмка:** MCP/CLI-инструменты wave_plan/wave_report; контракт-тесты DAG (цикл → отказ,
requires не выполнены → блок), лимит попыток → пауза; отчёт волны в Markdown.
**Временный адаптер Стапеля:** планировщик W05-002/M5 (до доработки).

## MX-004 — Session-auth для serve/PWA (P2, опционально)
**Что:** пользователей/сессии для `mlog serve` (регистрация, scrypt-хеши, HttpOnly-cookie).
**Зачем:** сейчас только bearer для MCP (`mcp_server.rs`); продуктовый web-auth Стапеля
остаётся слоем продукта, но может жить в Metalogos как общий компонент.
**Приёмка:** контракт-тесты по семантике `orchestrator/src/auth/auth.test.ts` (8 кейсов).
**Решение владельца:** брать в Metalogos или оставить продуктовый слой Стапеля.

## MX-005 — Компилятор machine-graph-v1 → .mlog flows (P1)
**Что:** экспорт графа машины (схема `machine-graph-v1`) в .mlog: узлы → patterns/flows,
рёбра → поток данных; `mlog check` сгенерированного кода зелёный.
**Зачем:** холст Стапеля собирает машину визуально; исполнения графа в mlog нет.
**Приёмка:** CLI/MCP `graph_compile`; контракт-тест: граф из 5 узлов → flows компилируются
и check зелёный; round-trip graph→mlog→graph сохраняет id узлов.
**Временный адаптер Стапеля:** генерация .mlog в клиенте (W05-003).

## Статусы
Все задания ОТКРЫТЫ (2026-12-06), исполнитель — владелец Metalogos. Стапель до доработки
использует временные адаптеры, помеченные в аудите; после доработки адаптеры удаляются
и переключаются на mlog (наряды волны W05+).
