---
{
  "id": "W23-002",
  "wave_id": "W23",
  "priority": "P1",
  "status": "DONE",
  "requires": ["W23-001"],
  "tags": ["sandbox", "metalogos", "l3"],
  "target_files": [
    { "path": "workers/sandbox-worker/src/runner.ts", "action": "CREATE" },
    { "path": "workers/sandbox-worker/src/server.ts", "action": "CREATE" },
    { "path": "workers/sandbox-worker/src/main.ts", "action": "CREATE" },
    { "path": "workers/sandbox-worker/src/runner.test.ts", "action": "CREATE" },
    { "path": "workers/sandbox-worker/src/server.test.ts", "action": "CREATE" },
    { "path": "workers/sandbox-worker/package.json", "action": "MODIFY" },
    { "path": "workers/sandbox-worker/tsconfig.json", "action": "CREATE" },
    { "path": "workers/sandbox-worker/README.md", "action": "MODIFY" }
  ],
  "forbidden_files": [
    "orchestrator/src/**",
    "client/src/**",
    ".gates/**",
    "local-companion/src/**"
  ],
  "context_refs": [
    "docs/research/metalogos-sandbox-recon.md",
    "workers/design-worker/src/mlog-engine.ts",
    "workers/sandbox-worker/README.md"
  ],
  "acceptance_criteria": [
    "Вывод разведки W23-001 реализован: L3-песочница строится НА КОМПОНЕНТАХ METALOGOS (файловый контур держит релизный бинарь — fs_gate №475/sandbox №131/deny №455), воркер лишь изолирует каталог прогона и честно классифицирует вердикт — без самописного deny-слоя",
    "runMlogSandbox: mkdtemp-каталог на прогон (CWD бинаря = песочница), METALOGOS_DATA_DIR = data-каталог прогона, spawnSync check → run (timeout 30s); классификация по громким кодам: ok / sandbox_violation / sensitive_path / security_invariant / program_error / check_failed — чистая функция classifyRun",
    "Fail-closed без имитации: нет MLOG_BIN → SandboxInputError (SANDBOX_INPUT_INVALID); провал spawn/timeout → SandboxRunError (SANDBOX_RUN_FAILED, fail-loud); блокировка песочницы — результат (verdict), а не ошибка сервиса",
    "HTTP-сервис (порт 8786): GET /health; POST /run {source, command?} → 200 c verdict для ЛЮБОГО исхода песочницы, 400 SANDBOX_INPUT_INVALID/INVALID_JSON, 413 (>1 MiB), 405/404; артефакты прогона — список файлов каталога + карантинное чтение readArtifact (без '..'/абсолютных имён)",
    "Изоляция L3: MlogClient оркестратора (L2) НЕ импортируется — spawnSync бинаря на месте (паттерн W21-001); свои зависимости и lock-файл воркера",
    "Тесты: чистая классификация + живые прогоны на бинаре 0.43.0 (матрица разведки: запись OK / '../' → sandbox_violation / *.mlog → sensitive_path / мусор → check_failed), явный skip без MLOG_BIN (конвенция W16); tsc воркера чистый"
  ],
  "rollback_strategy": "git revert коммита наряда; каталог workers/sandbox-worker/src удаляется (README возвращается к статусу «скелет»)",
  "budget": { "max_tokens": 30000, "max_cost_usd": 0.6, "max_attempts": 3 },
  "human_approval": true,
  "model_role": "coder",
  "agent_report": {
    "summary": "DONE 2026-12-26: L3-песочница на компонентах Metalogos (вывод W23-001 реализован). workers/sandbox-worker из скелета в сервис: runner.ts — runMlogSandbox (mkdtemp-каталог прогона = CWD бинаря, METALOGOS_DATA_DIR внутрь прогона, spawnSync check→run, timeout 30s), classifyRun — чистая классификация по громким кодам бинаря (ok/sandbox_violation/sensitive_path/security_invariant/program_error/check_failed), readArtifact — карантинное чтение ('..'/абсолютные имена отклоняются); fail-closed: без MLOG_BIN — SandboxInputError (без имитации), провал spawn — SandboxRunError (fail-loud). server.ts — HTTP 8786: POST /run → 200 c verdict для любого исхода (блокировка — результат работы песочницы, не ошибка сервиса), 400/413/405/404 по конвенции design-worker. Изоляция L3: MlogClient (L2) не импортируется. Проверено ЖИВЬЁМ на бинаре 0.43.0: suite 17/17 (матрица разведки повторена как living-тесты: запись внутри песочницы ok + артефакт; '../' → sandbox_violation; *.mlog → sensitive_path; мусор → check_failed; command=check без исполнения), без MLOG_BIN — 9 pass / 8 явных skip; tsc чистый. Живой стенд: POST :8786/run → verdict ok / sandbox_violation (зонд через preview). Сетевой контур и Docker — вне наряда (граница честности recon: limitations #11).",
    "commands_run": [
      "MLOG_BIN=<0.43.0> npm --prefix workers/sandbox-worker test → 17 pass / 0 fail / 0 skipped",
      "env -u MLOG_BIN npm test (sandbox-worker) → 9 pass / 0 fail / 8 skipped (явные)",
      "node_modules/.bin/tsc --noEmit (sandbox-worker) → чисто",
      "зонд живого стенда: POST http://127.0.0.1:8786/run (ok-программа) → 200 verdict=ok artifacts=[live.txt]; (../escape) → 200 verdict=sandbox_violation"
    ]
  }
}
---

# Наряд W23-002: L3-песочница исполнения на компонентах Metalogos

## Статус
DONE 2026-12-26. Основание: линия ② владельца («2,3 делай») + вывод разведки
W23-001 (docs/research/metalogos-sandbox-recon.md): песочницу строить на
компонентах Metalogos, не на самописном слое. sandbox-worker (L3) из скелета
в рабочий сервис: изолированный прогон .mlog-программ на релизном бинаре
0.43.0 с честной классификацией вердиктов. Git-слой компаньона — отдельный
наряд W23-003 (вне L3, local-companion в этом наряде запрещён).
