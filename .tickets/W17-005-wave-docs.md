---
{
  "id": "W17-005",
  "wave_id": "W17",
  "priority": "P1",
  "status": "DONE",
  "requires": [
    "W17-001",
    "W17-002",
    "W17-003",
    "W17-004"
  ],
  "tags": [
    "docs",
    "wave-close"
  ],
  "target_files": [
    {
      "path": "docs/API.md",
      "action": "MODIFY"
    },
    {
      "path": "docs/CONTEXT.md",
      "action": "MODIFY"
    },
    {
      "path": "docs/ROADMAP.md",
      "action": "MODIFY"
    },
    {
      "path": "docs/limitations.md",
      "action": "MODIFY"
    },
    {
      "path": "docs/claims.json",
      "action": "MODIFY"
    },
    {
      "path": "docs/METALOGOS_EXTENSIONS.md",
      "action": "MODIFY"
    },
    {
      "path": "CHANGELOG.md",
      "action": "MODIFY"
    },
    {
      "path": "README.md",
      "action": "MODIFY"
    },
    {
      "path": ".tickets/W17-001-auth-persistence-http.md",
      "action": "MODIFY"
    },
    {
      "path": ".tickets/W17-002-session-feed.md",
      "action": "MODIFY"
    },
    {
      "path": ".tickets/W17-003-client-live-feed.md",
      "action": "MODIFY"
    },
    {
      "path": ".tickets/W17-004-w16-005-decision-record.md",
      "action": "MODIFY"
    },
    {
      "path": ".tickets/W17-005-wave-docs.md",
      "action": "MODIFY"
    }
  ],
  "forbidden_files": [
    "orchestrator/src/**",
    "client/src/**",
    "workers/**",
    ".gates/**",
    "marketing/**"
  ],
  "context_refs": [
    "docs/CONTEXT.md",
    "docs/limitations.md",
    "docs/API.md"
  ],
  "acceptance_criteria": [
    "docs/API.md: все новые публичные export'ы волны (auth persist/server, sessions feed/server, client feed) задокументированы — гейт 10_docs_freshness зелёный (missing=0)",
    "docs/claims.json: новые утверждения только с evidence (файл/тест) и verified_by W17-00N — гейт 06_docs_claims зелёный",
    "docs/limitations.md: #12 (персистентность auth + роуты реализованы; что НЕ: TLS/rate-limit/email-подтверждение, клиентский AuthGate UI), #16 (события failover роутера видны в фиде; кольцо llm_failover_events mlog по-прежнему не читается), #28 (живой фид подключён опросом; фид глобальный без разделения по пользователям; браузерный рендер не проверялся), #29(a) (решение владельца B зафиксировано, релиза с расширением на 2026-12-13 нет) — приведены к факту",
    "docs/ROADMAP.md: строка W17 (техдолг: живой фид + персистентность auth) — DONE",
    "docs/CONTEXT.md: секция волны W17, обновлён «Следующий шаг» (открытые решения владельца без изменений: цены billing, MX-007 до релиза, аудит B7)",
    "docs/METALOGOS_EXTENSIONS.md: строка MX-007 — решение владельца B (2026-12-13) + результат сверки (релиза с расширением нет)",
    "CHANGELOG.md: записи нарядов W17-001…005 с «проверено:» (счётчики тестов, гейты)",
    "README.md: статус-блок приведён к факту (W01–W17)",
    "Наряды W17-001…005 переведены в DONE с agent_report (summary + commands_run)",
    "Проверено: гейты 01/05/06/08/09/10/11 + runner 11 гейтов PASS; валидатор ticket-v1: наряды W17 VALID; параллельность волны доказана dry-run planWave + LockMatrix (батчи зафиксированы в CHANGELOG)"
  ],
  "rollback_strategy": "git restore docs CHANGELOG.md README.md .tickets/W17-001-auth-persistence-http.md .tickets/W17-002-session-feed.md .tickets/W17-003-client-live-feed.md .tickets/W17-004-w16-005-decision-record.md .tickets/W17-005-wave-docs.md",
  "budget": {
    "max_tokens": 16000,
    "max_cost_usd": 0.2,
    "max_attempts": 3
  },
  "human_approval": false,
  "model_role": "documenter",
  "agent_report": {
    "summary": "DONE: docs волны — API.md (+36 export: auth persist/server/users/session, sessions feed/server, client feed), claims.json 35 утверждений (+8), limitations #1/#12/#13/#16/#28/#29 приведены к факту, ROADMAP (W17 DONE), CONTEXT (секция W17, обновлены «Чего нет» и «Следующий шаг»), METALOGOS_EXTENSIONS MX-007 (решение B + сверка 2026-12-13), CHANGELOG (записи нарядов + батчи), README (статус-блок W01–W17). Наряды W17 переведены в DONE с agent_report.",
    "commands_run": [
      "gate-runner runGates (11 гейтов, MLOG_BIN=0.42.0): 01 JSON 32/0, 05 links 143/broken 0, 06 claims checked=35 missing=0, 08 OK, 09 fails=0, 10 freshness checked=317 missing=0, 11 gtm checked=22 violations=0; 02/03/07 — заглушки SKIP, 04 — явный SKIP без ревьювера; VERDICT: PASS",
      "валидатор ticket-v1 + dry-run planWave/LockMatrix: 5 нарядов W17 VALID, батчи [W17-001 ∥ W17-002 ∥ W17-004] → [W17-003] → [W17-005]",
      "полный suite: orchestrator 247/247 с MLOG_BIN (229/18 skip без), client 39/39, design 18/18, gtm 19/19, autopsy 13/13, docs 8/8, companion 6/6"
    ]
  }
}
---

# Наряд W17-005: docs волны W17

## Контекст
Закрывающий наряд волны W17 (техдолг: персистентность auth + HTTP-роуты,
фид сессий оркестратора, живой фид в App, фиксация решения по W16-005).
Общие docs вынесены сюда из параллельных нарядов (непересекающиеся targets).

## Границы
- Только docs/CHANGELOG/README/наряды; код не трогается.
- Утверждения — только из результатов прогонов волны (evidence), без hype
  (гейты 06/08/11).
