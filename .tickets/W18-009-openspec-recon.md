---
{
  "id": "W18-009",
  "wave_id": "W18_RECON",
  "priority": "P1",
  "status": "DONE",
  "tags": ["recon", "process", "openspec", "spec-driven"],
  "target_files": [
    { "path": "docs/research/openspec-recon.md", "action": "CREATE" }
  ],
  "forbidden_files": ["orchestrator/src/**", "client/**", "workers/**", ".gates/**", "marketing/**"],
  "context_refs": ["PROJECT_BRIEF.md", ".tickets/W12-001-mjolnir-recon.md", "docs/limitations.md"],
  "acceptance_criteria": [
    "Изучение Fission-AI/OpenSpec с пином коммита (SHA + дата) и паспортом (версия, лицензия, масштаб dogfooding)",
    "Ядро модели изложено по первоисточникам (concepts/agent-contract/cli): specs+changes, delta-спеки ADDED/MODIFIED/REMOVED, schema.yaml-граф артефактов, archive-merge, validate-семантика, каталог диагностических кодов",
    "Матрица сопоставления со STAPEL: аналог ↔ gap; минимум 2 конкретных GAP с рекомендациями и стоимостью внедрения",
    "Рекомендации не внедряются кодом в этом наряде (только отчёт); решения по R1-R4 — за владельцем (NEEDS_INFO-вопросы в agent_report)",
    "Ограничения разведки раскрыты честно (что НЕ читалось, CLI не запускался); чужой код в репо не копировался"
  ],
  "rollback_strategy": "git restore docs/research/openspec-recon.md .tickets/W18-009-openspec-recon.md 2>/dev/null; rm -f docs/research/openspec-recon.md .tickets/W18-009-openspec-recon.md",
  "budget": { "max_tokens": 12000, "max_cost_usd": 0.15, "max_attempts": 2 },
  "human_approval": false,
  "model_role": "researcher",
  "agent_report": {
    "summary": "Разведка OpenSpec по распоряжению владельца (чат 2026-12-19). Изучен публичный репо Fission-AI/OpenSpec @ b63cc4f (v2.4.1, MIT): spec-driven фреймворк для AI-агентов — живые спеки (Requirement+Scenario, RFC-2119) как источник правды, изменения-папки с delta-спеками ADDED/MODIFIED/REMOVED, граф артефактов proposal→specs→design→tasks в schema.yaml, archive-merge дельт в спеки, структурный validate (нулевая дельта отклоняется без skip_specs:true), машинный агентский контракт (--json один документ, exit-коды, ~60 диагностических кодов, честный archive:null). Dogfooding: 48 доменов спеков, 113 архивных изменений. Сопоставление со STAPEL: наряды ticket-v1 сильнее по контролю (бюджеты/forbidden/аппрув), гейты сильнее их validate (семантические), НО два GAP: (1) нет живых спеков поведения — acceptance-критерии умирают с нарядом, (2) статусы fail-closed — конвенция в прозе, а не машинный каталог кодов. Рекомендации: R1 delta-spec секция в markdown-теле наряда (внедрение БЕЗ изменения ticket-v1 схемы), R2 docs/specs/<domain>/spec.md для отгруженных доменов (auth, sessions-feed, gates, design-contract; сценарии 1:1 из существующих тестов), R3 каталог диагностических кодов гейтов, R4 аналог validate --archived [гипотеза]. НЕ перенимаем: философию no-phase-gates (противоречит ТЗ §17), CLI как зависимость (ТЗ §17.8), Stores (преждевременно). Отчёт: docs/research/openspec-recon.md; ограничения раскрыты (§6): CLI не запускался, src/*.ts построчно не читался, docs-lab не изучался. Код не копировался.",
    "commands_run": [
      "git clone --depth 1 https://github.com/Fission-AI/OpenSpec.git /tmp/openspec — OK, HEAD b63cc4fb9a9c57b3685d2189113107eefca8ffcb (2026-12-19T02:19:35Z)",
      "чтение: README.md, docs/concepts.md (631 строк), docs/agent-contract.md (150 строк), docs/cli.md (таблица команд + секция validate), package.json, schemas/spec-driven/ (состав), структура src/ (find), AGENTS.md (0 байт)",
      "статистика dogfooding: openspec/specs — 48 доменов, openspec/changes — 6 активных, changes/archive — 113"
    ],
    "needs_info_questions": [
      "R1: вводить ли конвенцию «Spec Delta» в markdown-тело нарядов (без изменения ticket-v1 схемы)? Рекомендация [ГИПОТЕЗА]: да, пилот на волне W19.",
      "R2: ставить ли наряд documenter на docs/specs/ (backfill auth/sessions-feed/gates/design-contract из существующих тестов)?",
      "R3: ставить ли наряд coder на каталог диагностических кодов gate-runner (синергия с W19-001 CI и W19-002 LLM-ревью)?"
    ]
  }
}
---

# Наряд W18-009: разведка OpenSpec (вне очереди по запросу владельца)

## Цель
Изучить https://github.com/Fission-AI/openspec и оценить применимость его
механизмов к STAPEL. Основание: распоряжение владельца в чате 2026-12-19.

## Объём
Только исследование и отчёт: паспорт, ядро модели, матрица сопоставления
со STAPEL, рекомендации R1-R5 с решениями владельца, честные ограничения.
Внедрение рекомендаций — отдельные наряды после аппрува. Прецедент процесса:
W12-001 (mjolnir-recon); отличие: OpenSpec — MIT-фреймворк конвенций,
карантинный прогон кода не требовался (CLI не запускался), код не копировался.

## Отчёт
agent_report заполнен выше; отчёт — docs/research/openspec-recon.md.
