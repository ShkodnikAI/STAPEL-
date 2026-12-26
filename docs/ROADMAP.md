# ROADMAP — волны и цели

Источник: [PROJECT_BRIEF.md](../PROJECT_BRIEF.md) §16. Приёмка проектов:
[ADDENDUM_01_INTAKE.md](ADDENDUM_01_INTAKE.md). Состояние: [CONTEXT.md](CONTEXT.md).

| Волна | Цель (атомарная) | Статус |
|---|---|---|
| W00 | Скелет репозитория, документы, наряды M1, гейты-заглушки | DONE |
| W01 = M1 | Аутентификация + проект + репозиторий артефактов (docs/) | DONE |
| M2 | Холст (граф машины в JSON) + инспектор блоков | DONE |
| M3 | Model Router: manual + priority fallback + учёт токенов | DONE |
| M4 | Память Markdown: CONTEXT.md, сжатие, hot-swap провайдера | DONE |
| REBASE | Пересборка на Metalogos (W05) | DONE |
| M5 | Наряды + волны (последовательно) + 1 гейт + мерж | DONE |
| M6 | Песочница + превью + локальный компаньон Windows | DONE |
| M7 | Патологоанатом (URL репо → вердикт) + Техничка | DONE |
| M8 | Tech Writer + гейты честности | DONE |
| W10_SKILLS (вне очереди) | Механизм скиллов (find/install/approve/use, MX-006) | DONE |
| M9 | Параллельные worktree + матрица блокировок | DONE |
| W12_RECON (вне очереди) | Разведка mjolnir (S2) + утверждение модели монетизации | DONE |
| W13_PATTERNS (вне очереди) | Карточки mjolnir №1 fail-closed-review (гейт 04) + №2 quota-runway (Router), аппрув всех 5 | DONE |
| W14_PATTERNS (вне очереди) | Карточки mjolnir №3 verified-checkpoint-move + №5 agent-memory-hygiene | DONE |
| M10 | Дизайн-Оркестратор, GTM, аналитика/бюджет (+ карточка №4 needs-attention-queue); Монетизация — матрица аппрувлена, billing NEEDS_INFO | DONE (billing NEEDS_INFO) |
| W15 (вне очереди) | Техдолг M10: attention → app.tsx, HTTP-сервисы design/gtm, реальный журнал бюджета | DONE |
| W16 (вне очереди) | Сверка Metalogos (пин intake **0.43.0** с 23.12): пин intake, MX-001…006 проверены, проектор нарядов → ADR-0235, SKILL.md читаемый mlog; MX-007/MX-008 заведены; сверка 14.12 (W16-006): расширение в main, ждём релиз | **DONE (W16-005 закрыт 23.12 — см. строку W16-005)** |
| W17 (вне очереди) | Техдолг: персистентность auth + HTTP-роуты, фид сессий (мост failover MX-002), живой фид в App; решение владельца по W16-005 (B) зафиксировано + сверка | DONE (W16-005 закрыт 23.12) |
| W16-005 (вне очереди, 2026-12-23) | **Переход на релиз Metalogos v0.43.0** (published 23.12 10:20:59Z, №1106/MX-007 canvas-диалект ADR-0238): пин intake v0.42.0 → v0.43.0 по SHA256 релиза, A/B на одном холсте (0.42.0 → `[GRAPH_VERSION]`, 0.43.0 → compile+check OK), round-trip 12/12 + идемпотентность байт-в-байт; шаг 4 runbook исправлен (побайтовое сравнение JSON — ложный критерий); новый живой тест `MX-007/W16-005`; холст/схема/экспорт не менялись; orchestrator **319/319** c MLOG_BIN 0.43.0, client 62/62, runner 11 гейтов PASS, тикеты 82/82 VALID | **DONE (блокировка снята, W16-005 NEEDS_INFO → DONE)** |
| W18-000 (вне очереди) | Сверка Metalogos 2026-12-17: main RED по одному doc-гейту (ложное срабатывание), фикс PR #2367; очередь нарядов Metalogos разблокирована; расширение MX-007 в main цело; релиза нет — поезд 19→21.12 под риском | DONE (W16-005 ждёт релиз) |
| W18-008 (вне очереди) | Обновление сверки 2026-12-17 (день): PR #2367 смержен — main GREEN по blocking-гейтам (единственный отказ — non-blocking coverage flake); MX-007 цело; очередь подтверждена (готовы 1119/1120/1124/1125); релиза нет — поезд 19→21.12 по расписанию | DONE (W16-005 ждёт релиз) |
| W18 (частично, 2026-12-19) | W18-001 реальные гейты 02/03/07 (коммит aab72b2); W18-003 AuthGate-форма + auth-api (client 57/57); W18-004 фид по пользователям + персистентность (orchestrator 258 pass / 0 fail); W18-005 контракт адаптеров дизайн-движков + референсный адаптер, POST /adapt (design 32/32); W18-006 MX-004 проверено живым прогоном mlog serve с session_auth (матрица 16/16); W18-009 разведка OpenSpec (вне очереди, рекомендации R1–R5) | DONE: W18-001/003/004/005/006/009. PENDING: W18-002 (в агентской песочнице неисполним — Docker/DEC-002/визуальная приёмка). BLOCKED: W18-007 (requires W18-002). NEEDS_INFO владельца: выбор дизайн-движка (W18-005, ТЗ S5), R1–R3 openspec-recon (W18-009) |
| W19 (по диспатчу docs/DISPATCH.md, 2026-12-19) | W19-006 лого владельца в README (2172×724, факт в DESIGN_SPECS §3); W19-001 CI GitHub Actions (ci.yml: гейты 01–11 + suite на push/PR, compose healthcheck/mlog — отдельные job, SKIP до секретов владельца); W19-003 общий пакет валидации packages/validator (дубль L1/L2 устранён); W19-002 гейт 04: LLM-ревьювер через ModelRouter + персистентная review-база; W19-004 quota opt-in поллинг + планировщик resume ≤16 ч; W19-005 verifiedSwap opt-in в WaveRunner + типизированный провал verify + prune→новый чекпоинт; W19-007 docs волны | DONE: все 7 нарядов волны (orchestrator 292/0, client 61/61, runner 11 гейтов PASS). Открыто владельцу: секрет CI_POSTGRES_PASSWORD (закрыть limitations #11), issue #9 (движок), #20 (R1–R3), W18-002/007 (человек) |
| W19-008 (вне очереди, 2026-12-19) | e2e «логин → свой фид»: credentials:'include' в pollFeed, /auth через dev-proxy, межпроцессная свежесть SessionStore из файла (найден и исправлен дефект 401 после register); scripts/e2e-login-feed.sh 8/8 PASS, e2e-тест 6/6 | DONE (limitations #28 закрыт по e2e-части) |
| W19-009 (вне очереди, 2026-12-20) | Сверка Metalogos по команде владельца: main GREEN (HEAD 6c7042d8, 64 проверки: 63 success / 1 skipped), волна RSI-1 смержена полностью №1116–1129, MX-007 цело (graph_compile.rs после v0.42.0 — только №1106); релиза нет — rc поезда 21.12 на 20.12 не нарезан (release.yml не запускался с 11.12), публикация — акт владельца; живьём: intake v0.42.0 SHA256 OK, orchestrator 318/318 c MLOG_BIN, client 62/62, runner 11 гейтов PASS | DONE (вердикт: исполнять можно; W16-005 NEEDS_INFO до релиза, пин v0.42.0) |
| W20 (вне очереди, 2026-12-24, решение владельца в #20) | Spec-driven гигиена по рекомендациям R1–R3 openspec-recon: W20-001 конвенция «Spec Delta» (docs/SPEC_DELTA.md — дельты в телах нарядов без изменения ticket-v1, маркер NONE, слияние в спеки); W20-002 каталог живых спеков docs/specs (auth/sessions-feed/gates/design-contract, Purpose → Requirement → Scenario, ссылки «Тест: файл :: имя» 1:1); W20-003 машинные коды gate-runner (codes.ts: GateOutcome/deriveGateOutcome/gateCode + verdictCode, GateResult.code аддитивно, CLI code=/verdict_code, docs/GATE_CODES.md + инвентарь fail-closed кодов; дельта gates.7 слита в спек gates W20-004) | DONE (вкл. хвост W20-005: CHANGELOG-запись git-ом + сведение переноса API.md; codes.test 9/9, orchestrator 309 pass / 0 fail / 19 skip без MLOG_BIN, client 62/62, design 32/32, runner 11 гейтов PASS, тикеты 87/87 VALID) |
| W21 (2026-12-26) | W21-001 боевой дизайн-движок `mlog-internal` на компонентах Metalogos (решение владельца в issue #9; поверх контракта W18-005): .mlog-программа исполняется реальным бинарём 0.43.0 (check+run), без MLOG_BIN — NEEDS_INFO; design suite 42/42; спек design-contract.5/.6 | DONE |
| W22 (2026-12-26, линия ① владельца) | Мультипроект: W22-001 реестр проектов (L2-хранение + API, совместимость «проект по умолчанию»), W22-002 скоуп моделей на проект (одновременная работа разных проектов на разных моделях; бюджет в разрезе projectId), W22-003 клиентский переключатель проектов + фильтр фида | DONE (2026-12-26): W22-001/002/003; W22-004 (API router-конфига) — по решению владельца |
| W23 (2026-12-26, линия ② владельца) | W23-001 recon: песочница на компонентах Metalogos — живые пробы бинаря 0.43.0 ([SANDBOX_VIOLATION]/[SANDBOX_SENSITIVE_PATH]/[PII_EGRESS_OUTPUT], декларация sandbox, METALOGOS_DATA_DIR) + рекомендация git-слоя компаньона; docs/research/metalogos-sandbox-recon.md | DONE: W23-001 recon + W23-002 L3-песочница исполнения .mlog (17/17 живьём) + W23-003 git-слой компаньона (15/15 на реальном git); W23-004+ (превью/Docker) — контур W18-002 |
| M11 | Приёмка на доработку: intake-worker, Реконструктор Устава, BASELINE, гейты 08–09 | НЕ В ПЛАНЕ (решение владельца 2026-12-26: возврат после приёмки MVP) |

Рекомендация агента [ГИПОТЕЗА]: первый демо-цикл ограничить M1–M6; M7–M10 — после
зелёного приёмочного сценария. Не утверждено владельцем.

Приёмочный сценарий MVP (ТЗ §16): «идея → сайт», на середине принудительно оборвать
основную модель — работа продолжается на резервной без потери контекста, docs и
CHANGELOG обновлены, бюджет показан, мерж только после зелёных гейтов.

Приёмочный сценарий brownfield (ADDENDUM §10): открытый недоработанный репозиторий →
baseline + реконструкция Устава → подтверждение человеком → наряд «починить X» →
ранее зелёные тесты остались зелёными; саботаж (сломать проходивший тест) → FAILED.

---
Навигация: [Устав](PROJECT_CHARTER.md) · [Дизайн](DESIGN_SPECS.md) · [План](ROADMAP.md) ·
[Состояние](CONTEXT.md) · [Ограничения](limitations.md) · [Приёмка](ADDENDUM_01_INTAKE.md) ·
[ТЗ](../PROJECT_BRIEF.md)
