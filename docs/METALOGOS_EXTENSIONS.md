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

## MX-002 — Retryable-набор ТЗ §9 и UI-события failover (P1, сужен после исправления аудита)
**Что:** (а) подтвердить прогонами или доработать: failover переходит к следующему
провайдеру на {429, 403, 5xx, timeout} по ТЗ Стапеля §9 (retry-ladder сейчас считает
403 fatal — `src/llm.rs:317,425`; поведение failover-петли на 403 не проверено прогонами);
(б) события `fallback_used / provider_unavailable / provider_recovered` наружу (MCP/CLI)
для UI-уведомлений (decision_trace.rs есть — проверить экспозицию).
**Зачем:** цепочка + circuit breaker УЖЕ ЕСТЬ нативно (llm-блок, SmartRouter, наряд №4,
tests/naryad_880_failover_coverage.rs) — первая версия аудита ошибочно объявила их
отсутствующими; исправлено в W05-002. Остаются только непроверенные/недостающие части.
**Приёмка:** контракт-тесты failover на 403/503/timeout по семантике
`orchestrator/src/router/router.test.ts`; события видны MCP-клиенту.
**Временный адаптер Стапеля:** `orchestrator/src/router/*` — только до подтверждения/доработки.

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

## MX-006 — Нативная поддержка скиллов (P1)
**Что:** реестр скиллов и инъекция SKILL.md-инструкций в контекст learnable-паттерна на
стороне Metalogos: `mlog skill add/find/approve`, provenance-хранилище, статусы утверждения.
**Зачем:** экосистема открытых скиллов (skills.sh / agenticskills.io) растёт; Стапелю нужен
механизм расширения способностей агента mid-task, а в mlog его нет.
**Приёмка:** CLI/MCP `skill_find/skill_install`; install пишет provenance (repo/commit/sha256)
и pending-статус; контекст агента включает только approved-скиллы; контракт-тест на mlog.
**Временный адаптер Стапеля:** orchestrator/src/skills (W10-001/002), инструкции injected
через contextMarkdown learnable-паттерна (W05-002).

## Статусы
Все задания ОТКРЫТЫ (2026-12-06), исполнитель — владелец Metalogos. Стапель до доработки
использует временные адаптеры, помеченные в аудите; после доработки адаптеры удаляются
и переключаются на mlog (наряды волны W05+).
