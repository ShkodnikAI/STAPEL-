# Каталог машинных кодов gate-runner

Конвенция W20-003 (рекомендация R3 [openspec-recon](research/openspec-recon.md),
решение владельца в issue #20). Коды — стабильный машинный контракт исходов
гейтов и вердикта прогона для `agent_report`, CI (W19-001) и LLM-ревью (W19-002).
Реализация: `orchestrator/src/gate-runner/codes.ts`; спек поведения —
[docs/specs/gates/spec.md](specs/gates/spec.md) (Requirement gates.7).

## Формат кода гейта

`<gate_id>_<outcome>` — идентификатор гейта из `.gates/manifest.yaml` плюс
исход из закрытого каталога. Код выводит сам runner (поле `GateResult.code`,
строка `code=…` в CLI) — вывод и семантика самих гейтов не менялись (аддитивно,
ТЗ §17.2). Коды детерминированы: ни Date, ни random, ни чтения окружения.

## Каталог исходов

| Исход | Код (пример) | Семантика | Честные гарантии и границы |
| --- | --- | --- | --- |
| ok | `04_ai_review_ok` | exit 0, маркера SKIP в stdout нет | ok не гарантирует отсутствия предупреждений в stdout; WARNING-гейт (07) при находках даёт `…_fail`, вердикт не блокирует |
| fail | `03_unit_tests_fail` | exit ≠ 0 | включает «скрипт не найден» интерпретатором (типовой exit 127) — evidence обязан быть в stderr |
| timeout | `02_lint_timeout` | runner убил процесс по таймауту (SIGKILL) | приоритетный исход: даже при exit 0 в момент убийства; частичный stdout может быть пуст |
| spawn_error | `01_syntax_check_spawn_error` | запуск процесса не состоялся, exit-кода нет (таймаута не было) | НЕ гарантирует, что скрипт не запускался: различие «ошибка spawn / сигнал» runner не фиксирует; скрипт-файл, отсутствующий при работающем интерпретаторе, — это `…_fail` (127), не spawn_error |
| skip | `04_ai_review_skip` | exit 0 И явный маркер SKIP в stdout | конвенция W16: SKIP обязан быть явным, с причиной; skip — не успешная проверка |

## Коды вердикта и exit-контракт CLI

| Код | Семантика |
| --- | --- |
| `gates_verdict_pass` | ни один BLOCKING-гейт не упал и не превысил таймаут; runner exit 0 |
| `gates_verdict_failed` | есть BLOCKING-провал или таймаут; runner exit 1 |

WARNING-находки (07_formatting) на вердикт не влияют (ТЗ §8, gates.2 спека).

## Инварианты

1. Поле `GateResult.code` опционально: литералы GateResult в старых тестах
   валидны; runGate проставляет код всегда (оба пути завершения — close и error).
2. `skip` распознаётся словом SKIP целиком (`\bSKIP\b`) в stdout при exit 0 —
   `skipped=0`, `SKIP_NOT_A_MARKER` не дают ложного skip.
3. Приоритет исходов: timeout > spawn_error > fail > (skip | ok).

## Инвентарь смежных fail-closed кодов системы (чтение, W20-003)

Коды других подсистем runner не меняет; приведены для единого словаря агента.

| Код | Где | Смысл |
| --- | --- | --- |
| `SCHEMA_VALIDATION_FAILED` | packages/validator/src/validator.ts | наряд/граф не прошли ticket-v1 / machine-graph-v1 |
| `PERSIST_LOAD_FAILED` | orchestrator/src/auth/persist.ts | повреждённые/чужие формы записей auth-хранилища |
| `DUPLICATE_REGISTRATION` | orchestrator/src/auth/users.ts | повторная регистрация email |
| `FEED_INVALID_INPUT` / `FEED_SESSION_NOT_FOUND` / `FEED_READ_NOT_UNREAD` | orchestrator/src/sessions/feed.ts | мусорный upsert / неизвестная сессия / повторный read |
| `FEED_PERSIST_LOAD_FAILED` / `FEED_PERSIST_SAVE_FAILED` | orchestrator/src/sessions/persist.ts | повреждённый/незаписываемый файл фида пользователя |
| `REVIEW_BASE_LOAD_FAILED` | orchestrator/src/gate-runner/review-base.ts | битая review-база гейта 04 (fail-closed загрузка) |
| `CHECKPOINT_VERIFY_FAILED` | orchestrator/src/memory/hot-swap.ts | провал verify при verifiedSwap (W14-001/W19-005) |
| `ROUTER_EXHAUSTED` / `MANUAL_MAPPING_MISSING` | orchestrator/src/router/types.ts | цепочка провайдеров исчерпана / нет ручного маппинга модели |
| `USAGE_JOURNAL_INVALID` | orchestrator/src/budget/journal.ts | журнал бюджета не прошёл форму (append-only контракт) |
| `ARTIFACT_PATH_ESCAPE` | orchestrator/src/artifacts/store.ts | выход артефакта за корень проекта |
| `WAVE_PARSE` | orchestrator/src/waves/mlog-wave.ts | вывод mlog wave не разобран |
| `ADAPTER_NEEDS_INFO` | workers/design-worker/src/adapters.ts | сырой вывод движка не разобран; внешний движок не выбран (issue #9) |

Внешние коды CLI mlog (например, `[GRAPH_VERSION]` — отказ компиляции холста
старой версией, см. W16-005) — контракт upstream Metalogos, в каталог не входят.
