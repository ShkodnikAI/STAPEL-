---
{
  "id": "W01-003",
  "wave_id": "W01_M1",
  "priority": "P0",
  "status": "DONE",
  "requires": ["W01-001"],
  "tags": ["artifacts", "docs"],
  "target_files": [
    { "path": "orchestrator/src/artifacts/store.ts", "action": "CREATE" },
    { "path": "orchestrator/src/artifacts/store.test.ts", "action": "CREATE" },
    { "path": "workers/docs-worker/src/scaffold.ts", "action": "CREATE" }
  ],
  "forbidden_files": ["workers/billing-worker/**", "orchestrator/src/auth/**"],
  "context_refs": ["docs/PROJECT_CHARTER.md", "PROJECT_BRIEF.md"],
  "acceptance_criteria": [
    "Создание проекта генерирует docs/ со скелетом и перекрёстными ссылками",
    "Гейт 05_docs_links зелёный на сгенерированном дереве",
    "Артефакты коммитятся в репозиторий пользователя, а не в БД",
    "Защита от выхода путей за корень проекта (path escape)"
  ],
  "rollback_strategy": "git restore orchestrator/src/artifacts workers/docs-worker/src",
  "budget": { "max_tokens": 6000, "max_cost_usd": 0.08, "max_attempts": 3 },
  "human_approval": false,
  "model_role": "coder",
  "agent_report": {
    "summary": "scaffold.ts (docs-worker): 4 файла docs/ с перекрёстными ссылками и маркировкой гипотез; CLI записи. store.ts (L2): writeProject с защитой ARTIFACT_PATH_ESCAPE, commit в git репозитория проекта (не БД), trackedFiles. 4 теста store — зелёные. End-to-end: scaffold во временный проект → гейт 05 на сгенерированном дереве (17 ссылок, 0 битых) → commit hash b45fd20e, docs в ls-files. Amendment (тесты в target) раскрыт до старта.",
    "commands_run": [
      "npx tsx --test src/artifacts/store.test.ts — 4/4 pass",
      "npx tsx workers/docs-worker/src/scaffold.ts <tmp>/proj",
      "bash .gates/05_docs_links.sh на сгенерированном дереве — 17 ссылок, 0 битых",
      "npx tsx -e: ArtifactStore.commit — hash b45fd20e, tracked docs/*",
      "bash .gates/01_syntax_check.sh",
      "bash .gates/05_docs_links.sh"
    ],
    "needs_info_questions": []
  }
}
---

# Наряд W01-003: хранилище артефактов

## Цель
Репозиторий проекта как единый источник истины: генерация docs-скелета (L3 docs-worker)
и запись+коммит артефактов (L2 artifacts store). Уровни не смешиваются: store принимает
FileSpec[] (контракт HTTP/JSON с воркером), тесты store используют собственные фикстуры.

## Amendment (2026-12-06, planner, ДО старта, открыто)
target_files += orchestrator/src/artifacts/store.test.ts (CREATE): тесты как evidence.
Новых зависимостей нет (node:fs, node:child_process + git).

## Правила
- Менять только target_files; выход за них — отклонение наряда до мержа.

## Отчёт
agent_report: null (заполняется при REVIEW/DONE).
