---
{
  "id": "W01-002",
  "wave_id": "W01_M1",
  "priority": "P0",
  "status": "DONE",
  "requires": ["W01-001"],
  "tags": ["auth", "security"],
  "target_files": [
    { "path": "orchestrator/src/auth/session.ts", "action": "CREATE" },
    { "path": "orchestrator/src/auth/users.ts", "action": "CREATE" },
    { "path": "orchestrator/src/auth/auth.test.ts", "action": "CREATE" },
    { "path": "client/src/components/AuthGate.tsx", "action": "CREATE" }
  ],
  "forbidden_files": ["workers/billing-worker/**", ".gates/**"],
  "context_refs": ["docs/PROJECT_CHARTER.md", "PROJECT_BRIEF.md"],
  "acceptance_criteria": [
    "Пароли хранятся только как хеш memory-hard KDF (scrypt node:crypto в скелетной волне; argon2/bcrypt — отдельным нарядом на зависимость), plaintext не логируется",
    "Сессионная cookie httpOnly + SameSite; негативные тесты на неверный пароль и повторную регистрацию",
    "Выход из сессии инвалидирует её на сервере"
  ],
  "rollback_strategy": "git restore orchestrator/src/auth client/src/components/AuthGate.tsx",
  "budget": { "max_tokens": 8000, "max_cost_usd": 0.10, "max_attempts": 3 },
  "human_approval": true,
  "model_role": "coder",
  "agent_report": {
    "summary": "Аппрув владельца получен в чате 2026-12-06 («аппрув W01-002»): REVIEW -> DONE. users.ts: scrypt N=16384/r=8/p=1/keylen=64, timingSafeEqual, выравнивание тайминга для несуществующих email, DUPLICATE_REGISTRATION без plaintext. session.ts: HttpOnly+SameSite=Lax(+Secure), серверная инвалидация при logout, expiry, invalidateAllForUser. AuthGate.tsx: контракты и чистая логика без JSX (рендер — M2). 8 тестов node:test + 6 проверок логики AuthGate — зелёные. Amendment (scrypt вместо argon2/bcrypt, тесты в target) раскрыт до старта. Ограничения: in-memory хранилища, HTTP-роуты auth не реализованы — limitations.md.",
    "commands_run": [
      "npx tsx --test src/auth/auth.test.ts — 8/8 pass",
      "npx tsx -e: проверки validateCredentials/gateDecision — 6/6 ok",
      "bash .gates/01_syntax_check.sh",
      "bash .gates/05_docs_links.sh"
    ],
    "needs_info_questions": [
      "human_approval: true — подтвердите мерж W01-002 (аутентификация). До аппрува наряд остаётся в REVIEW."
    ]
  }
}
---

# Наряд W01-002: скелет аутентификации

## Цель
Пользователи, сессии, клиентский контракт AuthGate.

## Amendment (2026-12-06, planner, ДО старта, открыто)
1. target_files += orchestrator/src/auth/auth.test.ts (CREATE): негативные тесты
   обязаны жить в репозитории как evidence.
2. Acceptance #1: KDF = scrypt (node:crypto, N=16384, r=8, p=1, keylen=64) вместо
   argon2/bcrypt. Обоснование: скелетная волна без новых зависимостей; scrypt —
   memory-hard KDF стандартной библиотеки. Замена на argon2/bcrypt — отдельным
   нарядом с обоснованием зависимости.
3. AuthGate.tsx в скелетной волне — контракты и чистая логика гейта без JSX-рендера:
   react появится нарядом M2; type-only импорт типов не тянет runtime-зависимость.

## Ограничения (честно, в limitations.md)
- UserStore/SessionStore — in-memory: перезапуск процесса теряет пользователей и
  сессии. Персистентность в PostgreSQL — наряд хранения M1+ (отдельный).
- HTTP-эндпоинты auth не реализованы в этом наряде (только доменные модули +
  cookie-контракт); роуты — нарядом API M1+.

## Правила
- Менять только target_files; выход за них — отклонение наряда до мержа.
- human_approval: true — мерж только после ручного аппрува владельца.

## Отчёт
agent_report: null (заполняется при REVIEW/DONE).
