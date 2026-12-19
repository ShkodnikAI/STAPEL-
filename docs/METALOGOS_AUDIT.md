# Аудит Metalogos для Стапеля (2026-12-06)

Основание: команда владельца «строить на Металогос там, где возможно; недостающее —
заданием на доработку Metalogos». Репозиторий: https://github.com/ShkodnikAI/Metalogos-
Runtime: release **v0.40.2**, source commit `952eb93bd3d54bf963e9fd8800a94e5f18812d6e`,
бинарь `mlog-linux-x86_64`, SHA256 `f828a286589b9db525b470478e9a1d42a0f4411b588a09277161d6147c45a688`
(сверено с SHA256SUMS релиза). Смоук: `--version` → 0.40.2; `check` leak-примера →
отказ `[SECRET_LEAK]` + `[PII_EGRESS_OUTPUT]`; `run` hello-примера → вывод.

| Возможность | Статус в Metalogos | Evidence | Решение для Стапеля |
|---|---|---|---|
| Язык/VM/flows агентов | ЕСТЬ | `src/interpreter/`, `grammar.pest`, `examples/m1_hello.mlog`; `mlog run` ✓ | Шаги агентов = .mlog flows; оркестратор — тонкий клиент (W05-001+) |
| Статические security-гейты | ЕСТЬ | `mlog check/audit`; отказ SECRET_LEAK/PII_EGRESS воспроизведён | Security-контур = mlog; проектные docs-гейты `.gates/` остаются слоем проекта |
| Маршрутизация моделей | ЕСТЬ | ADR-0048: model-алиас паттерна; `llm { providers, failover: auto, circuit_breaker: N, timeout }` (grammar.pest:15-38); SmartRouter: failover + breaker с half-open recovery (`src/llm.rs:1271-1335`, наряд №4); local-rung + честный отказ LLM_PROVIDER_UNAVAILABLE (tests/naryad_880); retry 3× 1s/2s/4s, 400/401/403/404 fatal в retry-ladder (`src/llm.rs:314-429`) | Переиспользовать НАТИВНО (llm-блок в .mlog, W05-002); retryable-набор {429,403,5xx,timeout} по ТЗ §9 и UI-события — подтвердить прогонами или доработать (**MX-002**, сужен) |
| Сжатие контекста | ЕСТЬ | `ContextStrategy`, `max_context_tokens` (`src/ast.rs:1559,1600`) | Переиспользовать в паттернах; flush/hot-swap-снимок — адаптер Стапеля + **MX-001** |
| Память фактов | ЕСТЬ | `mem_set/mem_get/mem_delete` (KV, SQLite), `memorize` (FTS5+cosine), `session_*` (in-memory) — `src/builtins/memory.rs`, `docs/MEMORY_ROADMAP.md` | Переиспользовать для фактов агентов |
| Память Markdown (CONTEXT.md/MEMORY.md) | НЕТ | провайдер Markdown отсутствует (roadmap: SQLite/Python-память) | **MX-001**; до доработки — адаптер Стапеля пишет Markdown и передаёт срез в контекст паттерна |
| Транспорт MCP/serve | ЕСТЬ | `metalogos-server/src/mcp_server.rs`: stdio/http/sse, allowlist, bearer | Оркестратор и клиент ходят в mlog через MCP/CLI |
| Процесс наряды/волны | ЕСТЬ как governance | коммиты «Naryad №… volna …», `docs/GOVERNANCE.md`, `newcomer-contract.md` | Дисциплина фабрики = процесс Metalogos; runtime DAG-планировщик волн — **MX-003** |
| Песочница/capabilities | ЕСТЬ | `capability.rs`, `grants.rs`, `fs_gate.rs` | Переиспользовать вместо плана Docker-песочницы |
| Web-auth пользователей PWA | ЕСТЬ с 0.42.0 (№1064): `/_auth/register`, `/_auth/login`, `/_auth/logout`; `_mlog_session` HttpOnly + CSRF №125 | `metalogos-server/src/session_auth.rs` | Продуктовый слой Стапеля остаётся своим (обосновано: auth продукта ≠ security агентов); **MX-004** проверен живым прогоном serve (W18-006, 16/16): [research/mlog-serve-session-auth.md](research/mlog-serve-session-auth.md) |
| machine-graph → .mlog | НЕТ | компилятора графа машины в flows нет | **MX-005**; временно генерация .mlog из графа — слой клиента (W05-003) |

## Что переделывается в Стапеле (волна W05_REBASE)
- W05-001: intake runtime (fetch-скрипт с pin SHA256) + `MlogClient` (run/check/audit/version) — DONE.
- W05-002: router/memory/session переводятся на mlog (env-маппинг моделей, контекст паттернов,
  memorize/mem_get); standalone-модули остаются только как адаптеры там, где MX ещё не доработан.
- W05-003: клиентский граф машины генерирует .mlog flows; превью показывает mlog-исполнение.
- Самостоятельные реализации, дублирующие существующее в mlog, удаляются по мере переключения.

## Честные границы аудита
Аудит выполнен по исходникам v0.40.2 + смоуку релизного бинаря; полное поведение SmartRouter
и memory-фаз 4–6 не проверялось прогонами (нет Rust-тулчейна в песочнице). Спорные места
вынесены в MX-задания, а не объявлены «есть/нет» без evidence.
