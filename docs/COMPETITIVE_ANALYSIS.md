# COMPETITIVE_ANALYSIS — конкурентная разведка (S2)

> Артефакт стадии S2 (ТЗ §5). Создан нарядом W12-001 (2026-12-07) по распоряжению
> владельца: «изучи BrokkAi/mjolnir, может что-то интересное можно заимствовать».
> Метод: карантинный clone → инвентаризация → вердикт Патологоанатома по КОДУ (B5)
> → clean-room карточки кандидатов (B6, только описания, чужой код не копируется).
> Каждое отличие/сравнение — со ссылкой-доказательством; недоказанные заявления
> запрещены (гейты docs_claims / gtm_honesty, ТЗ §14).

## 1. Mjolnir (BrokkAi/mjolnir)

### Что это (факты)

Session control plane для кодинг-агентов: управляет сессиями Claude Code, Codex,
Kimi Code, Grok Build, Muse Code, OpenCode, DSH, Antigravity через Agent Client
Protocol. Терминальный дашборд + Web UI; сессии переживают закрытие терминала,
переносятся между аккаунтами/агентами/машинами (local, container, SSH, EC2).
Не кодинг-агент и не планировщик работ — это явно заявленные non-goals
([overview.md](https://github.com/BrokkAi/mjolnir/blob/41e4a970c871a269404872092eb28a3843824233/docs/src/content/docs/overview.md)).

- Лицензия: **GPL-3.0-only** ([LICENSE](https://github.com/BrokkAi/mjolnir/blob/41e4a970c871a269404872092eb28a3843824233/LICENSE)).
  Стапель — Apache-2.0. Копирование кода исключено; заимствование — только
  clean-room: описание идеи + собственная реализация (B6).
- Масштаб (измерено inventory.ts, W12-001): 4760 файлов, ~2.12 млн строк кода,
  739 тестовых файлов, 34 крейта Rust-workspace + Go-порт + React Web UI.
- Активность: 12 488 коммитов на 2026-12-06 (страница GitHub); HEAD разведки —
  `41e4a970` (2026-12-07).
- Вердикт Патологоанатома: **ЧАСТИЧНО, 2.80/5 [ЭВРИСТИКА]** — с раскрытыми
  ограничениями npm-only as-is runner (Rust не собирался, cargo в песочнице нет).
  Evidence: [mjolnir-autopsy.md](research/mjolnir-autopsy.md). Вердикт отражает
  ограничения runner, а не экспертную оценку кода; для заимствования идей
  значимы inspected-механизмы ниже.

### Что интересно для Стапеля (кандидаты на заимствование)

Все 5 карточек зарегистрированы Техничкой как `pending-human-approval`
(`patterns/`, provenance: repo@commit:file, license GPL-3.0-only, clean-room).
Реализация — только после аппрува владельцем и отдельным нарядом.

| # | Карточка | Источник (mjolnir@41e4a970) | Куда в Стапеле |
|---|---|---|---|
| 1 | [fail-closed-review-verdict](../patterns/fail-closed-review-verdict.yaml) | mj-review/src/verdict.rs | гейт 04_ai_review (сейчас заглушка SKIP): пустой ответ ревьювера = FAILED, чистый вердикт — только явный сентинел; база ревью двигается лишь после чистого вердикта |
| 2 | [quota-runway-routing](../patterns/quota-runway-routing.yaml) | mj-accounts/src/profile_scheduler.rs, quota/recovery.rs | Model Router (W03) + Budget Guard: тиры провайдеров по квотным окнам, sustainable pace = остаток/время до сброса, резервный пол, автопродолжение после сброса (кап 16 ч); ошибка провайдера ≠ исчерпание квоты |
| 3 | [verified-checkpoint-move](../patterns/verified-checkpoint-move.yaml) | mj-checkpoint/src/archive.rs | hot-swap провайдера (W04-003) и перенос сессии: verify-before-teardown — SHA-256 архива + хеши нагрузок сверяются до сноса источника; креды в архив не попадают |
| 4 | [needs-attention-queue](../patterns/needs-attention-queue.yaml) | docs/src/content/docs/sessions.md | клиент (L1): очередь внимания failed > unreachable > needs-input > unread; эскалации волн (W06) получают видимый приоритет |
| 5 | [agent-memory-hygiene](../patterns/agent-memory-hygiene.yaml) | AGENTS.md | MEMORY.md / MarkdownMemory (W04-001): в память — только то, что меняет поведение будущих сессий; записи о завершённой работе запрещены (место — git/CHANGELOG) |

Дополнительные наблюдения (без карточек, для контекста):

- **Измеренная культура ревью.** Эффект brief-writer измерен на их же багах:
  catch rate Terra/high 20.4% → 55.6% (blind brief, primary-набор 18 диффов),
  но на control-наборе прироста нет (20.8% → 12.5%). Вывод для нас: эффект
  зависит от кодовой базы — внедрять 04_ai_review с измерением, а не «по вере»
  ([.agents/evals/review-arms/README.md](https://github.com/BrokkAi/mjolnir/blob/41e4a970c871a269404872092eb28a3843824233/.agents/evals/review-arms/README.md),
  [turn-review.md](https://github.com/BrokkAi/mjolnir/blob/41e4a970c871a269404872092eb28a3843824233/docs/src/content/docs/turn-review.md)).
- **Cross-harness handoff.** При смене агента: size-bounded, tool-free handoff из
  канонического транскрипта; видимая беседа и состояние репозитория переживают
  смену, приватное состояние harness не переносится
  ([durability.md](https://github.com/BrokkAi/mjolnir/blob/41e4a970c871a269404872092eb28a3843824233/docs/src/content/docs/durability.md)).
  близко к нашему hot-swap + compaction (W04); кандидат на будущее расширение.
- **Jev-классификатор.** По умолчанию недавний текст беседы уходит на hosted
  классификатор (Fastino GLiDE через прокси Brokk) для определения «агент ждёт /
  закончил»; отключается в Settings → Privacy
  ([security.md](https://github.com/BrokkAi/mjolnir/blob/41e4a970c871a269404872092eb28a3843824233/docs/src/content/docs/security.md)).
  Для Стапеля это контраст: наши артефакты и контекст остаются в репозитории
  пользователя; внешних hosted-классификаторов по умолчанию нет. Годится как
  доказанное отличие для GTM (строка-доказательство выше).

### Что НЕ заимствуем

- **Код** — GPL-3.0-only несовместим с Apache-2.0 при копировании; только
  clean-room описания + своя реализация (B6). Карточки прошли cleanRoomCheck
  против исходников (verbatim-строк нет).
- **Стек Rust/Go** — наш L2 лёгкий TS-оркестратор без ML-зависимостей, L3 воркеры
  изолированы; перенос стека — отдельное решение владельца (B7, Metalogos-first).
- **Jev по умолчанию** — отправка текста беседы на hosted-классификатор
  противоречит нашему принципу владения контекстом; если понадобится детектор
  «ждёт/закончил», делать локальным и opt-in.
- **Scope session control plane** — mjolnir управляет сессиями чужих агентов;
  Стапель — фабрика продукта (наряды/волны/гейты/бюджет → артефакты в репо).
  Пересечение есть (роутинг, чекпоинты), но продукт другой.

### Риски и отличия (для УТП, ТЗ §14)

- Риск: mjolnir сильнее в durability сессий (журнал с digest/frontier, verified
  archives, перенос между машинами) — у нас hot-swap проще (state.json снимок).
  Кандидат №3 закрывает часть разрыва.
- Отличие (доказано): артефакты/контекст в репозитории пользователя + гейты
  честности docs_claims/docs_no_hype/gtm_honesty (наши `.gates/06,08,09,10`) против
  hosted-классификатора по умолчанию у mjolnir (security.md, ссылка выше).
- Отличие (доказано): заводская дисциплина наряд→волна→гейт→бюджет с эскалацией
  (наш `orchestrator/src/waves/`) — у mjolnir планирование работ явно non-goal
  (overview.md). Формулировку УТП утвердить владельцем после S2 (Устав §7).

## 2. NEEDS_INFO — решения владельца

1. Какие из 5 карточек `pending-human-approval` аппрувить (регистрация →
   approved-by-human) и какие брать в реализацию первыми. Рекомендация агента
   [ГИПОТЕЗА]: №1 (fail-closed review, дешёво, закрывает гейт-заглушку 04) и
   №2 (quota-runway, прямо усиливает B1-боль «блокировки/лимиты»).
2. Продолжать ли M10 (Дизайн-Оркестратор, Монетизация, GTM, аналитика) после
   разведки; модель монетизации уже утверждена (W12-002).

---
Навигация: [Устав](PROJECT_CHARTER.md) · [Дизайн](DESIGN_SPECS.md) · [План](ROADMAP.md) ·
[Состояние](CONTEXT.md) · [Ограничения](limitations.md) · [Приёмка](ADDENDUM_01_INTAKE.md) ·
[ТЗ](../PROJECT_BRIEF.md)
