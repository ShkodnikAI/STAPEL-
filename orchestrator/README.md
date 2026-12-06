# orchestrator (L2)

Лёгкий оркестратор: читает граф, исполняет конвейер, управляет нарядами/волнами/
гейтами, считает бюджет. ЗАПРЕЩЕНЫ тяжёлые ML-зависимости (torch, embeddings).
С воркерами — только HTTP/JSON.

- `src/router/` — Model Router (M3)
- `src/wave-manager/` — наряды, волны, DAG, матрица блокировок (M5, M9)
- `src/gate-runner/` — исполнение .gates/manifest.yaml (M5)
- `src/budget/` — токены/стоимость/попытки, Budget Guard (M3+)
- Состояние: [CONTEXT](../docs/CONTEXT.md).
