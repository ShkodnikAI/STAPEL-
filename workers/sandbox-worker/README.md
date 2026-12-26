# sandbox-worker (L3)

Изолированное исполнение: Metalogos/WebContainers/Docker, превью, карантин принятого кода.

## Изоляция
- Свои зависимости и lock-файл; общие зависимости запрещены.
- Общение с оркестратором только по HTTP/JSON.
- Падение воркера не роняет систему.

## Статус: песочница исполнения .mlog реализована (W23-002, 2026-12-26)

Песочница построена НА КОМПОНЕНТАХ METALOGOS (вывод разведки W23-001,
[docs/research/metalogos-sandbox-recon.md](../../docs/research/metalogos-sandbox-recon.md)):
файловый контур держит сам релизный бинарь (fs_gate №475: sandbox №131/№252,
deny-словарь №455, HARD-deny образа приложения), воркер изолирует каталог
прогона (mkdtemp = CWD бинаря, `METALOGOS_DATA_DIR` внутрь прогона) и честно
классифицирует вердикт по громким кодам: `ok / sandbox_violation /
sensitive_path / security_invariant / program_error / check_failed`.
Fail-closed: без `MLOG_BIN` прогон невозможен (SANDBOX_INPUT_INVALID, без
имитации); провал spawn/timeout — SANDBOX_RUN_FAILED (fail-loud). Блокировка
песочницы — РЕЗУЛЬТАТ (200 c verdict), а не ошибка сервиса.

HTTP (порт 8786): `GET /health`, `POST /run {source, command?: run|check}`.
Артефакты прогона остаются в каталоге (вещдок); карантинное чтение —
`readArtifact` (без `..`/абсолютных имён).

Запуск: `MLOG_BIN=<путь>/mlog-linux-x86_64 npm start` (intake:
`bash scripts/fetch-mlog.sh`). Тесты: `MLOG_BIN=… npm test` (17/17 живьём;
без бинаря — 9 pass / 8 явных skip).

Превью/WebContainers/Docker-контур и git-слой компаньона — следующие наряды
волны W23 (W23-003+); сетевой контур песочницы в агентской среде не проверялся
(нет Docker — limitations #11).
