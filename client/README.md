# client (L1)

Тонкий PWA-клиент: рисует UI, хранит граф машины как JSON. Не знает о LLM,
векторах и БД. Холст — React Flow (зависимость добавляется нарядом M2).

- `src/schemas/` — JSON-схемы контрактов (machine-graph, ticket), источник истины.
- `src/canvas/`, `src/components/` — скелет, наполняется нарядами.
- Состояние: [CONTEXT](../docs/CONTEXT.md).
