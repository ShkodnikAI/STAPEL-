# Спек: gates — гейты и gate-runner

Назначение: гейты качества профиля «Продакшн» (01–11, `.gates/manifest.yaml`)
и gate-runner: исполнение манифеста, проброс exit/stderr/таймаутов, вердикт
PASS/FAILED (ТЗ §8). Источники поведения: W13-001, W18-001, W19-002, W20-003.

Требования и сценарии извлечены из существующих тестов (W20-002; дельта
W20-003 слита нарядом W20-004); ссылки — `файл :: имя теста`.

### Requirement: gates.1 — runner исполняет манифест
Gate-runner ДОЛЖЕН загружать 11 гейтов профиля «Продакшн» из
`.gates/manifest.yaml`, исполнять их скрипты с таймаутом и пробрасывать
exit-код, stdout/stderr и признак таймаута в GateResult.
#### Scenario: загрузка и исполнение
GIVEN манифест профиля
WHEN loadManifest и runGate
THEN 11 гейтов; чистое дерево — exit 0, битый JSON в args — exit 1 с путём в stderr
Тест: `orchestrator/src/gate-runner/runner.test.ts` :: `манифест загружается: 11 гейтов профиля Продакшн`
Тест: `orchestrator/src/gate-runner/runner.test.ts` :: `гейт 01 на чистом дереве: exit 0`
Тест: `orchestrator/src/gate-runner/runner.test.ts` :: `сломанный JSON в аргументах (target_files): exit 1, stderr содержит путь`

### Requirement: gates.2 — вердикт fail-closed
Вердикт ДОЛЖЕН быть FAILED, если любой BLOCKING-гейт упал или превысил
таймаут; WARNING-находки НЕ блокируют; пустой список результатов — PASS;
контракт попыток: исчерпанный budget.max_attempts — эскалация человеку.
#### Scenario: BLOCKING vs WARNING
GIVEN комбинации исходов гейтов
WHEN verdict
THEN BLOCKING-провал/таймаут → FAILED; WARNING-провал → PASS
Тест: `orchestrator/src/gate-runner/runner.test.ts` :: `verdict: BLOCKING-провал = FAILED, WARNING-провал = PASS`
Тест: `orchestrator/src/gate-runner/runner.test.ts` :: `таймаут гейта: timedOut=true, BLOCKING => FAILED`
Тест: `orchestrator/src/gate-runner/runner.test.ts` :: `контракт попыток: budget.max_attempts исчерпан => эскалация`

### Requirement: gates.3 — SKIP только явный
Любой пропуск гейта ДОЛЖЕН быть явным, с причиной в выводе, и НЕ ДОЛЖЕН
считаться успешной проверкой (конвенция W16): нет typescript → SKIP
02_lint; нет node_modules при объявленных зависимостях → SKIP 03; нет
настроенного ревьювера → SKIP 04; нет MLOG_BIN → SKIP mlog-части 09.
#### Scenario: явные пропуски с причинами
GIVEN окружение без зависимости гейта
WHEN гейт исполняется
THEN exit 0 + строка «SKIP … <причина>», счётчик skipped растёт
Тест: `orchestrator/src/gate-runner/gates-real.test.ts` :: `02_lint: проект без установленного typescript → явный SKIP с причиной (exit 0)`
Тест: `orchestrator/src/gate-runner/gates-real.test.ts` :: `03_unit_tests: зависимости объявлены, node_modules нет → явный SKIP с причиной`
Тест: `orchestrator/src/gate-runner/review-verdict.test.ts` :: `гейт 04: без ревьювера → явный SKIP exit 0; аргументы манифеста терпятся`

