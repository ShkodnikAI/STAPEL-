---
{
  "id": "W18-010",
  "wave_id": "W18",
  "priority": "P1",
  "status": "DONE",
  "requires": ["W18-003", "W18-004", "W18-005", "W18-006", "W18-009"],
  "tags": ["docs", "wave-close"],
  "target_files": [
    { "path": "docs/API.md", "action": "MODIFY" },
    { "path": "docs/CONTEXT.md", "action": "MODIFY" },
    { "path": "docs/ROADMAP.md", "action": "MODIFY" },
    { "path": "docs/limitations.md", "action": "MODIFY" },
    { "path": "docs/claims.json", "action": "MODIFY" },
    { "path": "CHANGELOG.md", "action": "MODIFY" },
    { "path": "README.md", "action": "MODIFY" }
  ],
  "forbidden_files": ["orchestrator/src/**", "client/src/**", "workers/**", ".gates/**", "marketing/**", "scripts/**"],
  "context_refs": [
    ".tickets/W18-003-authgate-form.md",
    ".tickets/W18-004-feed-auth-persist.md",
    ".tickets/W18-005-design-adapters.md",
    ".tickets/W18-006-mx004-serve-http.md",
    ".tickets/W18-009-openspec-recon.md",
    ".tickets/W17-005-wave-docs.md"
  ],
  "acceptance_criteria": [
    "docs/API.md: все новые публичные экспорты волны зарегистрированы (гейт 10 — 0 missing)",
    "docs/CONTEXT.md «Следующий шаг» и docs/ROADMAP.md приведены к факту волны (DONE/PENDING/BLOCKED/NEEDS_INFO — без выдавания незакрытого за закрытое)",
    "docs/limitations.md #28 приведён к факту W18-004 (фид персональный/персистентный; e2e-связка и SSE честно остаются не реализованными)",
    "docs/claims.json: заявления волны с существующими evidence (гейт 06 — 0 missing)",
    "CHANGELOG.md: запись волны по каждому наряду с фактами и числами; README: статус-блок к факту (устаревшая строка про гейты-заглушки 02/03/07 исправлена)",
    "Гейты 01/05/06/07/08/10 PASS; все наряды волны валидны по ticket-v1"
  ],
  "rollback_strategy": "git restore docs/API.md docs/CONTEXT.md docs/ROADMAP.md docs/limitations.md docs/claims.json CHANGELOG.md README.md && git clean -fd .tickets/W18-010-wave-docs.md",
  "budget": { "max_tokens": 18000, "max_cost_usd": 0.25, "max_attempts": 2 },
  "human_approval": false,
  "model_role": "documenter",
  "agent_report": {
    "summary": "Docs волны W18 (частичное исполнение 2026-12-19) по образцу W17-005. API.md: +6 секций — client/src/components/auth-api (W18-003, 11 имён + register/login/logout), AuthGate аддитивно (AuthGateFormProps/AuthGate/authErrorText), orchestrator/src/sessions/persist (8 имён), sessions/feed аддитивно (FEED_EVENT_KINDS, FeedRestoreState), sessions/server W18-004 (FeedAuth/sessionStoreAuth/FeedUserStoreOpts/FeedUserStore/inMemoryUserFeeds/persistentUserFeeds + описание 401/изоляции/API-изменения opts), workers/design-worker/src/adapters (6 имён + описание POST /adapt) — гейт 10: checked=353 missing=0. CONTEXT.md «Следующий шаг»: состояние волны (DONE W18-001/003/004/005/006/009; W18-002 PENDING — песочница, W18-007 BLOCKED), сверка Metalogos 2026-12-19 09:40 UTC (rc не опубликован в день поезда, очередь исполняется №1119/1120/1124/1125/1126, HEAD c0dea2c6f, 5 dependabot-PR), решения владельца дополнены пунктами (4) выбор движка W18-005 и (5) рекомендации R1–R3 openspec-recon W18-009; следующие шаги — волна W19 (issues #12–#16) и e2e «логин → свой фид» (pollFeed без credentials получает 401). ROADMAP.md: сводная строка W18 (частично) с честными статусами. README.md: статус-блок обновлён (W18 частично, реализовано + AuthGate/персональный фид/адаптеры/MX-004 прогон), УСТАРЕВШАЯ строка «гейты 02/03/07 — заглушки SKIP» исправлена на факт W18-001 (реальные проверки), гейт 04 — явный SKIP до W19-002. limitations.md #28: фид персональный/персистентный (401/изоляция/404 без утечки/атомарная запись/fail-closed/seq монотонен), не реализовано честно: SSE, клиентский pollFeed БЕЗ credentials (401 до e2e-связки), браузерный рендер (#15); счётчики проверок к факту (feed 16/16, server 17/17, persist 10/10, orchestrator 258/0, client 57/57). claims.json: +7 заявлений (W18-003 ×2, W18-004 ×2, W18-005, W18-006, W18-009) — всего 42, гейт 06: checked=42 missing=0. CHANGELOG.md: запись волны по каждому наряду (факты, числа, поправки ТЗ §17.4, NEEDS_INFO, честно неисполненные W18-002/W18-007). METALOGOS_EXTENSIONS/AUDIT не трогал — приведены к факту в W18-006. Все наряды волны (W18-003/004/005/006/009/010) провалидированы по ticket-v1.",
    "commands_run": [
      "python3 .gates/10_docs_freshness.py — checked=353 missing=0",
      "python3 .gates/06_docs_claims.py — checked=42 missing=0",
      "bash .gates/05_docs_links.sh — links checked (0 broken), bash .gates/08_docs_no_hype.sh — OK, bash .gates/01_syntax_check.sh — OK",
      "валидация всех .tickets/*.md по client/src/schemas/ticket-v1.json — VALID",
      "orchestrator npm test — 258 pass / 0 fail; client npm test — 57/57; design npm test — 32/32"
    ],
    "needs_info_questions": []
  }
}
---

# Наряд W18-010: docs волны W18 (частичное исполнение 2026-12-19)

## Цель
Привести документацию к факту исполненной части волны W18 (W18-003/004/005/006 +
внеочередной W18-009) по образцу W17-005: регистрация экспортов (гейт 10),
claims (гейт 06), CONTEXT/ROADMAP/README/limitations/CHANGELOG — без выдавания
незакрытого за закрытое (W18-002 PENDING, W18-007 BLOCKED, NEEDS_INFO владельца
по выбору движка и рекомендациям openspec-recon).

## Объём
docs/API.md (+6 секций, 33 новых экспорта), docs/CONTEXT.md («Следующий шаг» +
сверка 19.12), docs/ROADMAP.md (строка W18), docs/limitations.md (#28 к факту
W18-004), docs/claims.json (+7), CHANGELOG.md (запись волны), README.md
(статус-блок; исправлена устаревшая строка про гейты-заглушки).

## Границы
METALOGOS_EXTENSIONS.md/METALOGOS_AUDIT.md — уже приведены к факту в W18-006.
Код не менялся (forbidden). Полная docs-сводка W18 — в W18-007 после W18-002.

## Отчёт
agent_report заполнен выше.
