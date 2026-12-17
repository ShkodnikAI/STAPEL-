# STAPEL (Стапель)

<p align="center">
  <img src="marketing/brand/stapel-logo.png" alt="Stapel — Стапель" width="420">
</p>

Персональная фабрика софта: визуальная среда сборки AI-агентов, доводящая идею
(или принятый на доработку проект) до работающего, документированного и
монетизируемого продукта. Модель — сменный ресурс; память, контекст, артефакты
и история принадлежат пользователю.

**Статус: волны W01–W17 закрыты (M1–M10 + паттерн-волны + сверка Metalogos 0.42.0
+ техдолг W17); billing — NEEDS_INFO (решение владельца о ценах), W16-005 —
NEEDS_INFO (решение владельца — вариант B: ждём релиз Metalogos с расширением
схемы холста; на 2026-12-17 релиза с расширением нет — main Metalogos GREEN
(фикс PR #2367 смержен 17.12), поезд 19→21.12 по расписанию).** Реализованы: auth
(персистентность + HTTP-роуты register/login/logout/me), холст + инспектор,
model router (manual/priority/quota-runway), память Markdown + hot-swap,
наряды/волны/гейты, песочница + превью + компаньон, Патологоанатом + Техничка,
Tech Writer + гейты честности, скиллы, параллельные волны, дизайн/GTM-воркеры
(HTTP-сервисы), очередь внимания в App + живой фид сессий оркестратора
(мост событий failover MX-002), append-only журнал бюджета, нативный wave-runtime
Metalogos 0.42.0 (проектор нарядов → ADR-0235).
Приёмочный сценарий «идея → сайт» end-to-end НЕ прогонялся; гейты 02/03/07 —
заглушки SKIP, гейт 04 без настроенного ревьювера — явный SKIP.
Полный реестр границ: [docs/limitations.md](docs/limitations.md);
состояние и чем проверено: [docs/CONTEXT.md](docs/CONTEXT.md).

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

Требования: Node.js >= 20, npm; для инфраструктуры — Docker с compose v2.
Секреты в репозиторий не коммитятся: пароль PostgreSQL задаётся окружением.

```bash
# 1. Чистое окружение
git clone https://github.com/ShkodnikAI/STAPEL-.git && cd STAPEL-

# 2. Секрет только в окружении текущей сессии (или в .env, который не коммитится)
export POSTGRES_PASSWORD="$(openssl rand -hex 16)"

# 3. Инфраструктура: подъём с ожиданием healthcheck (нужен Docker)
npm --prefix orchestrator run compose:up     # = docker compose up -d --wait
npm --prefix orchestrator run compose:config # статическая проверка конфига

# 4. Проверки без Docker: гейты синтаксиса и ссылок
npm --prefix orchestrator run check
npm --prefix client run check

# 5. Установка зависимостей (сейчас их ноль; lock-файл фиксирует отсутствие ML-пакетов)
npm --prefix orchestrator install --package-lock-only
npm --prefix client install --package-lock-only

# 6. Остановка инфраструктуры
npm --prefix orchestrator run compose:down
```

### Чем проверено (песочница агента, 2026-12-06)

- Гейты 01 и 05: OK (JSON парсится, ссылки резолвятся).
- `npm install --package-lock-only` для client/orchestrator: lock-файлы пусты,
  ML-пакетов нет; воспроизведено на чистом клоне.
- Конфиг compose: статическая проверка (healthcheck, обязательный env-секрет,
  loopback-порт) — OK. **Runtime healthcheck НЕ проверен: в песочнице агента нет
  Docker.** Требуется прогон на машине с Docker (см. отчёт наряда W01-001).

Лицензия: Apache-2.0 (см. LICENSE).
