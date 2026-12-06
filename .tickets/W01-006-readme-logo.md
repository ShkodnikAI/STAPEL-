---
{
  "id": "W01-006",
  "wave_id": "W01_M1",
  "priority": "P2",
  "status": "DONE",
  "requires": [],
  "tags": ["docs", "brand"],
  "target_files": [
    { "path": "README.md", "action": "MODIFY" }
  ],
  "forbidden_files": ["workers/billing-worker/**", "orchestrator/src/auth/**"],
  "context_refs": ["docs/PROJECT_CHARTER.md", "docs/DESIGN_SPECS.md"],
  "acceptance_criteria": [
    "README содержит логотип относительной ссылкой на marketing/brand/stapel-logo.svg",
    "Файл изображения резолвится в дереве репозитория",
    "Гейт 05_docs_links зелёный"
  ],
  "rollback_strategy": "git restore README.md",
  "budget": { "max_tokens": 1000, "max_cost_usd": 0.01, "max_attempts": 1 },
  "human_approval": true,
  "model_role": "documenter",
  "agent_report": {
    "summary": "Логотип добавлен в шапку README центрированным img width=420, относительный путь marketing/brand/stapel-logo.svg. Основание: распоряжение владельца в чате. Проверено: наличие файла, гейт 05.",
    "commands_run": [
      "test -f marketing/brand/stapel-logo.svg",
      "bash .gates/05_docs_links.sh"
    ],
    "needs_info_questions": []
  }
}
---

# Наряд W01-006: лого в README

## Цель
Добавить утверждённый логотип (локап №2) в шапку README.

## Основание
Прямое распоряжение владельца в чате 2026-12-06: «добавь лого в readme».
human_approval: true считается полученным этим распоряжением.

## Отчёт
agent_report: null (заполняется при REVIEW/DONE).
