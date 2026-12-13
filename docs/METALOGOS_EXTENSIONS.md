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

Сверка 2026-12-13 (наряд W16-004): владелец закрыл MX-001…MX-006 в Metalogos,
поднят пин intake на **v0.42.0** (source commit `4b1eadbde89b`, SHA256 бинаря
`9fba6295e7c12aae3c8c8c5dac2d3f68131c6af0e301f8c9718954d4245e9806`, проверена
`SHA256SUMS` и фактическим хешем загрузки). Каждая строка ниже проверена **живым
 прогоном** binary 0.42.0 в песочнице, а не только по CHANGELOG Metalogos.

| MX | наряд mlog | статус | чем проверено (прогон 2026-12-13) |
|---|---|---|---|
| MX-001 | №1061 (0.41.0) | ВЫПОЛНЕНО | `mlog run examples/md_context_roundtrip.mlog` → `[][stapel context body]`; свой прогон: вторая секция добавлена, соседняя цела, `md_journal_append` даёт append-only `MEMORY.md`, `md_flush` отработал |
| MX-002 | №1062 (0.42.0) | ВЫПОЛНЕНО | `llm_failover_events()` исполняется (`count=0` на холостом кольце); в `src/llm.rs` — `is_forbidden` (403 больше не fatal), REFERENCE §6 держит строку события; контракт-тест `tests/naryad_1062_failover_semantics.rs` (9) |
| MX-003 | №1063 (0.42.0) | ВЫПОЛНЕНО | `mlog wave plan/report` поверх carrier-файла: цикл → `[WAVE_CYCLE] a -> b -> a`; три `fail` → `paused (ATTEMPTS_EXHAUSTED)` + эскалация (rc=3); attempt по paused → `[WAVE_ATTEMPT]`; `resume` без изменения потолка → тот же отказ; отчёт — Markdown |
| MX-004 | №1064 (0.42.0) | ПРИНЯТО ЧАСТИЧНО (без прогона) | проверено чтением исходников тега v0.42.0: `metalogos-server/src/session_auth.rs` + роуты `/_auth/register|login|logout`, опция `session_auth` в `src/ast.rs`, REFERENCE (абзац «Session auth»). HTTP-прогон `mlog serve` с включённой опцией НЕ выполнялся — сервер не поднимали; продуктовый auth Стапеля (`orchestrator/src/auth`) остаётся своим слоем, как и решал владелец |
| MX-005 | №1065 (0.41.0) | **ВЫПОЛНЕНО ЧАСТИЧНО — расхождение схемы** | `mlog graph compile|parse` работает и обратим на документе ADR-0236 §2.2 (5 узлов → `mlog check` OK, round-trip id сохранены), НО наш `docs/machine-graph.json` отвергается: `[GRAPH_VERSION]` и иные поля узлов. См. MX-007 |
| MX-006 | №1067 (0.42.0) | ВЫПОЛНЕНО | `mlog skill add/find/approve/list/rm`: pack Стапеля регистрируется как `find-skills` (после W16-003), provenance + sha256, статус `pending`; `skill_read` до аппрува → `[SKILL_NOT_APPROVED]`, после `skill approve --actor` → контент |

## MX-007 — Свести схему холста и ADR-0236 (P1) [ЧЕЛОВЕК]

**Что:** ADR-0236 §2.2 задаёт свою `machine-graph-v1` (`version: "machine-graph-v1"`,
узлы `kind: source|pattern|output` с обязательным `body`, рёбра `from`/`to`, одна
линейная цепочка, терминалы канонические), а холст Стапеля (`client/src/schemas/machine-graph-v1.json`,
W02-001/W05-003) — `version: "1.0.0"`, узлы `type` из девяти ролей с `position`/`data.config`,
рёбра `id`/`source`/`target`, граф ветвящийся. Проверено прогоном 0.42.0 на нашем
`docs/machine-graph.json`: `[GRAPH_VERSION]`, а id `node-initializer` не является
идентификатором `.mlog` (`[GRAPH_ID]`).
**Зачем:** без сведения MX-005 непригоден для реальных машин холста: экспорт работает
только на подмножестве, которого у нас нет.
**Что решает владелец (A/B/C):** A — мигрировать холст на схему mlog; B — расширить
Metalogos под canvas-схему (ветвления, нелинейные flow, `input_type ≠ String`);
C — односторонний маппер в Стапеле с явной потерей ветвлений. ADR прямо запрещает
молчаливое расширение схемы, поэтому код не пишется до решения (наряд W16-005 NEEDS_INFO).

**Решение владельца (2026-12-13, чат; зафиксировано W17-004): вариант B** —
«Металогос расширен». Сверка fail-closed на 2026-12-13 расширения в публичном
репозитории НЕ нашла: последний релиз v0.42.0 (2026-12-11); поиск issues по
«MX-007» — 0 совпадений, по «graph»/«canvas»/«ADR-0236» — только закрытые
№1065/№2215 (тот самый MX-005 по схеме ADR-0236 §2.2); коммиты main после тега —
N1 niche specs C1–C9 (docs) и version bump 0.42.1 без релиза. W16-005 остаётся
NEEDS_INFO до релиза с расширением; схема, граф-экземпляр и экспорт Стапеля не
изменяются. Приёмка закрытия: релизный intake по SHA256 + зелёный round-trip
`mlog graph compile|parse` на нашем `docs/machine-graph.json` без изменений холста.

## MX-008 — Уточнить тип `evidence` в ADR-0235 §2.2 (P3)

**Что:** в схеме билета `evidence` — список строк, а событие попытки принимает
`evidence` только строкой: `{"outcome":"ok","evidence":["a","b"]}` отвергается как
`[WAVE_CONTRACT] invalid type: sequence, expected a string`. Проверено прогоном 0.42.0.
**Зачем:** ADR-0235 §2.2 описывает попытку как `{ticket, outcome, cost?, evidence?, …}`
без уточнения типа — это ловушка для вызывающей стороны (мы зафиксировали её тестом
`асимметрия evidence` в `orchestrator/src/waves/mlog-wave.test.ts`).
**Просьба:** либо документировать тип строки, либо принимать оба варианта. Стапель
уже подстраховался: `AttemptEvent.evidence?: string`.

## Что осталось адаптерами (после W16)

- `orchestrator/src/memory/markdown.ts` — остаётся: у Стапеля память правится из L2 (TS),
  а не из `.mlog`-программы; нативные builtin'ы MX-001 подключаются на шаге агента
  (`orchestrator/src/mlog/agent.ts`), не вместо него.
- `orchestrator/src/router/*` — остаётся частично: выбор провайдера и бюджет живут в L2;
  события failover MX-002 читаются из кольца mlog (`llm_failover_events`), UI-фид не подключён.
- `orchestrator/src/waves/planner.ts` + `report.ts` — остаются фолбэком без `MLOG_BIN`;
  нативный путь — `orchestrator/src/waves/mlog-wave.ts` (проектор ticket-v1 → ADR-0235).
- `client/src/canvas/mlog-export.ts` — остаётся (и упирается в MX-007).
- `orchestrator/src/skills/registry.ts` — остаётся нашим индеком (`_index.json`), но
  формат фронтматтера теперь совместим с реестром mlog (W16-003).

---
Навигация: [Устав](PROJECT_CHARTER.md) · [Дизайн](DESIGN_SPECS.md) · [План](ROADMAP.md) ·
[Состояние](CONTEXT.md) · [Ограничения](limitations.md) · [Приёмка](ADDENDUM_01_INTAKE.md) ·
[ТЗ](../PROJECT_BRIEF.md)