### Requirement: gates.4 — гейты 02/03/07 реальные (W18-001)
02_lint ДОЛЖЕН гонять tsc --noEmit по проектам с tsconfig (ошибка типов —
FAILED с выводом tsc в stderr); 03_unit_tests ДОЛЖЕН гонять npm test всех
пакетов с scripts.test (упавший тест — FAILED с TAP-evidence в stderr,
вложенный node --test — без молчаливого pass: NODE_TEST_CONTEXT снимается);
07_formatting ДОЛЖЕН сканировать .ts/.tsx/.sh/.py на хвостовые пробелы, табы,
CRLF и отсутствие финального перевода строки (находки — exit 1,
WARNING-вердикт не блокирует).
#### Scenario: сломанный проект даёт FAILED с evidence
GIVEN фикстура с ошибкой типа / упавшим тестом / грязным стилем
WHEN соответствующий гейт исполняется
THEN exit ≠ 0 и evidence (вывод tsc / TAP-хвост / список STYLE-находок)
Тест: `orchestrator/src/gate-runner/gates-real.test.ts` :: `02_lint: зелёное дерево фикстуры → PASS (exit 0, projects_checked=1)`
Тест: `orchestrator/src/gate-runner/gates-real.test.ts` :: `02_lint: ошибка типов → FAILED (exit ≠ 0), вывод tsc в stderr как evidence`
Тест: `orchestrator/src/gate-runner/gates-real.test.ts` :: `03_unit_tests: зелёный suite фикстуры → PASS (exit 0, suites_passed=1)`
Тест: `orchestrator/src/gate-runner/gates-real.test.ts` :: `03_unit_tests: упавший тест → FAILED (exit ≠ 0), TAP-evidence в stderr`
Тест: `orchestrator/src/gate-runner/gates-real.test.ts` :: `07_formatting: чистый стиль → PASS (exit 0, findings=0)`
Тест: `orchestrator/src/gate-runner/gates-real.test.ts` :: `07_formatting: грязный файл (хвостовой пробел, таб, нет финального NL) → FAILED со списком находок`
Тест: `orchestrator/src/gate-runner/gates-real.test.ts` :: `07_formatting: WARNING-гейт — вердикт волны не блокирует даже при находках`
Тест: `orchestrator/src/gate-runner/gates-real.test.ts` :: `манифест W18-001: описания 02/03/07 приведены к факту, severity сохранена`
Тест: `orchestrator/src/gate-runner/runner.test.ts` :: `runGates only: гейты 02/07 — реальные проверки (W18-001), на дереве репо PASS/SKIP без заглушек`

### Requirement: gates.5 — гейт 04: fail-closed классификация вердикта ревью
CLEAN ДОЛЖЕН выставляться только по точному сентинелу «No findings.»
(trim, case-insensitive); пустой/пробельный ответ — FAILED (молчание ≠
CLEAN); любой иной текст (включая «{}») — FINDINGS; хвост ответа ограничен
64 KiB; exit-контракт: CLEAN → 0, FAILED → 1, FINDINGS → 1, нет файла → 1;
без ревьювера и базы — явный SKIP exit 0.
#### Scenario: молчание и мусор не проходят за CLEAN
GIVEN пустой ответ / «{}» / произвольный текст ревьювера
WHEN classifyReviewOutput
THEN FAILED / FINDINGS / FINDINGS; сентинел — CLEAN
Тест: `orchestrator/src/gate-runner/review-verdict.test.ts` :: `classify: явный сентинел → CLEAN (trim, case-insensitive)`
Тест: `orchestrator/src/gate-runner/review-verdict.test.ts` :: `classify: пустой/пробельный ответ → FAILED (молчание ≠ CLEAN)`
Тест: `orchestrator/src/gate-runner/review-verdict.test.ts` :: `classify: иной текст → FINDINGS, включая "{}" и похожие на сентинел строки`
Тест: `orchestrator/src/gate-runner/review-verdict.test.ts` :: `classify: хвост ограничен 64 KiB`
Тест: `orchestrator/src/gate-runner/review-verdict.test.ts` :: `гейт 04: без ревьювера → явный SKIP exit 0; аргументы манифеста терпятся`
Тест: `orchestrator/src/gate-runner/review-verdict.test.ts` :: `гейт 04: CLEAN/FAILED/FINDINGS/нет файла → 0/1/1/1`
Тест: `orchestrator/src/gate-runner/review-verdict.test.ts` :: `гейт 04: сентинел case-insensitive, "{}" → FINDINGS`

