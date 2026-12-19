---
{
  "id": "W19-004",
  "wave_id": "W19",
  "priority": "P2",
  "status": "DONE",
  "requires": [],
  "tags": [
    "router",
    "quota",
    "scheduler"
  ],
  "target_files": [
    {
      "path": "orchestrator/src/router/quota.ts",
      "action": "MODIFY"
    },
    {
      "path": "orchestrator/src/router/quota.test.ts",
      "action": "MODIFY"
    },
    {
      "path": "orchestrator/src/router/quota-scheduler.ts",
      "action": "CREATE"
    },
    {
      "path": "orchestrator/src/router/quota-scheduler.test.ts",
      "action": "CREATE"
    }
  ],
  "forbidden_files": [
    "orchestrator/src/router/router.ts",
    "orchestrator/src/router/circuit.ts",
    "orchestrator/src/auth/**",
    "orchestrator/src/sessions/**",
    "client/**",
    "workers/**",
    ".gates/**",
    "docs/**"
  ],
  "context_refs": [
    "orchestrator/src/router/quota.ts",
    "orchestrator/src/router/router.ts",
    "orchestrator/src/router/http-provider.ts",
    "docs/limitations.md",
    "patterns/quota-runway-routing.yaml"
  ],
  "acceptance_criteria": [
    "Opt-in авто-поллинг лимитов провайдеров (HTTP): QuotaTracker.set из реальных ответов; по умолчанию выключен — поведение без quota-конфига НЕ меняется (router.test зелёный без изменений)",
    "Планировщик отложенного запуска: scheduleQuotaResume (окно ≤ 16 часов) → реальный отложенный запуск с возможностью отмены; now()/таймеры инъектируются; resumeAt больше не «только данные»",
    "Ошибка провайдера квоту не меняет (recordProviderError — no-op, семантика W13-002 сохранена); тиры/sustainable pace не меняются",
    "Тесты: поллинг (mock-HTTP), планировщик (инъектированные часы: запуск, отмена, окно > 16ч → отказ), регрессия quota.test; suite оркестратора зелёный, tsc чистый"
  ],
  "rollback_strategy": "git restore orchestrator/src/router/quota.ts orchestrator/src/router/quota.test.ts && git clean -fd orchestrator/src/router/quota-scheduler.ts orchestrator/src/router/quota-scheduler.test.ts",
  "budget": {
    "max_tokens": 24000,
    "max_cost_usd": 0.3,
    "max_attempts": 3
  },
  "human_approval": false,
  "model_role": "coder",
  "agent_report": {
    "summary": "Quota opt-in авто-поллинг лимитов провайдеров (QuotaPoller: HTTP-опрос, parse в QuotaReport, QuotaTracker.set из реальных ответов; ошибка/мусор квоту не меняют; секрет из env по имени) и планировщик отложенного запуска QuotaResumeScheduler: scheduleQuotaResume (≤16 ч) → реальный таймер на resumeAt с onResume и отменой cancel/cancelAll; часы/таймеры/fetch инъектированы. Без start()/schedule() поведение прежнее (W13-002), router.ts/quota.ts не менялись.",
    "changed_files": [
      "orchestrator/src/router/quota-scheduler.ts",
      "orchestrator/src/router/quota-scheduler.test.ts"
    ],
    "verification": "quota-scheduler.test.ts 13/13 (parse валид/мусор; pollOnce ok/500/сеть/SECRET_MISSING/rejected; opt-in start-stop период на фейковых таймерах; планировщик: таймер+grace, отмена, отказ >16ч и usage, замена таймера, cancelAll); регрессия quota.test и router.test в suite оркестратора зелёные; tsc чистый.",
    "notes": "recordProviderError остаётся no-op; тиры/sustainable pace не менялись; новых типов событий фида нет (quota_deferred уже пишет мост W17-002)."
  }
}
---

## Контекст и DoD

Полный контекст, критерии приёмки, границы и бюджет — в issue #15
(<https://github.com/ShkodnikAI/STAPEL-/issues/15>); наряд исполнен по DoD без расширения объёма.

## Исполнение

Машиночитаемый отчёт — в frontmatter (`agent_report`). Статус DONE выставлен после зелёных тестов и tsc.
