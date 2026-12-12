---
{
  "id": "W16-002",
  "wave_id": "W16",
  "priority": "P1",
  "status": "DONE",
  "requires": [
    "W16-001"
  ],
  "tags": [
    "mlog",
    "waves",
    "runtime",
    "MX-003"
  ],
  "target_files": [
    {
      "path": "orchestrator/src/waves/mlog-wave.ts",
      "action": "CREATE"
    },
    {
      "path": "orchestrator/src/waves/mlog-wave.test.ts",
      "action": "CREATE"
    },
    {
      "path": "orchestrator/src/mlog/client.ts",
      "action": "MODIFY"
    },
    {
      "path": "orchestrator/src/mlog/client.test.ts",
      "action": "MODIFY"
    }
  ],
  "forbidden_files": [
    "orchestrator/src/waves/planner.ts",
    "orchestrator/src/waves/report.ts",
    "client/**",
    "workers/**",
    ".gates/**",
    "docs/**",
    ".tickets/**"
  ],
  "context_refs": [
    "orchestrator/src/waves/planner.ts",
    "orchestrator/src/mlog/client.ts",
    "docs/METALOGOS_EXTENSIONS.md",
    "docs/limitations.md"
  ],
  "acceptance_criteria": [
    "projectWaveTickets(ticket-v1[]) → закрытый документ ADR-0235: только id/title/status/requires/attempts/max_attempts/budget_spent/budget_limit/priority/evidence/pause_reason; маппинг статусов PENDING→open, IN_PROGRESS|REVIEW→doing, DONE→done, FAILED|NEEDS_INFO→paused + pause_reason",
    "evidence не выдумывается: только строки из agent_report.commands_run/summary наряда; у done без evidence остаётся пустой список (нарушение именовано в плане mlog)",
    "MlogClient.wavePlan/waveReport/waveAttempt поверх CLI `mlog wave plan|report` (exit 0 planned / 1 refusal / 2 usage / 3 paused)",
    "Локальный планировщик остаётся фолбэком без MLOG_BIN — ни один существующий тест не сломан",
    "Юнит-тесты проекции (без бинаря) + интеграционные тесты на реальном бинаре c SKIP-без-MLOG_BIN; suite зелёный"
  ],
  "rollback_strategy": "git restore orchestrator/src/waves/mlog-wave.ts orchestrator/src/waves/mlog-wave.test.ts orchestrator/src/mlog/client.ts orchestrator/src/mlog/client.test.ts",
  "budget": {
    "max_tokens": 12000,
    "max_cost_usd": 0.15,
    "max_attempts": 3
  },
  "human_approval": false,
  "model_role": "coder",
  "agent_report": {
    "summary": "orchestrator/src/waves/mlog-wave.ts: projectWaveTickets (ticket-v1 → ровно 11 полей закрытой схемы ADR-0235; unknown status / missing id → loud WAVE_PROJECT), unprojectStatus, parseWaveError, MlogWaveRuntime (carrier во временном каталоге, plan/planDocument/report). MlogClient дополнен CLI-поверхностями 0.42.0: wavePlan/waveReport, skillAdd/skillFind/skillApprove/skillList, graphCompile/graphParse. Обоснование проектора: живой прогон на исходном наряде — [WAVE_CONTRACT] unknown field acceptance_criteria. Локальный planner.ts не тронут и остаётся фолбэком без MLOG_BIN. Найдено прогоном и зафиксировано тестом: в событии попытки evidence — строка (список отвергается), в билете — список.",
    "commands_run": [
      "npx tsx --test src/waves/mlog-wave.test.ts → 15/15 (с MLOG_BIN; 6 интеграционных)",
      "mlog wave plan <проекированная W15> --json → verdict paused, ready=[W15-002], эскалации",
      "mlog wave plan (цикл) → rc=1 [WAVE_CYCLE] a -> b -> a",
      "3 × attempt fail по 0.04 → status paused (ATTEMPTS_EXHAUSTED), rc=3; attempt ok по paused → [WAVE_ATTEMPT]; resume без изменения потолка → [WAVE_ATTEMPT]",
      "mlog wave report → Markdown, '# Wave report', PAUSED",
      "npx tsc --noEmit → чисто; полный suite orchestrator: 200/200 с бинарем, 182 pass / 18 skip без него"
    ]
  }
}
---

# Наряд W16-002: wave-наряды Стапеля → документ ADR-0235

## Цель
MX-003 реализован в Metalogos (`wave_plan`/`wave_report`, CLI `mlog wave`). Наш планировщик
остаётся фолбэком, но правдой о волне должен уметь отдавать нативный runtime. Схема
наряда ticket-v1 шире закрытой схемы ADR-0235 → нужен проектор (проверено прогоном:
`mlog wave plan` на ticket-v1 отвечает `[WAVE_CONTRACT] unknown field acceptance_criteria`).

## Граница
planner.ts/report.ts не трогаем (они — фолбэк и источник наших гейтов).
