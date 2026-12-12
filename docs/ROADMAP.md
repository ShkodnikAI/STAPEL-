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
| W16 (вне очереди) | Сверка Metalogos 0.42.0: пин intake, MX-001…006 проверены, проектор нарядов → ADR-0235, SKILL.md читаемый mlog; MX-007/MX-008 заведены | DONE (W16-005 NEEDS_INFO) |
| M11 | Приёмка на доработку: intake-worker, Реконструктор Устава, BASELINE, гейты 08–09 | [ГИПОТЕЗА] предложена |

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
