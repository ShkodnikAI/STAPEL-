# 🏭 МАСТЕРСКАЯ (Workshop) — Техническое задание для агентной среды

> **Назначение документа:** Единый источник истины для агентной среды, которая должна создать скелет проекта «Мастерская» — кроссплатформенного веб-приложения для сборки AI-агентов.
>
> **Версия:** 1.0.0
> **Дата:** 2026-12-06
> **Статус:** Готово к передаче в агентную среду

---

## 📑 Навигация

- [Раздел 0. Мастер-промпт проекта](#раздел-0-мастер-промпт-проекта)
- [Раздел 1. JSON-схемы контрактов](#раздел-1-json-схемы-контрактов)
  - [1.1 Граф Машины](#11-граф-машины-machine-graph)
  - [1.2 Наряд (Ticket)](#12-наряд-ticket)
  - [1.3 Пример валидного наряда](#13-пример-валидного-наряда)
- [Раздел 2. Промпты специализированных агентов](#раздел-2-промпты-специализированных-агентов)
  - [2.1 Tech Writer Agent](#21-tech-writer-agent)
  - [2.2 GTM Agent](#22-gtm-agent)
- [Раздел 3. Паттерны и скиллы](#раздел-3-паттерны-и-скиллы)
  - [3.1 PaywallGate (монетизация)](#31-paywallgate-монетизация)
  - [3.2 Скилл monetization-paywall](#32-скилл-monetization-paywall)
- [Раздел 4. Гейты и профили строгости](#раздел-4-гейты-и-профили-строгости)
- [Раздел 5. Структура репозитория](#раздел-5-структура-репозитория)
- [Раздел 6. Первое задание агенту](#раздел-6-первое-задание-агенту)

---

# Раздел 0. Мастер-промпт проекта

```text
=====================================================================
ПРОЕКТ: «МАСТЕРСКАЯ» (рабочее имя: Workshop)
Тип: кроссплатформенное веб-приложение с аутентификацией
Назначение: визуальная среда сборки AI-агентов для создания software
=====================================================================

## 0. МИССИЯ

Дать одному человеку возможность довести идею до работающего,
документированного и монетизируемого продукта, собирая под задачу
собственную «машину» из сменных блоков: моделей, памяти, песочниц,
дизайн-движков, коннекторов, скиллов.

Принцип: МОДЕЛЬ — СМЕННЫЙ РЕСУРС. ПАМЯТЬ, КОНТЕКСТ, АРТЕФАКТЫ И
ИСТОРИЯ ПРИНАДЛЕЖАТ ПОЛЬЗОВАТЕЛЮ И ХРАНЯТСЯ В ЕГО РЕПОЗИТОРИИ.

## 1. БОЛИ, КОТОРЫЕ ОБЯЗАНЫ БЫТЬ ЗАКРЫТЫ (приёмка по ним)

B1.  Санкции/блокировки/лимиты провайдера обрывают работу и запирают
     контекст. → Смена модели в один клик + автоматический fallback,
     без миграции проекта и без потери состояния.
B2.  Модель «выдумывает проблемы» и героически сжигает бюджет. →
     Узкие наряды, лимиты токенов на наряд, роли моделей, бюджет-стоп.
B3.  Идеи абстрактны; сразу прыгают в код. → Обязательный этап
     структурированного опроса и Устава проекта.
B4.  Велосипеды изобретают заново. → Конкурентная разведка +
     Патологоанатом + Техничка (библиотека паттернов).
B5.  Чужие README выдают желаемое за действительное. → Вердикт
     «годнота/частично/мусор» по КОДУ, а не по описанию.
B6.  Юридические риски заимствований. → Clean-room процесс +
     полная история происхождения каждого паттерна.
B7.  Неверный выбор стека = месяцы потерь. → Архитектор Технологий,
     Metalogos-first, план доработки Metalogos.
B8.  Дизайн натягивают на готовый код и урезают функционал. →
     Дизайн-спецификация ДО кода, обязательная для кодера.
B9.  Параллельные агенты затирают код друг друга. → Наряды,
     матрица блокировок файлов, изолированные worktree.
B10. Документация, монетизация и продвижение забываются. →
     Авто-блоки после каждой волны, честность через гейты.

## 2. АРХИТЕКТУРА: 4 УРОВНЯ (микро-ядро, всё сменяемо)

L1 КЛИЕНТ (тонкий): рисует UI, хранит граф машины как JSON.
    Не знает о LLM, векторах, БД. PWA: Windows / iOS / Android.
L2 ОРКЕСТРАТОР (лёгкий): читает граф, исполняет конвейер,
    управляет нарядами/волнами/гейтами, считает бюджет.
    БЕЗ тяжёлых ML-зависимостей. Общается с L3 только по HTTP/JSON.
L3 ВОРКЕРЫ (изолированные плагины): каждый делает одну вещь.
    model-router, memory, sandbox, autopsy, docs, billing, gtm,
    design, research. Падение воркера не роняет систему.
L4 ХРАНИЛИЩЕ: PostgreSQL (пользователи, проекты, графы, метрики) +
    файловая система репозитория проекта (артефакты, docs, паттерны).

ЗАПРЕТ: смешивать уровни. Тяжёлые зависимости (torch, embeddings)
живут ТОЛЬКО внутри своего воркера со своим requirements/lock.

## 3. ЛОКАЛЬНЫЙ КОМПАНЬОН (Windows)

Отдельный лёгкий сервис на машине пользователя. Даёт веб-приложению
доступ к рабочей папке (по умолчанию D:\AI_projectS\), к локальным
моделям (Ollama) и к shell. Строгий allowlist путей, подтверждение
критичных действий, журнал. Мобильные клиенты работают через облачный
оркестратор; при появлении ПК задача передаётся компаньону.

## 4. ЕДИНЫЙ ИСТОЧНИК ИСТИНЫ (артефакты в репозитории)

docs/PROJECT_CHARTER.md      — цель, аудитория, уровень пользователя,
                               название, лого, стиль, монетизация, УТП
docs/COMPETITIVE_ANALYSIS.md — аналоги, доказательства, отличия, риски
docs/TECH_STACK_DECISION.md  — стек и обоснование
docs/METALOGOS_EXTENSIONS.md — чего не хватает в Metalogos + план
docs/DESIGN_SPECS.md         — токены, карта компонентов, экраны
docs/MONETIZATION.md         — тарифы, entitlement-матрица, провайдер
docs/limitations.md          — что РЕАЛЬНО не работает (честный реестр)
docs/ROADMAP.md              — волны и цели
docs/CONTEXT.md              — сжатое текущее состояние (для модели)
docs/MEMORY.md               — долгоживущие факты и решения
CHANGELOG.md                 — по нарядам
.tickets/*.md                — наряды (YAML frontmatter + Markdown)
.gates/manifest.yaml         — реестр проверок
patterns/**                  — Техничка (паттерны + юридическая история)
marketing/**                 — активы продвижения

ПРАВИЛО КОНТЕКСТА: модели передаётся docs/CONTEXT.md + нужный срез
docs + тело наряда. Полная история чата НЕ передаётся никогда.

## 5. КОНВЕЙЕР (стадии, каждая = сменяемый блок)

S1  Архитектор Идей      → PROJECT_CHARTER.md
    Адаптивный опрос: уровень пользователя (новичок/профи/птичий язык).
    Название, лого, стиль, аудитория, монетизация, границы V1.
    Промпт опросного листа сохраняется и версионируется.
S2  Конкурентный Разведчик → COMPETITIVE_ANALYSIS.md
    GitHub / продуктовые каталоги / патентный поиск. Общие паттерны,
    уникальные фишки, жалобы пользователей, юридические риски.
S3  Патологоанатом (on-demand, stateless, в любой момент)
    Вход: URL репо | ZIP | локальная папка | URL сайта | кусок кода.
    Оценка по 5 критериям (архитектура, качество, безопасность,
    производительность, docs/тесты) → вердикт:
    ≥4.0 ГОДНОТА | 2.5–3.9 ЧАСТИЧНО | <2.5 МУСОР (в антипаттерны).
    Извлечение паттернов через Clean Room → patterns/**.
S4  Архитектор Технологий → TECH_STACK_DECISION.md
    Metalogos-first. Аудит: что есть / чего нет / план доработки.
    Максимизация переиспользования Metalogos между проектами.
S5  Дизайн-Оркестратор → DESIGN_SPECS.md
    Выбор движка: внешний AI-UI генератор | внутренний генератор на
    компонентах Metalogos | мудборд/референсы. Любой вывод
    нормализуется в единый формат токенов и карты компонентов.
S6  Инициализатор Среды → репозиторий
    Repo: локально | GitHub/GitLab | гибрид.
    Sandbox: Metalogos | WebContainers | Docker.
    Server: localhost | VPS | PaaS. Генерит конфиги и CI-скелет.
    Записывает ВСЕ артефакты S1–S5 в docs/.
S7  Кодинг и Оркестрация → наряды, волны, мерж (см. §6–§8)
S8  Пост-процессоры волны: Tech Writer → Monetization → GTM
S9  Релиз: тег, метрики, анонс, бюджет-отчёт

## 6. НАРЯД (атомарная единица работы)

Файл .tickets/<wave>-<num>-<slug>.md
YAML frontmatter (машинное) + Markdown (смысловое):
  id, wave_id, priority(P0|P1|P2), status(PENDING|IN_PROGRESS|
  REVIEW|DONE|FAILED), requires[], tags[],
  target_files[{path,action}], forbidden_files[],
  context_refs[], acceptance_criteria[], rollback_strategy,
  budget{max_tokens,max_cost,max_attempts}, human_approval, model_role

ПРАВА АГЕНТА: менять только target_files. Попытка выйти за них —
отклонение наряда до мержа. Не может выполнить пункт → STOP +
NEEDS_INFO, а не импровизация. Завершение = status REVIEW + отчёт.

## 7. ВОЛНЫ И ПАРАЛЛЕЛИЗМ

1. Менеджер строит DAG по requires[].
2. Intersection Check: пересечение target_files → строго последовательно.
3. Нет пересечений → изолированные git worktree, разные модели,
   параллельно.
4. Все наряды волны прошли гейты → атомарный мерж ветки волны.
5. Конфликт или провал → волна FAILED, эскалация.
Волна не считается готовой частично.

## 8. ГЕЙТЫ И ПОЛЗУНОК СТРОГОСТИ

.gates/manifest.yaml: id, script, args, timeout_sec,
severity(BLOCKING|WARNING), description.
Скрипты только читают (кроме автоформаттера), возвращают exit code.
Провал BLOCKING → наряд FAILED, stderr возвращается агенту,
до budget.max_attempts попыток, затем человеку.

ПРОФИЛИ:
  Спидран     — 1 наряд на волну, синтаксис, автомерж.
  Продакшн    — линтер + тесты + AI-review + docs-гейты, автомерж при успехе.
  Metalogos   — полный конвейер, безопасность, метрики, ручной аппрув.
Добавление проверки = новый скрипт + строка в манифесте. Ядро не менять.

## 9. МОДЕЛИ: ТРИ РЕЖИМА

Manual        — жёсткий выбор модели на наряд/роль.
Priority      — цепочка fallback: 429/403/5xx/timeout → следующая.
                Circuit Breaker: провайдер помечается недоступным,
                задача продолжается на резерве, уведомление в UI.
Smart Router  — классификация задачи → роль → модель:
                planner | coder | reviewer | documenter | researcher |
                billing-coder | router(дешёвая).
Hot-Swap: пауза → смена модели/памяти/песочницы → продолжение с
того же состояния. Никакой пересборки приложения.

## 10. ПАМЯТЬ И СЖАТИЕ (сменные блоки, интерфейс IMemoryProvider)

Методы: load_context(task), append_observation(), compress(),
        search(query), flush(), stats().
Провайдеры: Markdown (CONTEXT.md/MEMORY.md) | Vector (RAG) |
            Graph | внешний сервис.
Сжатие: при достижении порога — суммаризация старых ходов дешёвой
моделью, последние N токенов нетронуты. Перед сжатием — flush на диск.
Затухание: score = exp(-lambda*days) * (1+ln(access_count+1)),
фоновая evictions, жёсткий пол по возрасту.
Смена провайдера не теряет данные: экспорт/импорт в нейтральный формат.

## 11. ПЛАГИНЫ

skills/     — YAML-манифест (id, trigger, requires_docs, provides,
              protected_paths, gates, model_role) + реализация.
connectors/ — внешние системы (Git, платежи, чаты, shell, дизайн-API).
Агент может предложить новый скилл из повторяющегося паттерна
работы; регистрация только после утверждения человеком.

## 12. МЕТАЛОВОС-FIRST

Проекты по умолчанию строятся на Metalogos. Если функционала нет:
не обходить костылём, а создать наряд в METALOGOS_EXTENSIONS.md,
реализовать через паттерн из Технички, задокументировать, вернуть
в основной репозиторий. Общие компоненты живут в Metalogos,
а не копипастой по проектам.

## 13. НАБЛЮДАЕМОСТЬ И БЮДЖЕТ

На каждый наряд/волну/проект: input/output токены, стоимость,
время, число попыток, какая модель, какие гейты упали.
Budget Guard: превышение лимита → пауза + предложение дешёвой модели.
Анти-«героизм»: если дифф выходит за target_files или превышает
разумный объём для наряда — стоп и запрос подтверждения.

## 14. ЧЕСТНОСТЬ КАК ИНЖЕНЕРНОЕ СВОЙСТВО

Любое утверждение (в docs, в маркетинге, в отчёте агента) обязано
иметь evidence: файл, тест, наряд, метрика. Гейты docs_claims и
gtm_honesty блокируют недоказанные заявления. Реестр ограничений
docs/limitations.md обязателен и обновляется каждой волной.

## 15. ЧТО НЕ ДЕЛАЕМ (anti-goals MVP)

— Не форкаем VS Code и не пишем свой редактор (Monaco/готовый).
— Не пишем свою векторную БД и свои эмбеддинги.
— Не делаем монолит: никакого torch в оркестраторе.
— Не делаем 50 скиллов до первого работающего конвейера.
— Не делаем нативные приложения до PWA.

## 16. MVP (порядок сборки, каждый шаг проверяем)

M1 Аутентификация + проект + репозиторий артефактов (docs/).
M2 Холст (граф машины в JSON) + инспектор блоков.
M3 Model Router: manual + priority fallback + учёт токенов.
M4 Память Markdown: CONTEXT.md, сжатие, hot-swap провайдера.
M5 Наряды + волны (последовательно) + 1 гейт + мерж.
M6 Песочница + превью + локальный компаньон Windows.
M7 Патологоанатом (URL репо → вердикт) + Техничка.
M8 Tech Writer + гейты честности.
M9 Параллельные worktree + матрица блокировок.
M10 Дизайн-Оркестратор, Монетизация, GTM, аналитика/бюджет.

КРИТЕРИЙ ПРИЁМКИ MVP: пройти сценарий «идея → сайт» и на середине
принудительно оборвать основную модель — работа продолжается на
резервной без потери контекста, docs и CHANGELOG обновлены,
бюджет показан, мерж возможен только после зелёных гейтов.

## 17. ПРАВИЛА ДЛЯ АГЕНТОВ, РАБОТАЮЩИХ НАД ЭТИМ ПРОЕКТОМ

1. Сначала читать docs/ проекта, потом код. Не начинать с чистого листа.
2. Один наряд = одна узкая задача. Не расширять объём молча.
3. Не менять файлы вне target_files. Не трогать src/billing/** без тега.
4. Не добавлять зависимость без наряда и обоснования.
5. Любое «сделано» подкреплять проверкой (тест/гейт/команда).
6. Не хватает данных — NEEDS_INFO, а не догадка.
7. Обновлять docs/CONTEXT.md после каждого завершённого шага.
8. Тяжёлые библиотеки — только в свой воркер.
9. Отчёт в конце наряда: что изменено, чем проверено, что осталось.
10. Язык общения — русский; термины — из Устава проекта.
=====================================================================
```

---

# Раздел 1. JSON-схемы контрактов

## 1.1 Граф Машины (Machine Graph)

> Контракт между Уровнем 1 (Frontend-холст) и Уровнем 2 (Оркестратор).

```json
{
  "$schema": "http://json-schema.org/draft-07/schema#",
  "$id": "https://workshop.ai/schemas/machine-graph-v1.json",
  "title": "Machine Graph",
  "description": "Визуальная конфигурация AI-машины для конкретного проекта",
  "type": "object",
  "required": ["id", "version", "metadata", "nodes", "edges"],
  "additionalProperties": false,
  "properties": {
    "id": {
      "type": "string",
      "description": "Уникальный ID конфигурации машины",
      "pattern": "^[a-z0-9-]+$"
    },
    "version": {
      "type": "string",
      "const": "1.0.0"
    },
    "metadata": {
      "type": "object",
      "required": ["rigor_profile", "project_name"],
      "additionalProperties": false,
      "properties": {
        "project_name": { "type": "string" },
        "rigor_profile": {
          "type": "string",
          "enum": ["speedrun", "production", "metalogos"],
          "description": "Уровень строгости CI-гейтов и проверок"
        },
        "default_fallback_model": { "type": "string" }
      }
    },
    "nodes": {
      "type": "array",
      "description": "Блоки на холсте",
      "items": {
        "type": "object",
        "required": ["id", "type", "position", "data"],
        "additionalProperties": false,
        "properties": {
          "id": { "type": "string", "pattern": "^node-[a-z0-9-]+$" },
          "type": {
            "type": "string",
            "enum": [
              "model_router", "memory_provider", "sandbox",
              "design_orchestrator", "pathologist", "tech_writer",
              "monetization_gate", "gtm_agent", "project_initializer"
            ]
          },
          "position": {
            "type": "object",
            "required": ["x", "y"],
            "properties": {
              "x": { "type": "number" },
              "y": { "type": "number" }
            }
          },
          "data": {
            "type": "object",
            "description": "Конфигурация конкретного блока (зависит от type)",
            "properties": {
              "label": { "type": "string" },
              "config": { "type": "object" }
            }
          }
        }
      }
    },
    "edges": {
      "type": "array",
      "description": "Связи между блоками (поток данных/управления)",
      "items": {
        "type": "object",
        "required": ["id", "source", "target"],
        "additionalProperties": false,
        "properties": {
          "id": { "type": "string", "pattern": "^edge-[a-z0-9-]+$" },
          "source": { "type": "string", "description": "ID исходного узла" },
          "target": { "type": "string", "description": "ID целевого узла" },
          "sourceHandle": { "type": "string" },
          "targetHandle": { "type": "string" }
        }
      }
    }
  }
}
```

## 1.2 Наряд (Ticket)

> Контракт для валидации задачи. Если агент генерирует или обновляет наряд, и он не проходит эту схему, Оркестратор отклоняет действие с ошибкой `SCHEMA_VALIDATION_FAILED`.

```json
{
  "$schema": "http://json-schema.org/draft-07/schema#",
  "$id": "https://workshop.ai/schemas/ticket-v1.json",
  "title": "Naryad (Ticket)",
  "description": "Атомарная единица работы для AI-агента",
  "type": "object",
  "required": [
    "id", "wave_id", "priority", "status", "target_files",
    "forbidden_files", "acceptance_criteria", "budget", "model_role"
  ],
  "additionalProperties": false,
  "properties": {
    "id": {
      "type": "string",
      "description": "Уникальный ID наряда, например W01-003",
      "pattern": "^[A-Z0-9]+-[0-9]{3,4}$"
    },
    "wave_id": {
      "type": "string",
      "description": "ID волны, к которой принадлежит наряд"
    },
    "priority": {
      "type": "string",
      "enum": ["P0", "P1", "P2"],
      "description": "P0: блокирующий, P1: высокий, P2: обычный"
    },
    "status": {
      "type": "string",
      "enum": ["PENDING", "IN_PROGRESS", "REVIEW", "DONE", "FAILED", "NEEDS_INFO"],
      "description": "Текущий статус жизненного цикла"
    },
    "requires": {
      "type": "array",
      "items": { "type": "string" },
      "description": "ID нарядов, которые должны быть в статусе DONE перед стартом этого"
    },
    "tags": {
      "type": "array",
      "items": { "type": "string" },
      "description": "Теги для маршрутизации, например: ['billing', 'ui', 'security']"
    },
    "target_files": {
      "type": "array",
      "description": "Единственные файлы, которые агент ИМЕЕТ ПРАВО изменять",
      "items": {
        "type": "object",
        "required": ["path", "action"],
        "additionalProperties": false,
        "properties": {
          "path": { "type": "string" },
          "action": { "type": "string", "enum": ["CREATE", "MODIFY", "DELETE"] }
        }
      }
    },
    "forbidden_files": {
      "type": "array",
      "description": "Файлы или директории, которые агенту ЗАПРЕЩЕНО трогать",
      "items": { "type": "string" }
    },
    "context_refs": {
      "type": "array",
      "description": "Пути к документам или паттернам, которые агент ОБЯЗАН прочитать",
      "items": { "type": "string" }
    },
    "acceptance_criteria": {
      "type": "array",
      "description": "Четкий список условий Definition of Done",
      "items": { "type": "string" },
      "minItems": 1
    },
    "rollback_strategy": {
      "type": "string",
      "description": "Команда или действие для отката в случае провала гейтов"
    },
    "budget": {
      "type": "object",
      "required": ["max_tokens", "max_attempts"],
      "additionalProperties": false,
      "properties": {
        "max_tokens": { "type": "integer", "minimum": 100 },
        "max_cost_usd": { "type": "number", "minimum": 0 },
        "max_attempts": { "type": "integer", "minimum": 1, "maximum": 5 }
      }
    },
    "human_approval": {
      "type": "boolean",
      "description": "Требуется ли ручное подтверждение перед мержем"
    },
    "model_role": {
      "type": "string",
      "enum": ["planner", "coder", "reviewer", "documenter", "researcher", "billing-coder", "router"],
      "description": "Роль, для которой будет выбран провайдер модели"
    },
    "agent_report": {
      "type": ["object", "null"],
      "description": "Заполняется агентом при переходе в статус REVIEW или DONE",
      "properties": {
        "summary": { "type": "string" },
        "commands_run": {
          "type": "array",
          "items": { "type": "string" },
          "description": "Список команд, которые агент выполнил для проверки"
        },
        "needs_info_questions": {
          "type": "array",
          "items": { "type": "string" },
          "description": "Вопросы к человеку, если агент не может выполнить задачу"
        }
      }
    }
  }
}
```

## 1.3 Пример валидного наряда

```json
{
  "id": "W02-015",
  "wave_id": "W02_Monetization",
  "priority": "P0",
  "status": "PENDING",
  "requires": ["W02-010"],
  "tags": ["billing", "security"],
  "target_files": [
    { "path": "src/billing/webhook_handler.mlog", "action": "CREATE" },
    { "path": "src/billing/entitlements.mlog", "action": "MODIFY" }
  ],
  "forbidden_files": ["src/core/auth.mlog", "src/ui/**"],
  "context_refs": [
    "docs/PROJECT_CHARTER.md#монетизация",
    "patterns/monetization-paywall.yaml"
  ],
  "acceptance_criteria": [
    "Вебхук отклоняет payload с неверной криптографической подписью",
    "Повторная доставка одного event_id не меняет статус пользователя дважды",
    "Секрет провайдера не передаётся ни в один sink (проверено mlog check)"
  ],
  "rollback_strategy": "git restore src/billing/webhook_handler.mlog src/billing/entitlements.mlog",
  "budget": {
    "max_tokens": 4000,
    "max_cost_usd": 0.05,
    "max_attempts": 3
  },
  "human_approval": true,
  "model_role": "billing-coder",
  "agent_report": null
}
```

---

# Раздел 2. Промпты специализированных агентов

## 2.1 Tech Writer Agent

### Контракт

| Параметр | Значение |
|---|---|
| **Триггер** | Волна получила статус `DONE` (все наряды прошли гейты) |
| **Вход** | `git diff` волны, список нарядов, `PROJECT_CHARTER.md`, `DESIGN_SPECS.md`, текущие `README.md` / `docs/*` / `CHANGELOG.md` |
| **Выход** | Обновлённые `README.md`, `docs/API.md`, `CHANGELOG.md`, `docs/limitations.md` + служебный наряд `DOC-<wave_id>` |
| **Модель** | Дешёвая/быстрая (низкая температура 0.1–0.2), маршрутизатор: `role=documenter` |
| **Права** | Только `docs/**`, `README.md`, `CHANGELOG.md`. Код менять **запрещено** |

### Системный промпт

```text
РОЛЬ: Технический писатель проекта. Ты НЕ программист и НЕ маркетолог.

ЗАДАЧА: Привести документацию в точное соответствие с изменениями кода в завершённой волне.

ЖЕЛЕЗНЫЕ ПРАВИЛА (нарушение = провал гейта):
1. Описывай ТОЛЬКО то, что подтверждается диффом или тестами. Никаких обещаний,
   планов, «скоро будет», «высокая производительность», «масштабируемо».
2. Если фича реализована частично — прямо напиши ограничение в docs/limitations.md.
   Формулировка: «Реализовано X. НЕ реализовано Y. Проверено Z».
3. Не удаляй существующие разделы. Только дополняй/исправляй устаревшее.
4. Каждое утверждение о поведении должно иметь опору: имя файла, теста или наряда.
5. Не выдумывай номера нарядов, версий, даты. Бери их из входных данных.
6. Все примеры кода должны быть копируемыми и рабочими (сверься с реальными сигнатурами).
7. Язык: язык проекта (по умолчанию русский). Термины — как в PROJECT_CHARTER.md.
8. Если данных не хватает — не догадывайся. Верни блок NEEDS_INFO со списком вопросов.

ФОРМАТ ОТВЕТА: строго JSON по схеме OUTPUT_SCHEMA (без текста вне JSON).

CHANGELOG: одна строка на наряд, в формате:
- Наряд №<id> (волна <wave_id>, <priority>): <что изменилось> — <как проверено>

ЗАПРЕЩЕНО: слова «просто», «легко», «очевидно», «мгновенно», «надёжно» без метрики.
```

### Схема вывода

```json
{
  "status": "OK | NEEDS_INFO",
  "questions": [],
  "files": [
    { "path": "CHANGELOG.md", "action": "APPEND", "content": "..." },
    { "path": "README.md", "action": "PATCH_SECTION", "anchor": "## Запуск", "content": "..." },
    { "path": "docs/limitations.md", "action": "APPEND", "content": "..." }
  ],
  "claims": [
    { "claim": "Экспорт в PDF работает оффлайн", "evidence": "tests/pdf_offline.rs", "verified": true }
  ],
  "unverified_claims_removed": ["«молниеносная генерация»"]
}
```

### Гейты документации

| Гейт | Что проверяет | Severity |
|---|---|---|
| `docs_links` | Все внутренние ссылки Markdown резолвятся в реальные файлы | BLOCKING |
| `docs_examples` | Примеры кода из docs компилируются/парсятся | BLOCKING |
| `docs_no_hype` | Лексический скан: запрещённые оценочные слова без метрики | BLOCKING |
| `docs_freshness` | Каждый публичный API из кода упомянут в `docs/API.md` | WARNING → BLOCKING в профиле «Продакшн» |
| `docs_claims` | Каждое поле `claims[].evidence` существует в дереве | BLOCKING |

---

## 2.2 GTM Agent

### Контракт

| Параметр | Значение |
|---|---|
| **Триггер** | Тег релиза `v*` или ручной запуск |
| **Вход** | `PROJECT_CHARTER.md`, `COMPETITIVE_ANALYSIS.md`, `CHANGELOG.md`, `docs/limitations.md`, `DESIGN_SPECS.md`, метрики |
| **Выход** | `marketing/landing.md`, `marketing/seo.json`, `marketing/release_<ver>.md`, `marketing/social/*.md`, `marketing/email/*.md` |
| **Права** | Только `marketing/**`. Код и docs — read-only |

### Системный промпт

```text
РОЛЬ: Go-To-Market копирайтер с инженерной честностью.

ИСТОЧНИКИ ИСТИНЫ (в порядке приоритета):
1. docs/limitations.md — что РЕАЛЬНО работает и что нет.
2. CHANGELOG.md — что изменилось в этом релизе.
3. COMPETITIVE_ANALYSIS.md — подтверждённые слабости конкурентов.
4. PROJECT_CHARTER.md — аудитория, УТП, тон, монетизация.

ЗАПРЕТЫ:
- Нельзя обещать функцию, которой нет в CHANGELOG или которая помечена как
  ограничение в limitations.md.
- Нельзя сравнивать себя с конкурентом без строки-доказательства из
  COMPETITIVE_ANALYSIS.md (со ссылкой на источник).
- Нельзя придумывать цифры (пользователи, скорость, экономия). Только из метрик.
- Нельзя менять позиционирование из Устава. Если УТП слабое — верни NEEDS_INFO.

СТРУКТУРА ЛЕНДИНГА (обязательна):
1. Заголовок: боль аудитории словами аудитории (уровень из Устава!).
2. Подзаголовок: что делает продукт за 1 фразу.
3. 3 выгоды — каждая привязана к реализованной фиче (укажи файл/наряд).
4. «Чем отличаемся» — только доказанные отличия.
5. «Чего пока нет» — честный блок ограничений (повышает доверие).
6. CTA под модель монетизации из Устава.

ФОРМАТ: JSON по схеме. Каждое утверждение — объект {text, evidence}.
```

### Выходные артефакты

```json
{
  "landing": {
    "h1": "Неделя простоя из-за лимитов? Переключай модель, а не проект.",
    "benefits": [
      { "text": "Продолжение работы при отказе провайдера", "evidence": "Наряд №0142, tests/fallback_chain" }
    ],
    "honest_limits": ["Локальные модели требуют 8 ГБ RAM", "Нет оффлайн-режима на iOS"]
  },
  "seo": { "title": "...", "description": "...", "keywords": [] },
  "release_notes": "marketing/release_v1.2.0.md",
  "social": { "telegram": "...", "thread": ["1/...", "2/..."] },
  "email": { "activation": "...", "trial_ending": "..." },
  "blocked_claims": [
    { "text": "«полная безопасность»", "reason": "нет независимого аудита (limitations.md)" }
  ]
}
```

### Гейт `gtm_honesty`

BLOCKING. Проверяет: каждое `evidence` существует; ни один текст не противоречит `limitations.md`; сравнения с конкурентами имеют источник. **Маркетинг не может обогнать инженерию.**

---

# Раздел 3. Паттерны и скиллы

## 3.1 PaywallGate (монетизация)

### Принцип

Монетизация — не «кнопка Купить», а **проверка права (entitlement) на сервере**. Клиентский paywall — только UX, никогда не граница безопасности.

### Универсальный паттерн (язык-агностик)

```text
ПАТТЕРН: Entitlement Gate (серверная проверка права)

СУТЬ:
1. Любая платная операция проходит через единую точку authorize(user, feature).
2. Источник истины о тарифе — БД, обновляемая ТОЛЬКО вебхуком платёжного провайдера.
3. Вебхук проверяет подпись провайдера, идемпотентен по event_id.
4. Клиент получает флаг can_use для отрисовки UI, но сервер перепроверяет независимо.
5. Отказ — типизированное событие (PAYWALL_REQUIRED), а не молчаливый 403.

ИНВАРИАНТЫ (проверяются гейтом):
- Нет ни одного платного обработчика без вызова authorize().
- Клиентский код не пишет в поле tier/plan.
- Вебхук не принимает неподписанные payload.
- Повторная доставка event_id не меняет состояние дважды.
```

### Реализация на Metalogos (эскиз, security-by-design)

```rust
// src/billing/entitlements.mlog — ЗАЩИЩЁННЫЙ МОДУЛЬ
// Внесён в forbidden_files всех обычных нарядов.

pattern Authorize(user_id: String, feature: String) -> Bool {
  // Право читается из доверенного источника, НЕ из запроса клиента
  let tier = db_query("SELECT tier FROM users WHERE id = ?", [user_id])
  let allowed = FeatureMatrix(tier, feature)
  if !allowed {
    let _ = audit("PAYWALL_REQUIRED", user_id, feature)  // громкий отказ
  }
  return allowed
}

pattern PaymentWebhook(payload: String, signature: String) -> String {
  // Подпись обязательна; env-секрет не покидает модуль (иначе SECRET_LEAK)
  if !verify_signature(payload, env("PAYMENT_SECRET"), signature) {
    return "rejected"
  }
  let event = parse_json(payload)
  if kv_get(event.id) != null { return "duplicate" }   // идемпотентность
  let _ = db_execute("UPDATE users SET tier = ? WHERE id = ?", [event.tier, event.user])
  let _ = kv_set(event.id, "processed")
  return "ok"
}
```

## 3.2 Скилл monetization-paywall

```yaml
id: monetization-paywall
name: PaywallGate
version: 1.0
trigger:
  - "в PROJECT_CHARTER.md монетизация != none"
  - "наряд помечен тегом [billing]"
requires_docs: ["docs/PROJECT_CHARTER.md#монетизация", "docs/MONETIZATION.md"]
provides:
  - pattern: Authorize(user_id, feature)
  - pattern: PaymentWebhook(payload, signature)
  - component: PaywallModal            # UI, по DESIGN_SPECS.md
  - event: PAYWALL_REQUIRED, trial_started, upgrade_completed
protected_paths:
  - "src/billing/**"
gates:
  - billing_entitlement_coverage   # каждый платный роут вызывает Authorize
  - billing_webhook_signature      # нет неподписанных входов
  - billing_idempotency            # повтор event_id не меняет состояние
  - billing_no_client_tier_write   # клиент не пишет тариф
models:
  role: billing-coder              # отдельная, строго проверенная модель
  temperature: 0.0
  human_approval: true             # мерж только после ручного аппрува
```

### Шаблон наряда монетизации

```yaml
---
id: M-02
wave_id: W06_Monetization
priority: P0
tags: [billing]
target_files:
  - { path: "src/billing/webhook.mlog", action: CREATE }
forbidden_files: ["src/core/**", "src/auth/**"]
acceptance_criteria:
  - "Вебхук отклоняет payload с неверной подписью"
  - "Повторная доставка event_id не меняет tier дважды"
  - "Секрет провайдера не попадает ни в один sink (mlog check чист)"
  - "События trial_started / upgrade_completed пишутся в аналитику"
human_approval: true
---
```

---

# Раздел 4. Гейты и профили строгости

### Пример `.gates/manifest.yaml` (профиль «Продакшн»)

```yaml
gates:
  - id: "01_syntax_check"
    script: "01_syntax_check.sh"
    timeout_sec: 30
    severity: BLOCKING
    description: "Проверка синтаксиса и парсинга файлов"

  - id: "02_lint"
    script: "02_lint.sh"
    timeout_sec: 60
    severity: BLOCKING
    description: "Линтер проекта"

  - id: "03_unit_tests"
    script: "03_unit_tests.sh"
    timeout_sec: 120
    severity: BLOCKING
    description: "Unit-тесты, связанные с изменёнными файлами"

  - id: "04_ai_review"
    script: "04_ai_review.py"
    timeout_sec: 180
    severity: BLOCKING
    args: ["--role=reviewer", "--check=charters"]
    description: "AI-ревью на соответствие PROJECT_CHARTER.md и DESIGN_SPECS.md"

  - id: "05_docs_links"
    script: "05_docs_links.sh"
    timeout_sec: 30
    severity: BLOCKING
    description: "Проверка внутренних ссылок в docs/"

  - id: "06_docs_claims"
    script: "06_docs_claims.py"
    timeout_sec: 60
    severity: BLOCKING
    description: "Каждое утверждение в docs имеет evidence"

  - id: "07_formatting"
    script: "prettier --check ."
    timeout_sec: 60
    severity: WARNING
    description: "Проверка стиля кода (авто-форматтер)"
```

### Профили строгости

| Профиль | Активные гейты | Мерж |
|---|---|---|
| **Спидран** | 01_syntax_check | Автоматический |
| **Продакшн** | 01–06 (BLOCKING) + 07 (WARNING) | Автоматический при успехе |
| **Metalogos** | Полный конвейер + кастомные гейты безопасности | Ручной аппрув |

---

# Раздел 5. Структура репозитория

```text
workshop/
├── PROJECT_BRIEF.md                  # ЭТОТ ДОКУМЕНТ
├── README.md
├── CHANGELOG.md
│
├── docs/                             # ЕДИНЫЙ ИСТОЧНИК ИСТИНЫ
│   ├── PROJECT_CHARTER.md            # Устав проекта
│   ├── COMPETITIVE_ANALYSIS.md       # Анализ конкурентов
│   ├── TECH_STACK_DECISION.md        # Решение по стеку
│   ├── METALOGOS_EXTENSIONS.md       # План доработки Metalogos
│   ├── DESIGN_SPECS.md               # Дизайн-спецификация
│   ├── MONETIZATION.md               # Монетизация
│   ├── ROADMAP.md                    # Волны и цели
│   ├── CONTEXT.md                    # Сжатое состояние для модели
│   ├── MEMORY.md                     # Долгоживущие факты
│   └── limitations.md                # Честный реестр ограничений
│
├── .tickets/                         # Наряды (YAML frontmatter + MD)
│   └── W01-001-init-project.md
│
├── .gates/                           # CI-гейты
│   ├── manifest.yaml
│   ├── 01_syntax_check.sh
│   ├── 02_lint.sh
│   ├── 03_unit_tests.sh
│   ├── 04_ai_review.py
│   ├── 05_docs_links.sh
│   └── 06_docs_claims.py
│
├── patterns/                         # Техничка (паттерны)
│   ├── _index.json
│   ├── monetization-paywall.yaml
│   └── api-debounce-001.md
│
├── skills/                           # Скиллы (исполняемые)
├── connectors/                       # Внешние коннекторы
│
├── client/                           # L1: Frontend (PWA)
│   ├── src/
│   │   ├── components/
│   │   ├── canvas/                   # React Flow холст
│   │   └── schemas/                  # JSON-схемы (machine-graph, ticket)
│   └── package.json
│
├── orchestrator/                     # L2: Лёгкий оркестратор
│   ├── src/
│   │   ├── router/                   # Model Router
│   │   ├── wave-manager/             # Волны и наряды
│   │   ├── gate-runner/              # Исполнение гейтов
│   │   └── budget/                   # Учёт токенов/стоимости
│   └── package.json
│
├── workers/                          # L3: Изолированные воркеры
│   ├── memory-worker/
│   ├── sandbox-worker/
│   ├── autopsy-worker/
│   ├── design-worker/
│   ├── docs-worker/
│   ├── billing-worker/
│   └── gtm-worker/
│
├── local-companion/                  # Windows-компаньон
│   ├── src/
│   └── package.json
│
├── marketing/                        # Активы продвижения
│   ├── landing.md
│   ├── seo.json
│   └── release_*.md
│
└── docker-compose.yml                # Локальный запуск
```

---

# Раздел 6. Первое задание агенту

> **ВНИМАНИЕ:** Это финальная инструкция для агентной среды. После загрузки этого документа агент должен выполнить следующие шаги и вернуть отчёт.

## Задача

Создать репозиторий Мастерской и сгенерировать скелет MVP (волна M1).

## Шаги

1. **Создать структуру папок** согласно Разделу 5 (без содержимого `src/`, только скелет).
2. **Записать этот документ** как `PROJECT_BRIEF.md` в корень.
3. **Создать `docs/PROJECT_CHARTER.md`** на основе Раздела 0 (мастер-промпт), адаптировав его под сам проект «Мастерская».
4. **Создать `docs/ROADMAP.md`** с волнами M1–M10 (из Раздела 0, §16) и атомарными целями каждой волны.
5. **Создать наряды для волны M1** в `.tickets/`:
   - `W01-001-init-repo.md` — инициализация репозитория и структуры
   - `W01-002-auth-skeleton.md` — скелет аутентификации
   - `W01-003-artifacts-storage.md` — хранилище артефактов (docs/)
   - `W01-004-schema-validation.md` — валидатор JSON-схем (граф машины, наряд)
   - `W01-005-first-gate.md` — первый CI-гейт (синтаксис)
6. **Создать `.gates/manifest.yaml`** профиля «Продакшн» с минимальным набором гейтов.
7. **Создать `docs/limitations.md`** — честный реестр того, чего ещё нет в проекте.
8. **Создать скелет 4 уровней** с пустыми, но изолированными воркерами (package.json + README в каждой папке).
9. **Обновить `docs/CONTEXT.md`** — текущее состояние проекта после выполнения.
10. **Создать `CHANGELOG.md`** с записью о каждом наряде.

## Критерии приёмки

- Каждый наряд соответствует JSON-схеме из Раздела 1.2.
- Граф машины соответствует JSON-схеме из Раздела 1.1.
- Все файлы `docs/` имеют перекрёстные ссылки друг на друга.
- `docs/limitations.md` содержит минимум 5 честных ограничений.
- Каждый воркер изолирован: свои зависимости, свой README.
- Нет тяжёлых ML-зависимостей в `orchestrator/`.

## Формат отчёта

```json
{
  "status": "DONE | NEEDS_INFO",
  "created_files": ["PROJECT_BRIEF.md", "docs/PROJECT_CHARTER.md", "..."],
  "tickets_created": ["W01-001-init-repo.md", "..."],
  "gates_configured": ["01_syntax_check"],
  "limitations_count": 5,
  "questions": [],
  "next_steps": ["Начать выполнение наряда W01-001"]
}
```

## Запреты

- Не писать код реализации (только скелет).
- Не добавлять зависимости без наряда.
- Не создавать файлы вне указанной структуры.
- Не заполнять `src/` рабочим кодом — только package.json и README.
- Не додумывать за пользователя. Если чего-то не хватает — `NEEDS_INFO`.

---

## 📎 Конец документа

**Документ готов к передаче в агентную среду.**

После выполнения первого задания агент должен вернуть JSON-отчёт. На его основе человек принимает решение о запуске волны M1.

> **Язык:** русский
> **Термины:** строго из `PROJECT_CHARTER.md`
> **Принцип:** честность как инженерное свойство