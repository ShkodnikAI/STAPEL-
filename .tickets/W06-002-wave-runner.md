---
{
  "id": "W06-002",
  "wave_id": "W06_M5",
  "priority": "P0",
  "status": "DONE",
  "requires": ["W06-001", "W04-001"],
  "tags": ["waves", "runner", "anti-heroism"],
  "target_files": [
    { "path": "orchestrator/src/waves/runner.ts", "action": "CREATE" },
    { "path": "orchestrator/src/waves/runner.test.ts", "action": "CREATE" }
  ],
  "forbidden_files": ["workers/billing-worker/**", "client/**"],
  "context_refs": ["PROJECT_BRIEF.md", "orchestrator/src/waves/planner.ts"],
  "acceptance_criteria": [
    "runWave: последовательное исполнение order; шаг = инъектируемая функция (mlog-агент/гейт/что угодно)",
    "Анти-героизм: потолок попыток и budget precheck перед каждой попыткой → PAUSED_ESCALATION + событие, без бесконечных повторов",
    "Post-step budget check: превышение после успешной попытки → PAUSED_ESCALATION с evidence (работа сделана, но не продолжаем молча)",
    "После каждого завершённого шага — журнал и секция «Текущее состояние» в CONTEXT.md (ТЗ строка 277)",
    "Успешные model-попытки пишутся в ledger; totals волны в отчёте",
    "NO_STEP_SPEC → пауза+эскалация, не тихий пропуск"
  ],
  "rollback_strategy": "git restore orchestrator/src/waves/runner.ts orchestrator/src/waves/runner.test.ts",
  "budget": { "max_tokens": 8000, "max_cost_usd": 0.10, "max_attempts": 3 },
  "human_approval": false,
  "model_role": "coder",
  "agent_report": {
    "summary": "WaveRunner: последовательное исполнение плана; потолок попыток, per-ticket budget precheck перед попыткой и post-step check после успешной попытки → PAUSED_ESCALATION + событие (анти-героизм, работа сделана но не продолжаем молча); журнал + секция «Текущее состояние» CONTEXT.md после каждого шага (ТЗ 277); model-попытки в ledger, totals волны; NO_STEP_SPEC loud. 6 тестов + tsc. Найденное при проверке раскрыто: (1) тест ошибочно предполагал волновой scope бюджета — исправлен на per-ticket; (2) успешная попытка с превышением бюджета проходила как DONE — добавлен post-step check. Оба фикса до коммита, pipefail останавливал цепочку на красных прогонах. Не зависит от MX-доработок.",
    "commands_run": [
      "npx tsx --test src/waves/runner.test.ts — 5/6 дважды (красные, цепочка остановлена pipefail)",
      "npx tsx --test src/waves/runner.test.ts — 6/6 pass после фиксов",
      "npx tsc --noEmit -p orchestrator — OK"
    ],
    "needs_info_questions": []
  }
}
---

# Наряд W06-002: runner волн (анти-героизм + CONTEXT после шага)

## Цель
M5 без зависимости от MX-доработок: исполнение плана волны с потолком попыток,
паузой+эскалацией и обновлением памяти после каждого шага. Шаг инъектируется —
реальные шаги ходят в mlog через AgentRunner/MlogClient (W05-002).

## Зависимости
Нет новых npm: модули L2 (waves/planner, memory/markdown, budget/ledger).

## Отчёт
agent_report: null (заполняется при REVIEW/DONE).
