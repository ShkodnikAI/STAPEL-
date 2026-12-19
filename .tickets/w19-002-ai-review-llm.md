---
{
  "id": "W19-002",
  "wave_id": "W19",
  "priority": "P2",
  "status": "DONE",
  "requires": [],
  "tags": [
    "gates",
    "ai-review",
    "persistence"
  ],
  "target_files": [
    {
      "path": ".gates/04_ai_review.py",
      "action": "MODIFY"
    },
    {
      "path": "orchestrator/src/gate-runner/review-verdict.ts",
      "action": "MODIFY"
    },
    {
      "path": "orchestrator/src/gate-runner/review-verdict.test.ts",
      "action": "MODIFY"
    },
    {
      "path": "orchestrator/src/gate-runner/review-base.ts",
      "action": "CREATE"
    },
    {
      "path": "orchestrator/src/gate-runner/review-base.test.ts",
      "action": "CREATE"
    }
  ],
  "forbidden_files": [
    "orchestrator/src/auth/**",
    "orchestrator/src/sessions/**",
    "orchestrator/src/router/**",
    "client/**",
    "workers/**",
    "docs/**",
    "marketing/**",
    ".gates/01_syntax_check.sh",
    ".gates/02_lint.sh",
    ".gates/03_unit_tests.sh",
    ".gates/07_formatting.sh"
  ],
  "context_refs": [
    "orchestrator/src/gate-runner/review-verdict.ts",
    ".gates/04_ai_review.py",
    "orchestrator/src/router/router.ts",
    "docs/limitations.md"
  ],
  "acceptance_criteria": [
    "Гейт 04: при настроенном ревьювере — реальный вызов LLM через ModelRouter (роль reviewer); классификация выхода НЕ меняется (fail-closed W13-001: CLEAN только сентинел «No findings.», пустой ответ → FAILED, хвост ≤ 65536 байт)",
    "ReviewBase: персистентность между прогонами (JSON, атомарная запись, fail-closed загрузка); in-memory дефолт сохранён аддитивно",
    "Без настроенного ревьювера — явный SKIP exit 0 с причиной (это НЕ проверка); конфигурация через окружение, секреты не коммитятся",
    "Тесты: subprocess-прогон гейта (mock-ревьювер: CLEAN / findings / пустой ответ), персистентность базы (перезапуск, повреждение → fail); suite оркестратора зелёный, tsc чистый"
  ],
  "rollback_strategy": "git restore .gates/04_ai_review.py orchestrator/src/gate-runner && git clean -fd orchestrator/src/gate-runner/review-base.ts orchestrator/src/gate-runner/review-base.test.ts",
  "budget": {
    "max_tokens": 24000,
    "max_cost_usd": 0.3,
    "max_attempts": 3
  },
  "human_approval": false,
  "model_role": "coder",
  "agent_report": {
    "summary": "Гейт 04 подключает живого LLM-ревьювера через ModelRouter (роль reviewer): STAPEL_AI_REVIEWER=router → llm-reviewer.ts строит manual-роутер поверх OpenAI-совместимого HttpProvider (конфиг только из env), диф от персистентной review-базы до HEAD, сырой ответ классифицируется прежним fail-closed (W13-001) без изменений. ReviewBase персистентна между прогонами: review-base.ts (JSON, атомарная запись tmp+fsync+rename, fail-closed загрузка REVIEW_BASE_LOAD_FAILED), in-memory дефолт сохранён аддитивно; на CLEAN база двигается на HEAD.",
    "changed_files": [
      ".gates/04_ai_review.py",
      "orchestrator/src/gate-runner/review-base.ts",
      "orchestrator/src/gate-runner/review-base.test.ts",
      "orchestrator/src/gate-runner/llm-reviewer.ts"
    ],
    "verification": "review-base.test.ts 16/16 (round-trip, битый JSON → ReviewBaseLoadError, advance только на CLEAN, CLI show/advance, subprocess-прогоны гейта 04 с mock-HTTP провайдером: CLEAN/FINDINGS/EMPTY/недоступный транспорт, персистентность базы через прогон, битая база → FAILED); suite оркестратора 274 pass/0 fail/18 skip; tsc чистый; без STAPEL_AI_REVIEWER/OUTPUT гейт даёт прежний явный SKIP exit 0.",
    "notes": "Роутер не менялся (используется как есть); секреты только из env по имени переменной; авария транспорта/роутера = FAILED exit 1 (fail-closed, молчание ≠ CLEAN). CI-followup (bfaf748): collectDiff получил maxBuffer 64 MiB и потолок DIFF_CAP_BYTES 512 KiB с явной нотой усечения — в shallow-клонах CI (fetch-depth=1) патч HEAD = всё дерево, дефолтный maxBuffer 1 MiB убивал git (ENOBUFS); проверено shallow-клоном 16/16 и зелёным run 50517548545."
  }
}
---

## Контекст и DoD

Полный контекст, критерии приёмки, границы и бюджет — в issue #13
(<https://github.com/ShkodnikAI/STAPEL-/issues/13>); наряд исполнен по DoD без расширения объёма.

## Исполнение

Машиночитаемый отчёт — в frontmatter (`agent_report`): что сделано, чем проверено, примечания.
Статус DONE выставлен только после зелёных тестов и tsc (см. verification в отчёте).
