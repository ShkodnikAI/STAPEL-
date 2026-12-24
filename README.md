# STAPEL (Стапель)

<p align="center">
  <img src="marketing/brand/stapel-logo.png" alt="Stapel — Стапель" width="420">
</p>

Персональная фабрика софта: визуальная среда сборки AI-агентов, доводящая идею
(или принятый на доработку проект) до работающего, документированного и
монетизируемого продукта. Модель — сменный ресурс; память, контекст, артефакты
и история принадлежат пользователю.

**Статус: волны W01–W17 закрыты (M1–M10 + паттерн-волны + сверка Metalogos
+ техдолг W17); **W16-005 закрыт 2026-12-23**: Metalogos опубликовал **v0.43.0**
с расширением схемы холста (№1106/MX-007, canvas-диалект ADR-0238), пин intake
поднят v0.42.0 → **v0.43.0** (SHA256 `365d6d9d…` сверена релизным SHA256SUMS и
фактом загрузки), round-trip нашего холста зелёный на реальном бинаре — холст,
схема и экспорт НЕ менялись;** W18 исполнена частично (2026-12-19): DONE W18-001/003/004/005/006
+ внеочередной W18-009 (разведка OpenSpec), W18-002 PENDING (приёмочный сценарий
— нужен человек), W18-007 BLOCKED (requires W18-002); billing — NEEDS_INFO
(решение владельца о ценах), W16-005 — DONE (решение владельца — вариант B
исполнен: релиз Metalogos с расширением схемы холста вышел 2026-12-23). Сверка 2026-12-20 (W19-009): исполнять
наряды можно; переход 2026-12-23 проверен живьём на новом пине (orchestrator
319/319 c MLOG_BIN **0.43.0**, client 62/62, design 32/32, gtm 19/19, autopsy 13/13,
docs 8/8, companion 6/6, tsc чистый в 7 проектах, vite build OK, runner 11 гейтов PASS,
наряды 82/82 VALID).
W19 исполнена по диспатчу (docs/DISPATCH.md, 2026-12-19): DONE W19-001 CI GitHub
Actions (гейты 01–11 + suite на push/PR), W19-002 живой LLM-ревьювер гейта 04 +
персистентная review-база, W19-003 общий пакет валидации схем, W19-004 quota
opt-in поллинг + планировщик resume, W19-005 verifiedSwap opt-in в WaveRunner,
W19-006 лого владельца в README, W19-007 docs; orchestrator 292 pass / 0 fail,
client 61/61, runner 11 гейтов PASS.**
W20 исполнена по решению владельца в issue #20 (2026-12-24, рекомендации R1–R3
openspec-recon): конвенция **Spec Delta** (docs/SPEC_DELTA.md — дельты поведения
в телах нарядов без изменения ticket-v1), каталог живых спеков **docs/specs**
(auth / sessions-feed / gates / design-contract, сценарии↔тесты 1:1), машинные
коды gate-runner (docs/GATE_CODES.md; `code=` и `verdict_code` в CLI runner);
orchestrator 309 pass / 0 fail / 19 skip без MLOG_BIN, runner 11 гейтов PASS,
наряды 86/86 VALID.
Реализованы: auth (персистентность + HTTP-роуты register/login/logout/me +
форма входа/регистрации AuthGate в App), холст + инспектор,
model router (manual/priority/quota-runway), память Markdown + hot-swap,
наряды/волны/гейты (02/03/07 — реальные проверки с W18-001), песочница + превью
+ компаньон, Патологоанатом + Техничка, Tech Writer + гейты честности, скиллы,
параллельные волны, дизайн/GTM-воркеры (HTTP-сервисы; дизайн-движки — контракт
адаптеров + детерминированный референсный адаптер, POST /adapt), очередь внимания
в App + живой фид сессий оркестратора (мост событий failover MX-002; с W18-004 —
персональный по cookie-сессии и персистентный), append-only журнал бюджета,
нативный wave-runtime Metalogos 0.43.0 (проектор нарядов → ADR-0235, холст → ADR-0238), MX-004
(session_auth mlog serve) проверен живым прогоном 16/16.
Приёмочный сценарий «идея → сайт» end-to-end НЕ прогонялся (W18-002 — нужен
человек: Docker/DEC-002/визуальная приёмка); гейт 04 с W19-002 вызывает живого
LLM-ревьювера через ModelRouter (STAPEL_AI_REVIEWER=router, конфиг из env), а без
настроенного ревьювера по-прежнему даёт явный SKIP (это не проверка).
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
