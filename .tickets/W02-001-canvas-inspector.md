---
{
  "id": "W02-001",
  "wave_id": "W02_M2",
  "priority": "P0",
  "status": "DONE",
  "requires": ["W01-004"],
  "tags": ["ui", "canvas", "contracts"],
  "target_files": [
    { "path": "client/package.json", "action": "MODIFY" },
    { "path": "client/package-lock.json", "action": "CREATE" },
    { "path": "client/tsconfig.json", "action": "CREATE" },
    { "path": "client/src/schemas/validator.ts", "action": "CREATE" },
    { "path": "client/src/canvas/graph-utils.ts", "action": "CREATE" },
    { "path": "client/src/canvas/MachineCanvas.tsx", "action": "CREATE" },
    { "path": "client/src/components/inspector.ts", "action": "CREATE" },
    { "path": "client/src/components/BlockInspector.tsx", "action": "CREATE" },
    { "path": "client/src/canvas/canvas.test.ts", "action": "CREATE" }
  ],
  "forbidden_files": ["workers/billing-worker/**", "orchestrator/src/**"],
  "context_refs": ["client/src/schemas/machine-graph-v1.json", "docs/machine-graph.json", "docs/DESIGN_SPECS.md"],
  "acceptance_criteria": [
    "loadGraph отклоняет граф, не соответствующий machine-graph-v1, с SCHEMA_VALIDATION_FAILED",
    "Экспорт графа round-trip: export(load(g)) глубоко равен g",
    "Инспектор: правка node.data.config применяется иммутабельно; невалидный config отклоняется до сохранения",
    "Маппинг в узлы/рёбра React Flow сохраняет id/position/label; server-render компонентов не падает",
    "tsc --noEmit чистый; lock-файл без ML-пакетов"
  ],
  "rollback_strategy": "git restore client/package.json client/package-lock.json client/tsconfig.json client/src",
  "budget": { "max_tokens": 8000, "max_cost_usd": 0.10, "max_attempts": 3 },
  "human_approval": false,
  "model_role": "coder",
  "agent_report": {
    "summary": "L1-холст: graph-utils (load/export/updateNodeConfig с валидацией против machine-graph-v1, маппинг React Flow), MachineCanvas.tsx, инспектор (inspector.ts + BlockInspector.tsx, ошибка до сохранения). Клиентский валидатор схемы в client/src/schemas/ (уровни не смешаны; дублирование — техдолг, limitations #14). 10 тестов node:test включая server-render; tsc --noEmit чистый; lock 113 пакетов, ML 0. Amendment зависимостей (react/react-dom/reactflow + dev) раскрыт до старта.",
    "commands_run": [
      "npm install react@18 react-dom@18 reactflow; npm install --save-dev tsx typescript @types/react@18 @types/react-dom@18 @types/node (client)",
      "npx tsx --test src/canvas/canvas.test.ts — 10/10 pass",
      "npx tsc --noEmit — OK",
      "node: скан lock на ML — 0"
    ],
    "needs_info_questions": []
  }
}
---

# Наряд W02-001: холст и инспектор блоков

## Цель
L1-холст графа машины (React Flow) + инспектор конфигурации блока с валидацией
против контракта до сохранения.

## Amendment (2026-12-06, planner, ДО старта, открыто)
Зависимости client: react, react-dom, reactflow (runtime); dev: tsx, typescript,
@types/react, @types/react-dom, @types/node. Обоснование: M2 по ТЗ §16 — холст и
инспектор; reactflow — готовый холст (anti-goal «не пишем свой редактор/холст»).
Ни одна зависимость не ML; оркестратор не затрагивается.
Валидатор схемы дублируется в client/src/schemas/validator.ts: уровни L1/L2 не
смешиваются (запрет импорта orchestrator из client). Технический долг: общий
пакет валидации — отдельным нарядом (patterns/), записано в limitations.

## Правила
- Менять только target_files; выход за них — отклонение наряда до мержа.

## Отчёт
agent_report: null (заполняется при REVIEW/DONE).
