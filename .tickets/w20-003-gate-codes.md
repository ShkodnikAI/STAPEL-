---
{
  "id": "W20-003",
  "wave_id": "W20",
  "priority": "P2",
  "status": "DONE",
  "requires": [],
  "tags": [
    "gate-runner",
    "diagnostics",
    "openspec"
  ],
  "target_files": [
    {
      "path": "orchestrator/src/gate-runner/codes.ts",
      "action": "CREATE"
    },
    {
      "path": "orchestrator/src/gate-runner/codes.test.ts",
      "action": "CREATE"
    },
    {
      "path": "orchestrator/src/gate-runner/runner.ts",
      "action": "MODIFY"
    },
    {
      "path": "orchestrator/src/gate-runner/runner.test.ts",
      "action": "MODIFY"
    },
    {
      "path": "docs/GATE_CODES.md",
      "action": "CREATE"
    },
    {
      "path": ".tickets/w20-003-gate-codes.md",
      "action": "CREATE"
    }
  ],
  "forbidden_files": [
    ".gates/**",
    "orchestrator/src/gate-runner/review-verdict.ts",
    "orchestrator/src/gate-runner/review-base.ts",
    "orchestrator/src/gate-runner/llm-reviewer.ts",
    "orchestrator/src/auth/**",
    "orchestrator/src/sessions/**",
    "client/**",
    "workers/**",
    "docs/claims.json",
    "docs/API.md"
  ],
  "context_refs": [
    "docs/research/openspec-recon.md",
    "docs/SPEC_DELTA.md",
    "orchestrator/src/gate-runner/runner.ts",
    ".gates/manifest.yaml",
    "docs/GATE_CODES.md"
  ],
  "acceptance_criteria": [
    "Каждый исход гейта получает детерминированный машинный код `<gate_id>_<outcome>` из закрытого каталога {ok, fail, timeout, spawn_error, skip}; поле GateResult.code — аддитивно (опционально), литералы старых тестов валидны",
    "Runner CLI печатает code= для каждого гейта и verdict_code (gates_verdict_pass / gates_verdict_failed) рядом с вердиктом; семантика вердикта ТЗ §8 и вывод гейтов не меняются",
    "Каталог кодов документирован в docs/GATE_CODES.md: таблица исходов с честными null-гарантиями (spawn_error не различает spawn/сигнал; fail включает 127; skip — только явный маркер при exit 0) + инвентарь смежных fail-closed кодов с точными файлами",
    "Тесты: маппинг исходов (включая приоритет timeout и границу \\bSKIP\\b), формат кода по всем 11 гейтам манифеста, вердикт-коды; subprocess-прогоны runGate — ok/skip/fail/timeout; tsc чистый",
    "Выбор внешнего дизайн-движка и другие решения владельца не затрагиваются; коды других подсистем только задокументированы (чтение), их код не менялся"
  ],
  "rollback_strategy": "git restore orchestrator/src/gate-runner/runner.ts orchestrator/src/gate-runner/runner.test.ts && git rm -f orchestrator/src/gate-runner/codes.ts orchestrator/src/gate-runner/codes.test.ts docs/GATE_CODES.md .tickets/w20-003-gate-codes.md",
  "budget": {
    "max_tokens": 20000,
    "max_cost_usd": 0.25,
    "max_attempts": 3
  },
  "human_approval": false,
  "model_role": "coder",
  "agent_report": {
    "summary": "Каталог машинных кодов gate-runner (R3 openspec-recon): codes.ts — GateOutcome (ok/fail/timeout/spawn_error/skip), GATE_OUTCOMES, VERDICT_CODES, deriveGateOutcome (приоритет timeout > spawn_error > fail > skip/ok; skip — только \\bSKIP\\b при exit 0), gateCode; GateResult.code проставляется runGate на обоих путях завершения (close/error); CLI печатает code= и verdict_code. docs/GATE_CODES.md — каталог с null-гарантиями + инвентарь 13 смежных fail-closed кодов системы (файлы сверены grep). Вывод гейтов и вердикт-семантика не менялись (ТЗ §17.2).",
    "changed_files": [
      "orchestrator/src/gate-runner/codes.ts",
      "orchestrator/src/gate-runner/codes.test.ts",
      "orchestrator/src/gate-runner/runner.ts",
      "orchestrator/src/gate-runner/runner.test.ts",
      "docs/GATE_CODES.md",
      ".tickets/w20-003-gate-codes.md"
    ],
    "verification": "codes.test 9/9; runner.test 7/7 (таймаут-тест дополнен assert r.code = slow_timeout); tsc orchestrator чистый; gate-runner на дереве репо — 11 гейтов PASS, в выводе code= для каждого гейта и verdict_code=gates_verdict_pass.",
    "notes": "spawn_error в subprocess не покрывается намеренно: bash присутствует в среде всегда, событие error процесса недостижимо через runGate (скрипт не найден при живом bash — это exit 127, код fail); исход покрыт юнит-тестом маппинга и задокументирован как null-гарантия в GATE_CODES.md."
  }
}
---

## Spec Delta

### ADDED Requirements

**Requirement: gates.7** — GateResult ДОЛЖЕН нести машинный код исхода
`<gate_id>_<outcome>` из закрытого каталога {ok, fail, timeout, spawn_error,
skip}; runner CLI ДОЛЖЕН печатать `code=…` для каждого гейта и `verdict_code`
(gates_verdict_pass / gates_verdict_failed); коды ДОЛЖНЫ быть детерминированы;
skip ДОЛЖЕН ставиться только при exit 0 и явном маркере SKIP в stdout; вывод и
семантика вердикта НЕ ДОЛЖНЫ измениться.

#### Scenario: коды исходов детерминированы
GIVEN исходы exit 0 (с маркером SKIP и без), exit ≠ 0, таймаут, отсутствие exit-кода
WHEN deriveGateOutcome и gateCode
THEN stable-коды `…_ok` / `…_skip` / `…_fail` / `…_timeout` / `…_spawn_error`;
runGate проставляет code, main печатает verdict_code
Тест: `orchestrator/src/gate-runner/codes.test.ts` (9 тестов, полный файл)

Слияние дельты в живой спек — [docs/specs/gates/spec.md](../docs/specs/gates/spec.md)
(Requirement gates.7), исполнено нарядом W20-004 (конвенция [SPEC_DELTA](../docs/SPEC_DELTA.md)).

## Контекст и DoD

Рекомендация R3 разведки [OpenSpec](../docs/research/openspec-recon.md) §4:
фиксированные машинные коды в выводе gate-runner + документированный каталог —
детерминизм agent_report, почва для CI и LLM-ревью. Решение владельца —
issue #20, комментарий 2026-12-19. Остальные критерии — в frontmatter;
наряд исполнен по DoD без расширения объёма (коды других подсистем —
только инвентарь-чтение в GATE_CODES.md).

## Исполнение

Машиночитаемый отчёт — в frontmatter (`agent_report`).
