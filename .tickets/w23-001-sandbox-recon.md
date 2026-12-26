---
{
  "id": "W23-001",
  "wave_id": "W23",
  "priority": "P2",
  "status": "DONE",
  "requires": [],
  "tags": ["recon", "sandbox", "metalogos", "git-layer"],
  "target_files": [
    { "path": "docs/research/metalogos-sandbox-recon.md", "action": "CREATE" }
  ],
  "forbidden_files": [
    "workers/sandbox-worker/**",
    "local-companion/src/**",
    "orchestrator/src/**",
    ".gates/**"
  ],
  "context_refs": [
    "workers/sandbox-worker/README.md",
    "local-companion/README.md",
    "scripts/fetch-mlog.sh"
  ],
  "acceptance_criteria": [
    "Наводка владельца («в Металогос есть возможности строить песочницы») проверена ЖИВЬЁМ на релизном бинаре v0.43.0 и исходниках: файловый контур (fs_gate №475, sandbox №131/№252, deny №455), декларация sandbox в грамматике, контейнерные поверхности (health/serve/audit/ledger/approve/skill)",
    "Живые пробы задокументированы таблицей: запись внутри sandbox OK, выход '../' → [SANDBOX_VIOLATION], запись *.mlog → [SANDBOX_SENSITIVE_PATH] HARD-deny, private→public egress → [PII_EGRESS_OUTPUT]",
    "Вывод для продукта: контур L3-песочницы на компонентах Metalogos (вместо самописного слоя) + git-слой как полезный минимум «локального GitHub»; границы честности (сеть/Docker не проверялись — limitations #11) зафиксированы",
    "Код не меняется: recon-наряд, решение о реализации — за владельцем (следующие наряды волны W23 по итогам)"
  ],
  "rollback_strategy": "git revert коммита наряда (удаляется только документ разведки)",
  "budget": { "max_tokens": 16000, "max_cost_usd": 0.2, "max_attempts": 2 },
  "human_approval": false,
  "model_role": "researcher",
  "agent_report": {
    "summary": "DONE 2026-12-26: разведка песочницы Metalogos по наводке владельца. Живые пробы на бинаре 0.43.0 (каталог /tmp/mlog-sandbox-probe): (1) write_file внутри CWD — OK, rc=0; (2) write_file('../escape.txt') — error: [SANDBOX_VIOLATION] file I/O sandbox: path traversal ('..') not allowed; (3) write_file('app.mlog') — [SANDBOX_SENSITIVE_PATH]: HARD-deny записи образа приложения (*.mlog/.env*/metalogos.toml/.git/**, №475 task 5); (4) read_file('secret.pem') → public-sink — Category A invariant [PII_EGRESS_OUTPUT] (метки №316/№967, redact() — санкционированный спуск). По исходникам: fs_gate.rs — фасад №475 (три слоя: sandbox №131/№252 + deny №455 + контейнмент METALOGOS_DATA_DIR serve-роутов), grammar.pest L210-217 — декларация sandbox {allowed, forbidden, timeout}, CLI-поверхности health/serve/audit/ledger/approve/skill. Вывод: L3 sandbox-worker строить на компонентах Metalogos (паттерн W21-001); «локальный GitHub» — git-слой в компаньоне (bare-репо на проект), НЕ дублирование хостинга; .git/** уже в HARD-deny — исполняемый код историю не портит. Документ: docs/research/metalogos-sandbox-recon.md.",
    "commands_run": [
      "mlog-linux-x86_64 run ok.mlog → rc=0, probe_ok.txt создан",
      "mlog-linux-x86_64 run esc.mlog → [SANDBOX_VIOLATION] path traversal",
      "mlog-linux-x86_64 run deny.mlog → [SANDBOX_SENSITIVE_PATH] HARD-deny *.mlog",
      "mlog-linux-x86_64 run sens.mlog → [PII_EGRESS_OUTPUT] Category A invariant",
      "grep по mlog-src v0.43.0: fs_gate.rs, grammar.pest sandbox_decl, builtins/io.rs METALOGOS_DATA_DIR, tests/naryad_254/260"
    ]
  }
}
---

# Наряд W23-001: разведка — песочница на компонентах Metalogos + git-слой

## Статус
DONE 2026-12-26. Основание: линия ② владельца («встроенная локальная песочница
типа GitHub» + наводка про возможности Metalogos). Результат —
docs/research/metalogos-sandbox-recon.md: живые пробы файлового контура
песочницы, карта поверхностей доверия, рекомендация по контуру L3 и git-слою.
Решение о реализации (наряды W23-002+) — за владельцем.
