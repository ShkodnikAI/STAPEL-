# CONTEXT — сжатое состояние проекта

Обновлён: 2026-12-07, волна W14_PATTERNS. Для модели: этот файл + нужный срез docs + тело наряда.

## Что есть
- Репозиторий-скелет по Разделу 5 ТЗ: 4 уровня, 7 изолированных воркеров, компаньон.
- Документы: Устав (бренд утверждён), дизайн-токены, план волн, реестр ограничений,
  дополнение о приёмке проектов (на утверждении).
- Контракты: `client/src/schemas/machine-graph-v1.json`, `ticket-v1.json`;
  экземпляр графа `docs/machine-graph.json`.
- Наряды W01-001…W01-005 (PENDING) в `.tickets/`, валидны по схеме ticket-v1.
- Гейты: манифест профиля «Продакшн»; 01 и 05 реализованы, 02/03/04/06/07 — заглушки SKIP.
- Бренд: `marketing/brand/` (5 SVG + тест компактности + кроп референса).

## Чем проверено
- Валидатор схем (локальный, без зависимостей): 5 нарядов и граф — OK.
- Гейт 01_syntax_check: JSON-файлы парсятся, bash-скрипты синтаксически чисты — OK.
- Гейт 05_docs_links: внутренние ссылки Markdown резолвятся — OK.
- Тест компактности знака: marketing/brand/size-test.png (16/32/64/128 px).

## Чего нет (честно)
CI-прогонов в GitHub Actions; персистентности auth и HTTP-роутов; end-to-end
приёмочного прогона «идея → сайт»; адаптеров дизайн-движков; живого фида сессий
оркестратора в App; billing-кода (NEEDS_INFO); измеренных записей бюджета
(журнал пуст до первого прогона). Полный реестр: [limitations.md](limitations.md).

## Волна M10 (2026-12-07)
- Наряд [M10-001](../.tickets/M10-001-design-orchestrator.md) — DONE: Дизайн-Оркестратор
  (design-worker) — нормализация вывода движков в токены DESIGN_SPECS §1 и карту
  компонентов; brand guard (off-palette → REJECTED), NEEDS_INFO для неизвестных
  форматов; 10/10 тестов, tsc воркера чистый.
- Наряд [M10-002](../.tickets/M10-002-gtm-honesty.md) — DONE: GTM-воркер — копирайтинг
  только из verified claims с evidence; гейт 11_gtm_honesty (маркетинг не обгоняет
  инженерию); landing.md + seo.json сгенерированы из claims.json; 8/8 тестов.
- Наряд [M10-003](../.tickets/M10-003-budget-report.md) — DONE: бюджет-отчёт поверх
  BudgetLedger — группировки по волнам/тикетам/моделям, флаги превышений (семантика
  BudgetGuard), детерминированный Markdown; 6/6 тестов; docs/budget-report.md
  (синтетический демо-прогон, помечен).
- Наряд [M10-004](../.tickets/M10-004-attention-queue.md) — DONE: карточка №4
  needs-attention-queue (clean-room) — приоритет failed > unreachable > needs-input >
  unread, nextAttention одной командой, markRead снимает только unread;
  attention.ts + AttentionQueue.tsx; 7/7 тестов; интеграция в app.tsx — отдельный наряд.
- Наряд [M10-005](../.tickets/M10-005-billing-paywall.md) — NEEDS_INFO: матрица и границы
  Free аппрувлены владельцем (matrix_free=approve), цены/провайдер/триал отложены
  (defer_prices) → billing-код не пишется.
- Наряд [M10-006](../.tickets/M10-006-wave-docs.md) — DONE: docs волны — API.md
  (+31 export), claims 18, limitations #25–#28, MONETIZATION §3 → [ЧЕЛОВЕК],
  ROADMAP M10 DONE (billing NEEDS_INFO), CHANGELOG, бюджет-отчёт.
- Проверено: orchestrator suite 172/172, client 21/21, design 10/10, gtm 8/8,
  tsc OK; runner 11 гейтов PASS; dry-run батчи [M10-001 ∥ M10-002 ∥ M10-003 ∥ M10-004] → [M10-006].

