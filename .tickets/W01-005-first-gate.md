---
{
  "id": "W01-005",
  "wave_id": "W01_M1",
  "priority": "P0",
  "status": "DONE",
  "requires": ["W01-004"],
  "tags": ["gates", "ci"],
  "target_files": [
    { "path": ".gates/01_syntax_check.sh", "action": "MODIFY" },
    { "path": "orchestrator/src/gate-runner/runner.ts", "action": "CREATE" },
    { "path": "orchestrator/src/gate-runner/runner.test.ts", "action": "CREATE" },
    { "path": "orchestrator/package.json", "action": "MODIFY" },
    { "path": "orchestrator/package-lock.json", "action": "MODIFY" }
  ],
  "forbidden_files": ["workers/billing-worker/**", "orchestrator/src/auth/**"],
  "context_refs": ["PROJECT_BRIEF.md", ".gates/manifest.yaml"],
  "acceptance_criteria": [
    "Runner исполняет манифест и пробрасывает exit codes гейтов",
    "Сломанный JSON в target_files → наряд FAILED, stderr возвращается агенту",
    "Число попыток ограничено budget.max_attempts, затем эскалация человеку",
    "Таймаут гейта → timedOut, BLOCKING-таймаут = FAILED волны"
  ],
  "rollback_strategy": "git restore .gates/01_syntax_check.sh orchestrator/src/gate-runner orchestrator/package.json orchestrator/package-lock.json",
  "budget": { "max_tokens": 6000, "max_cost_usd": 0.08, "max_attempts": 3 },
  "human_approval": false,
  "model_role": "coder",
  "agent_report": {
    "summary": "runner.ts: loadManifest/runGate/runGates/verdict/attemptsExhausted + CLI (корень по расположению модуля, override аргументом). Гейт 01 принимает target_files аргументами, ошибки в stderr. 7 тестов node:test — зелёные, включая сломанный JSON (exit 1 + stderr), таймаут (timedOut, BLOCKING=FAILED), контракт попыток. devDep yaml по открытому amendment. Найден и исправлен баг CLI (cwd вместо корня репо) до коммита. Полный манифест: verdict PASS (заглушки SKIP честно).",
    "commands_run": [
      "npm install --save-dev yaml (orchestrator)",
      "npx tsx --test src/gate-runner/runner.test.ts — 7/7 pass",
      "npx tsx src/gate-runner/runner.ts из orchestrator/ и с аргументом корня — verdict PASS",
      "bash .gates/01_syntax_check.sh",
      "bash .gates/05_docs_links.sh"
    ],
    "needs_info_questions": []
  }
}
---

# Наряд W01-005: первый CI-гейт

## Цель
Runner манифеста гейтов + реальный синтаксический гейт с аргументами и stderr.

## Amendment (2026-12-06, planner, ДО старта, открыто)
В target_files добавлены runner.test.ts (CREATE), orchestrator/package.json и
package-lock.json (MODIFY). Обоснование: тесты runner обязаны быть в репозитории
(evidence); devDependency yaml нужна для парсинга .gates/manifest.yaml.
Пункт «число попыток ограничено budget.max_attempts» реализуется как контракт
runner: функция attemptsExhausted(ticket, results) — оркестратор волн (M5)
использует её для эскалации; полный цикл попыток живёт в wave-manager (M5).

## Правила
- Менять только target_files; выход за них — отклонение наряда до мержа.
- Не хватает данных — STOP + NEEDS_INFO, не импровизация.

## Отчёт
agent_report: null (заполняется при REVIEW/DONE).