### Requirement: gates.6 — гейт 04: LLM-ревьювер и персистентная review-база (W19-002)
В режиме STAPEL_AI_REVIEWER=runner ДОЛЖЕН работать живой ревьювер через
ModelRouter (конфиг только из env); диф — от review-базы до HEAD (base null →
патч HEAD); авария транспорта/роутера ДОЛЖНА давать FAILED (транспорт ≠
CLEAN); база ДОЛЖНА двигаться только на CLEAN и персистить (битая база —
FAILED, fail-closed загрузка REVIEW_BASE_LOAD_FAILED); override требует
причину и базу не двигает; advance на CLEAN очищает отклонённые findings.
#### Scenario: транспорт-авария не проходит за CLEAN
GIVEN недоступный провайдер ревьювера
WHEN гейт 04 исполняется
THEN FAILED exit 1
Тест: `orchestrator/src/gate-runner/review-base.test.ts` :: `review-base: файла нет → дефолт (base null), это не ошибка`
Тест: `orchestrator/src/gate-runner/review-base.test.ts` :: `review-base: round-trip save/load сохраняет base и отклонённые`
Тест: `orchestrator/src/gate-runner/review-base.test.ts` :: `review-base: битый JSON → ReviewBaseLoadError (fail-closed)`
Тест: `orchestrator/src/gate-runner/review-base.test.ts` :: `review-base: пустая причина override в файле → ошибка загрузки (инвариант W13-001)`
Тест: `orchestrator/src/gate-runner/review-base.test.ts` :: `review-base: advance двигает базу только на CLEAN и персистит`
Тест: `orchestrator/src/gate-runner/review-base.test.ts` :: `review-base CLI: show и advance через tsx`
Тест: `orchestrator/src/gate-runner/review-base.test.ts` :: `llm-reviewer: collectDiff от базы до HEAD и патч HEAD при null`
Тест: `orchestrator/src/gate-runner/review-base.test.ts` :: `setup: mock OpenAI-совместимый провайдер на localhost`
Тест: `orchestrator/src/gate-runner/review-base.test.ts` :: `гейт 04 + router: сентинел от LLM → CLEAN exit 0`
Тест: `orchestrator/src/gate-runner/review-base.test.ts` :: `гейт 04 + router: находки от LLM → FINDINGS exit 1 (fail-closed)`
Тест: `orchestrator/src/gate-runner/review-base.test.ts` :: `гейт 04 + router: пустой ответ LLM → FAILED exit 1`
Тест: `orchestrator/src/gate-runner/review-base.test.ts` :: `гейт 04 + router: провайдер недоступен → FAILED exit 1 (транспорт ≠ CLEAN)`
Тест: `orchestrator/src/gate-runner/review-base.test.ts` :: `гейт 04 + STAPEL_REVIEW_BASE: CLEAN двигает базу на HEAD, повторный прогон её читает`
Тест: `orchestrator/src/gate-runner/review-base.test.ts` :: `гейт 04 + STAPEL_REVIEW_BASE: битая база → FAILED exit 1 (fail-closed загрузка)`
Тест: `orchestrator/src/gate-runner/review-base.test.ts` :: `teardown: mock-сервер закрыт`
Тест: `orchestrator/src/gate-runner/review-verdict.test.ts` :: `ReviewBase: advance только на CLEAN; FINDINGS/FAILED базу не двигают`
Тест: `orchestrator/src/gate-runner/review-verdict.test.ts` :: `ReviewBase: override требует причину, базу не двигает, скрывает отклонённые`
Тест: `orchestrator/src/gate-runner/review-verdict.test.ts` :: `ReviewBase: advance очищает отклонённые findings`

### Requirement: gates.7 — машинные коды исходов гейта (дельта W20-003, слита W20-004)
GateResult ДОЛЖЕН нести код исхода `<gate_id>_<outcome>` из каталога
{ok, fail, timeout, spawn_error, skip}; runner CLI ДОЛЖЕН печатать `code=…`
для каждого гейта и `verdict_code` (gates_verdict_pass / gates_verdict_failed);
коды ДОЛЖНЫ быть детерминированы; skip ДОЛЖЕН ставиться только при exit 0 и
явном маркере SKIP в stdout; семантика вердикта и вывод гейтов НЕ меняются.
#### Scenario: коды исходов детерминированы
GIVEN исходы exit 0 (с SKIP-маркером и без), exit ≠ 0, таймаут, отсутствие exit-кода
WHEN deriveGateOutcome и gateCode
THEN stable-коды `…_ok` / `…_skip` / `…_fail` / `…_timeout` / `…_spawn_error`; runGate проставляет code, main печатает verdict_code
Тест: `orchestrator/src/gate-runner/codes.test.ts` :: полный файл (маппинг, формат, вердикт-коды, subprocess ok/skip/fail/timeout)
Каталог: [docs/GATE_CODES.md](../../GATE_CODES.md)