## Волна W14_PATTERNS (2026-12-07)
- Наряд [W14-001](../.tickets/W14-001-verified-checkpoint.md) — DONE: карточка №3
  verified-checkpoint-move — checkpoint.ts (манифест + SHA-256 потоково чанками
  64 KiB, allowlist нагрузок без секретов, frontier журнала: append допустим,
  подмена префикса → fail) + FactorySession.verifiedSwap (teardown только после
  verify; провал → CHECKPOINT_VERIFY_FAILED, старый роутер цел); 7/7 + 6/6 тестов.
- Наряд [W14-002](../.tickets/W14-002-memory-hygiene.md) — DONE: карточка №5
  agent-memory-hygiene — hygiene.ts (admission: только меняющее поведение;
  work-log без руководства отклоняется и удаляется prune; операционные события
  step N: frontier-protected) + MarkdownMemory.rewriteJournal (атомарно);
  7/7 + 5/5 тестов.
- Наряд [W14-003](../.tickets/W14-003-wave-docs.md) — DONE: docs волны
  (API.md +19 export, limitations #19/#23/#24, ROADMAP, claims 13, CHANGELOG).
- Параллельность доказана dry-run planWave + LockMatrix: батчи
  [W14-001 ∥ W14-002] → [W14-003].
- Проверено: полный suite 166/166, tsc OK, runner 10 гейтов PASS.
- Осталось из аппрува all5_w13: только карточка №4 needs-attention-queue — с M10 (UI).

## Волна W13_PATTERNS (2026-12-07)
- Аппрув владельца (чат, опция all5_w13): все 5 clean-room карточек mjolnir →
  approved-by-human (approvePattern ×5, patterns/_index.json). Очереди:
  W13 = №1+№2; W14 = №3 verified-checkpoint-move + №5 agent-memory-hygiene;
  №4 needs-attention-queue — с M10 (UI).
- Наряд [W13-001](../.tickets/W13-001-fail-closed-review.md) — DONE: fail-closed
  вердикт ревью (classifyReviewOutput + ReviewBase) + гейт 04 реализован
  (CLEAN только сентинел, пустой ответ → FAILED, без ревьювера — явный SKIP);
  10/10 тестов, включая subprocess-прогон гейта.
- Наряд [W13-002](../.tickets/W13-002-quota-runway.md) — DONE: quota-runway
  роутинг (окна/sustainable pace/runway/тиры/автопродолжение ≤16 часов) +
  quota-advisor в ModelRouter (только priority; manual и режим без quota не
  изменены); 14/14 новых тестов, router.test 7/7 зелёные.
- Наряд [W13-003](../.tickets/W13-003-wave-docs.md) — DONE: docs волны
  (API.md, limitations #2/#19/#21/#22, ROADMAP, claims, CHANGELOG).
- Параллельность доказана dry-run planWave + LockMatrix: батчи
  [W13-001 ∥ W13-002] → [W13-003]; реализация в основном дереве (worktree
  без node_modules не позволяет гонять тесты — решение раскрыто в отчёте).
- Проверено: полный suite 149/149, tsc OK, runner 10 гейтов PASS.

## Волна W09_M8 (2026-12-06)
- Наряд [W09-001](../.tickets/W09-001-tech-writer.md) — DONE: Tech Writer пост-процессор, 8/8 тестов.
- Наряд [W09-002](../.tickets/W09-002-honesty-gates.md) — DONE: гейты docs_claims + docs_no_hype.
- Наряд [W09-003](../.tickets/W09-003-examples-freshness.md) — DONE: docs_examples + docs_freshness + docs/API.md; runner 10 гейтов PASS.
- Наряд [W10-001](../.tickets/W10-001-skills-registry.md) — DONE: механизм скиллов (реестр/find/install/update/approve), MX-006 владельцу.
- Наряд [W10-002](../.tickets/W10-002-skills-use.md) — DONE: use-мост в contextMarkdown mlog + docs/SKILLS.md.
- Наряды [W11-001](../.tickets/W11-001-lock-matrix.md), [W11-002](../.tickets/W11-002-worktree.md), [W11-003](../.tickets/W11-003-parallel-wave.md) — DONE: M9 параллелизм без затирания кода (B9).

## Волна W08_M7 (2026-12-06)
- Наряд [W08-001](../.tickets/W08-001-autopsy-worker.md) — DONE: Патологоанатом, вердикт по коду, 7/7 тестов.
- Наряд [W08-002](../.tickets/W08-002-clean-room-patterns.md) — DONE: Техничка clean-room, human approval, 6/6 тестов.

## Волна W07_M6 (2026-12-06)
- Наряд [W07-001](../.tickets/W07-001-mlog-sandbox.md) — DONE: песочница mlog (capability/fs/secret гейты), 5/5 тестов.
- Наряд [W07-002](../.tickets/W07-002-project-preview.md) — DONE: превью проектов, guard путей, 4/4 тестов.
- Наряд [W07-003](../.tickets/W07-003-local-companion.md) — DONE: local-companion (allowlist/confirm/журнал/Ollama), 6/6 тестов.

## Волна W06_M5 (2026-12-06)
- Наряд [W06-001](../.tickets/W06-001-wave-planner.md) — DONE: планировщик волн DAG + анти-героизм precheck, 8/8 тестов.
- Наряд [W06-002](../.tickets/W06-002-wave-runner.md) — DONE: runner волн, анти-героизм (pre+post budget), CONTEXT после шага, 6/6 тестов.

## Волна W05_REBASE (2026-12-06)
- Наряд [W05-001](../.tickets/W05-001-mlog-runtime.md) — DONE: intake mlog v0.40.2 + MlogClient + аудит + MX-задания, 4/4 тестов.
- Наряд [W05-002](../.tickets/W05-002-agent-on-mlog.md) — DONE: агентный шаг на mlog (нативные routing/breaker/compress), 5/5 тестов; аудит исправлен, MX-002 сужен.
- Наряд [W05-003](../.tickets/W05-003-graph-to-mlog.md) — DONE: граф→.mlog + кнопка в превью, 14/14 тестов, mlog check/run OK.

## Волна W04 (2026-12-06)
- Наряд [W04-001](../.tickets/W04-001-memory-markdown.md) — DONE: память Markdown + METALOGOS_EXTENSIONS, 4/4 тестов.
- Наряд [W04-002](../.tickets/W04-002-compaction.md) — DONE: сжатие контекста, 5/5 тестов.
- Наряд [W04-003](../.tickets/W04-003-hot-swap.md) — DONE: hot-swap провайдера, 4/4 тестов.

## Волна W03 (2026-12-06)
- Наряд [W03-001](../.tickets/W03-001-router-core.md) — DONE: router manual+priority+circuit breaker, 7/7 тестов.
- Наряд [W03-002](../.tickets/W03-002-budget.md) — DONE: ledger + Budget Guard, 6/6 тестов.
- Наряд [W03-003](../.tickets/W03-003-http-provider.md) — DONE: HTTP-провайдер, 5/5 тестов (локальный stub).

## Волна W02 (2026-12-06)
- Наряд [W02-001](../.tickets/W02-001-canvas-inspector.md) — DONE: холст + инспектор, 10/10 тестов, tsc чистый.
- Наряд [W02-002](../.tickets/W02-002-preview.md) — DONE: превью vite 0.0.0.0:5173, build + HTTP-проверки зелёные.

## Волна W01 (2026-12-06)
- Наряд [W01-001](../.tickets/W01-001-init-repo.md) — REVIEW: compose (healthcheck
  start_period, restart, loopback), npm-скрипты check/compose:*, README quickstart.
- Проверено: гейты 01/05 OK; npm-скрипты OK; статическая проверка compose OK;
  lock-файлы client/orchestrator пусты (ML-пакетов нет), воспроизведено на чистом клоне.
- НЕ проверено: runtime healthcheck PostgreSQL — в песочнице агента нет Docker
  (limitations.md #11; владелец принял статический критерий, W01-001 → DONE).
- Наряд W01-006 — DONE: логотип в шапке README (распоряжение владельца).
- Наряд [W01-004](../.tickets/W01-004-schema-validation.md) — DONE: валидатор схем, 7/7 тестов; devDeps typescript/tsx (amendment).
- Наряд [W01-005](../.tickets/W01-005-first-gate.md) — DONE: gate-runner + гейт 01 с аргументами; 7/7 тестов; devDep yaml (amendment).
- Наряд [W01-002](../.tickets/W01-002-auth-skeleton.md) — DONE: auth-скелет, 8/8 тестов; аппрув владельца в чате 2026-12-06.
- Наряд [W01-003](../.tickets/W01-003-artifacts-storage.md) — DONE: артефакты в репозитории проекта, 4/4 тестов, гейт 05 на сгенерированном дереве.

## Следующий шаг
Волны W01–W15 закрыты; M10 закрыт (5/6 нарядов DONE, M10-005 billing NEEDS_INFO).
Техдолг M10 закрыт волной W15: attention в app.tsx, HTTP-сервисы design/gtm,
реальный журнал бюджета (пуст до первого измеренного прогона).
Открытые решения владельца (billing, MONETIZATION.md §5): цены Maker/Studio/
intake_diagnosis + валюта, платёжный провайдер для RU, триал. Матрица и границы
Free уже аппрувлены (2026-12-07); до цен/провайдера/триала billing-код не пишется.
Следующие технические шаги (без аппрува владельца): приёмочный сценарий MVP
«идея → сайт» (ТЗ §16) end-to-end — первая веха, которая наполнит журнал бюджета
реальными записями; адаптеры дизайн-движков; живой фид сессий оркестратора в App;
персистентность auth и HTTP-роуты (limitations #12).
Metalogos: NEEDS_INFO — доступ от владельца (docs/METALOGOS_EXTENSIONS.md).
Runtime healthcheck compose повторить при первом реальном прогоне (limitations #11).
Открытые решения владельца: [PROJECT_CHARTER.md](PROJECT_CHARTER.md) §7.

---
Навигация: [Устав](PROJECT_CHARTER.md) · [Дизайн](DESIGN_SPECS.md) · [План](ROADMAP.md) ·
[Состояние](CONTEXT.md) · [Ограничения](limitations.md) · [Приёмка](ADDENDUM_01_INTAKE.md) ·
[ТЗ](../PROJECT_BRIEF.md)
инял статический критерий, W01-001 → DONE).
- Наряд W01-006 — DONE: логотип в шапке README (распоряжение владельца).
- Наряд [W01-004](../.tickets/W01-004-schema-validation.md) — DONE: валидатор схем, 7/7 тестов; devDeps typescript/tsx (amendment).
- Наряд [W01-005](../.tickets/W01-005-first-gate.md) — DONE: gate-runner + гейт 01 с аргументами; 7/7 тестов; devDep yaml (amendment).
- Наряд [W01-002](../.tickets/W01-002-auth-skeleton.md) — DONE: auth-скелет, 8/8 тестов; аппрув владельца в чате 2026-12-06.
- Наряд [W01-003](../.tickets/W01-003-artifacts-storage.md) — DONE: артефакты в репозитории проекта, 4/4 тестов, гейт 05 на сгенерированном дереве.

## Следующий шаг
Волны W01–W14 закрыты; M10 закрыт (5/6 нарядов DONE, M10-005 billing NEEDS_INFO).
Из аппрува all5_w13 реализованы все 5 карточек: №1/№2 (W13), №3/№5 (W14),
№4 needs-attention-queue (M10-004).
Открытые решения владельца (billing, MONETIZATION.md §5): цены Maker/Studio/
intake_diagnosis + валюта, платёжный провайдер для RU, триал. Матрица и границы
Free уже аппрувлены (2026-12-07); до цен/провайдера/триала billing-код не пишется.
Следующие технические шаги (без аппрува владельца): интеграция AttentionQueue
в app.tsx; HTTP-сервисы design/gtm воркеров; адаптеры дизайн-движков; реальные
записи BudgetLedger вместо демо-отчёта; приёмочный сценарий MVP «идея → сайт»
(ТЗ §16) end-to-end.
Metalogos: NEEDS_INFO — доступ от владельца (docs/METALOGOS_EXTENSIONS.md).
Runtime healthcheck compose повторить при первом реальном прогоне (limitations #11).
Открытые решения владельца: [PROJECT_CHARTER.md](PROJECT_CHARTER.md) §7.

---
Навигация: [Устав](PROJECT_CHARTER.md) · [Дизайн](DESIGN_SPECS.md) · [План](ROADMAP.md) ·
[Состояние](CONTEXT.md) · [Ограничения](limitations.md) · [Приёмка](ADDENDUM_01_INTAKE.md) ·
[ТЗ](../PROJECT_BRIEF.md)
