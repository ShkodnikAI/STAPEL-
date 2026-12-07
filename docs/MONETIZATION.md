# MONETIZATION — модель монетизации Стапеля

> Статус модели: **[ЧЕЛОВЕК]** — утверждена владельцем в чате 2026-12-07
> (наряд W12-002): подписка на оркестратор + фиксированная платная
> приёмка-диагностика. Entitlement-матрица и границы Free — **[ЧЕЛОВЕК]**,
> аппрув владельца 2026-12-07 (M10, matrix_free=approve). Цены, платёжный
> провайдер и триал — **NEEDS_INFO** (отложены, billing_values=defer_prices);
> billing-код не пишется до их решения (наряд M10-005 NEEDS_INFO).
> Источник модели: [PROJECT_CHARTER.md](PROJECT_CHARTER.md) §5,
> [ADDENDUM_01_INTAKE.md](ADDENDUM_01_INTAKE.md) §9.

## 1. Модель [ЧЕЛОВЕК]

1. **Подписка на оркестратор** — доступ к фабрике (холст, волны, гейты, бюджет,
   память, превью). Модель — сменный ресурс; платят за оркестрацию, не за токены.
2. **Фиксированная платная приёмка-диагностика** — разовая операция intake
   (brownfield, ADDENDUM §9): entitlement `intake_diagnosis`. Паттерн
   PaywallGate применим без изменений (`patterns/monetization-paywall.yaml`).

## 2. Тарифы — состав [ЧЕЛОВЕК], цены NEEDS_INFO

Состав тарифов и границы Free аппрувлены владельцем 2026-12-07 (M10).
Цены не заданы — NEEDS_INFO (отложены).

| Тариф | Что входит | Цена |
|---|---|---|
| Free | холст + 1 проект, волны последовательно, гейты 01/05 | $0 |
| Maker | параллельные волны (M9), все гейты, память/сжатие, превью | NEEDS_INFO |
| Studio | + приоритетный роутинг моделей, расширенный бюджет-отчёт | NEEDS_INFO |
| intake_diagnosis | разовая приёмка-диагностика репо (вердикт + смета) | NEEDS_INFO |

Цены не выдумываются (§14: цифры — только из метрик/решения владельца).
Владелец задаёт цены отдельным решением; до этого — NEEDS_INFO.

## 3. Entitlement-матрица [ЧЕЛОВЕК] — аппрув 2026-12-07 (M10)

| feature | Free | Maker | Studio |
|---|---|---|---|
| canvas_edit | да | да | да |
| wave_sequential | да | да | да |
| wave_parallel | нет | да | да |
| gates_full | нет | да | да |
| memory_compaction | нет | да | да |
| preview | нет | да | да |
| priority_routing | нет | нет | да |
| budget_report_extended | нет | нет | да |
| intake_diagnosis | разовая покупка | разовая покупка | разовая покупка |

Аппрув владельца 2026-12-07 (M10, matrix_free=approve) включал состав §2:
Free — холст + 1 проект / последовательные волны / гейты 01/05; Maker —
параллельные волны + все гейты + память/сжатие + превью; Studio —
+ приоритетный роутинг + расширенный бюджет-отчёт; intake_diagnosis —
разовая покупка на всех тарифах. Строки preview/priority_routing/
budget_report_added отражают этот состав.

## 4. Правила реализации (из паттерна monetization-paywall, ТЗ §3.1)

- Единая точка `authorize(user, feature)`; источник истины о тарифе — БД,
  обновляется ТОЛЬКО вебхуком платёжного провайдера.
- Вебхук: проверка подписи обязательна, идемпотентность по event_id.
- Клиент получает `can_use` для UI, сервер перепроверяет независимо.
- Отказ — типизированное событие `PAYWALL_REQUIRED`, не молчаливый 403.
- Защищённые пути `src/billing/**` / `workers/billing-worker/**`: роль
  `billing-coder`, temperature 0.0, `human_approval: true`, тег `[billing]`.
- Гейты: billing_entitlement_coverage, billing_webhook_signature,
  billing_idempotency, billing_no_client_tier_write.

## 5. NEEDS_INFO — открытые решения

1. Цены тарифов и разовой диагностики (§2) — владелец отложил 2026-12-07
   (billing_values=defer_prices); цифры не выдумываются (§14).
2. Платёжный провайдер(ы) для RU-рынка и валюта расчётов — не выбран.
3. Триал: длительность и условия (события trial_started / upgrade_completed).

Закрыто 2026-12-07 (M10): аппрув entitlement-матрицы (§3) и границ Free —
matrix_free=approve. Billing-наряд [M10-005](../.tickets/M10-005-billing-paywall.md)
остаётся NEEDS_INFO до решения пунктов 1–3; код не пишется.

---
Навигация: [Устав](PROJECT_CHARTER.md) · [Дизайн](DESIGN_SPECS.md) · [План](ROADMAP.md) ·
[Состояние](CONTEXT.md) · [Ограничения](limitations.md) · [Приёмка](ADDENDUM_01_INTAKE.md) ·
[ТЗ](../PROJECT_BRIEF.md)
