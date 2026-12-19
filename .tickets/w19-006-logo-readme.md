---
{
  "id": "W19-006",
  "wave_id": "W19",
  "priority": "P0",
  "status": "DONE",
  "requires": [],
  "tags": [
    "wave-w19"
  ],
  "target_files": [
    {
      "path": "marketing/brand/stapel-logo.png",
      "action": "CREATE"
    },
    {
      "path": "docs/DESIGN_SPECS.md",
      "action": "MODIFY"
    }
  ],
  "forbidden_files": [
    "client/src/**",
    "orchestrator/src/**"
  ],
  "acceptance_criteria": [
    "README отображает растровый локап владельца по существующей ссылке marketing/brand/stapel-logo.png",
    "Файл — валидный PNG 2172×724, факт внесён в таблицу ассетов DESIGN_SPECS §3"
  ],
  "rollback_strategy": "git restore -- . && git clean -fd по новым файлам наряда",
  "budget": {
    "max_tokens": 4000,
    "max_attempts": 2
  },
  "human_approval": false,
  "model_role": "documenter",
  "agent_report": {
    "summary": "Лого владельца (золотой монограммный локап, 2172×724 PNG) залито в marketing/brand/stapel-logo.png — путь, на который README уже ссылается (коммит владельца 98cab06); битый плейсхолдер 105 байт заменён реальным файлом; факт добавлен в таблицу ассетов DESIGN_SPECS §3.",
    "changed_files": [
      "marketing/brand/stapel-logo.png",
      "docs/DESIGN_SPECS.md"
    ],
    "verification": "PNG-заголовок проверен (2172×724, 348966 байт); изображение просмотрено агентом: знак-гексагон + wordmark STAPEL на светлом фоне (палитра §1); ссылка README строка 4 указывает на этот путь; гейт 05 ссылки не ломает (png не сканируется).",
    "notes": "Векторные ассеты §3 не тронуты; растр — только для README/GitHub, как распорядился владелец."
  }
}
---

## Контекст и DoD

Диспатч волны: docs/DISPATCH.md (порядок по приоритету issue, заблокированная
полоса, следующий шаг). Наряд исполнен по DoD без расширения объёма (ТЗ §17.2).
Машиночитаемый отчёт — в frontmatter (`agent_report`).
