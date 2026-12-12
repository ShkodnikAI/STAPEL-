---
{
  "id": "W16-001",
  "wave_id": "W16",
  "priority": "P0",
  "status": "DONE",
  "requires": [],
  "tags": [
    "mlog",
    "intake",
    "supply-chain"
  ],
  "target_files": [
    {
      "path": "scripts/fetch-mlog.sh",
      "action": "MODIFY"
    },
    {
      "path": "docs/METALOGOS_AUDIT.md",
      "action": "MODIFY"
    }
  ],
  "forbidden_files": [
    "orchestrator/src/**",
    "client/src/**",
    "workers/**",
    ".gates/**",
    "docs/CONTEXT.md",
    "docs/ROADMAP.md",
    "CHANGELOG.md",
    ".tickets/**"
  ],
  "context_refs": [
    "scripts/fetch-mlog.sh",
    "docs/METALOGOS_EXTENSIONS.md",
    "docs/limitations.md"
  ],
  "acceptance_criteria": [
    "fetch-mlog.sh пинит v0.42.0 и SHA256 mlog-linux-x86_64=9fba6295e7c12aae3c8c8c5dac2d3f68131c6af0e301f8c9718954d4245e9806 (сверен загрузкой из релиза)",
    "Скрипт сверяет и listed, и actual SHA256 (прежнее поведение сохранено), бинарь вне git",
    "Прогон bash scripts/fetch-mlog.sh на чистом каталоге завершается rc=0 и печатает путь к бинарю",
    "mlog --version на взятом бинаре = 0.42.0; CLI-поверхности wave/graph/skill присутствуют",
    "METALOGOS_AUDIT.md: зафиксирован пин 0.42.0 и какие MX-строки в него вошли"
  ],
  "rollback_strategy": "git restore scripts/fetch-mlog.sh docs/METALOGOS_AUDIT.md",
  "budget": {
    "max_tokens": 6000,
    "max_cost_usd": 0.08,
    "max_attempts": 3
  },
  "human_approval": false,
  "model_role": "coder",
  "agent_report": {
    "summary": "Пин intake поднят v0.40.2 → v0.42.0 (source commit 4b1eadbde89b). SHA256 взята не из документации, а из факта загрузки: SHA256SUMS релиза + хеш скачанного файла совпали (9fba6295e7c12aae3c8c8c5dac2d3f68131c6af0e301f8c9718954d4245e9806). В комментарии скрипта зафиксировано, какие строки MX в какой релиз вошли: №1061/№1065 в 0.41.0, №1062/№1063/№1064/№1067 — только в 0.42.0, то есть прежний пин не содержал ни одной MX-строки. Проверено полным прогоном скрипта на чистом каталоге.",
    "commands_run": [
      "rm -rf ../mlog-dist && bash scripts/fetch-mlog.sh → rc=0, 'mlog v0.42.0 intake OK'",
      "mlog --version → 'mlog mlog 0.42.0' (grammar rev 1)",
      "mlog wave --help / graph --help / skill --help → все три поверхности присутствуют",
      "sha256sum загруженного бинаря == значение в SHA256SUMS == пин в fetch-mlog.sh",
      "python3 .gates/01_syntax_check.sh → JSON checked=32 broken=0"
    ]
  }
}
---

# Наряд W16-001: intake Metalogos 0.42.0

## Цель
Поднять пин runtime Metalogos с v0.40.2 на v0.42.0 (см. acceptance_criteria): в v0.42.0 вошли
MX-002/003/004/006 (наряды mlog №1062, №1063, №1064, №1067), которых нет в 0.40.2.

## Граница
Только скрипт интейка и аудит-документ. Бинарь не коммитится (scripts/fetch-mlog.sh).
