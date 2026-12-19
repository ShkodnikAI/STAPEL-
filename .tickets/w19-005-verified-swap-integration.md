---
{
  "id": "W19-005",
  "wave_id": "W19",
  "priority": "P2",
  "status": "DONE",
  "requires": [],
  "tags": [
    "checkpoint",
    "hot-swap",
    "runner"
  ],
  "target_files": [
    {
      "path": "orchestrator/src/waves/runner.ts",
      "action": "MODIFY"
    },
    {
      "path": "orchestrator/src/waves/runner.test.ts",
      "action": "MODIFY"
    },
    {
      "path": "orchestrator/src/memory/hot-swap.ts",
      "action": "MODIFY"
    },
    {
      "path": "orchestrator/src/memory/hot-swap.test.ts",
      "action": "MODIFY"
    }
  ],
  "forbidden_files": [
    "orchestrator/src/memory/checkpoint.ts",
    "orchestrator/src/memory/hygiene.ts",
    "orchestrator/src/router/**",
    "orchestrator/src/auth/**",
    "orchestrator/src/sessions/**",
    "client/**",
    "workers/**",
    ".gates/**",
    "docs/**"
  ],
  "context_refs": [
    "orchestrator/src/memory/hot-swap.ts",
    "orchestrator/src/memory/checkpoint.ts",
    "orchestrator/src/waves/runner.ts",
    "docs/limitations.md",
    "patterns/verified-checkpoint-move.yaml"
  ],
  "acceptance_criteria": [
    "WaveRunner: verifiedSwap вызывается автоматически при смене провайдера (opt-in флаг, по умолчанию прежнее поведение); провал verify → CHECKPOINT_VERIFY_FAILED, старый роутер цел, волна останавливается честно (без «героизма»)",
    "hot-swap (FactorySession): смена провайдера через checkpoint с verify; провал виден вызывающему типизированно (семантика W14-001 не меняется)",
    "После prune — новый чекпоинт (frontier пересчитывается, семантика W14-002); checkpoint.ts / hygiene.ts не меняются",
    "Тесты: интеграция runner (провал verify → смены нет, старый роутер продолжает), hot-swap регрессия; suite оркестратора зелёный, tsc чистый"
  ],
  "rollback_strategy": "git restore orchestrator/src/waves/runner.ts orchestrator/src/waves/runner.test.ts orchestrator/src/memory/hot-swap.ts orchestrator/src/memory/hot-swap.test.ts",
  "budget": {
    "max_tokens": 24000,
    "max_cost_usd": 0.3,
    "max_attempts": 3
  },
  "human_approval": false,
  "model_role": "coder",
  "agent_report": {
    "summary": "verifiedSwap авто-интегрирован в WaveRunner opt-in (RunnerSwapConfig: session + nextRouter + inject verify): смена роутера перед нарядом только через verifiedSwap; провал verify → CheckpointVerifyFailedError, волна останавливается честно (наряд и остаток PAUSED_ESCALATION с WAVE_STOPPED), старый роутер нетронут, шаг не исполняется. FactorySession: типизированная CheckpointVerifyFailedError (семантика W14-001 не менялась), currentRouter(), pruneAndRecheckpoint() — новый чекпоинт сразу после prune (frontier пересчитан, W14-002). checkpoint.ts/hygiene.ts не менялись.",
    "changed_files": [
      "orchestrator/src/memory/hot-swap.ts",
      "orchestrator/src/memory/hot-swap.test.ts",
      "orchestrator/src/waves/runner.ts",
      "orchestrator/src/waves/runner.test.ts"
    ],
    "verification": "runner.test.ts + hot-swap.test.ts 17/17 (swap_done до шага, провал verify → остановка волны и старый роутер цел, без конфига — прежнее поведение; типизированный провал; prune+новый чекпоинт верифицируется); suite оркестратора 292 pass/0 fail/18 skip; tsc чистый.",
    "notes": "Без swap-конфига поведение WaveRunner побайтово прежнее (opt-in); клиентский hot-swap UI и сетевая передача чекпоинта — отдельные наряды (limitations #23), не тронуты."
  }
}
---

## Контекст и DoD

Полный контекст, критерии приёмки, границы и бюджет — в issue #16
(<https://github.com/ShkodnikAI/STAPEL-/issues/16>); наряд исполнен по DoD без расширения объёма.

## Исполнение

Машиночитаемый отчёт — в frontmatter (`agent_report`). Статус DONE выставлен после зелёных тестов и tsc.
