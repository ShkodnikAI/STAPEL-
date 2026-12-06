# STAPEL (Стапель)

Персональная фабрика софта: визуальная среда сборки AI-агентов, доводящая идею
(или принятый на доработку проект) до работающего, документированного и
монетизируемого продукта. Модель — сменный ресурс; память, контекст, артефакты
и история принадлежат пользователю.

**Статус: скелет (волна W00).** Реализации нет. Работают только гейты
`01_syntax_check` и `05_docs_links`; остальные — заглушки SKIP (см.
[docs/limitations.md](docs/limitations.md)).

- Устав: [docs/PROJECT_CHARTER.md](docs/PROJECT_CHARTER.md)
- ТЗ: [PROJECT_BRIEF.md](PROJECT_BRIEF.md)
- План волн: [docs/ROADMAP.md](docs/ROADMAP.md)
- Состояние: [docs/CONTEXT.md](docs/CONTEXT.md)
- Дизайн-токены и лого: [docs/DESIGN_SPECS.md](docs/DESIGN_SPECS.md)
- Приём проектов на доработку: [docs/ADDENDUM_01_INTAKE.md](docs/ADDENDUM_01_INTAKE.md)

## Структура (4 уровня)

- `client/` — L1 тонкий PWA-клиент, холст (граф машины как JSON)
- `orchestrator/` — L2 лёгкий оркестратор: наряды, волны, гейты, бюджет; без ML-зависимостей
- `workers/` — L3 изолированные воркеры (свои зависимости у каждого)
- `local-companion/` — Windows-компаньон: рабочая папка, Ollama, shell по allowlist
- `.tickets/`, `.gates/`, `patterns/`, `skills/`, `connectors/`, `marketing/`

## Запуск

Реализации пока нет. Инфраструктурный скелет: `docker-compose.yml` (PostgreSQL).
Секреты — только через окружение (`.env`, не коммитится).

Лицензия: Apache-2.0 (см. LICENSE).
