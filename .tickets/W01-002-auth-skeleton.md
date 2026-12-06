---
{
  "id": "W01-002",
  "wave_id": "W01_M1",
  "priority": "P0",
  "status": "PENDING",
  "requires": [
    "W01-001"
  ],
  "tags": [
    "auth",
    "security"
  ],
  "target_files": [
    {
      "path": "orchestrator/src/auth/session.ts",
      "action": "CREATE"
    },
    {
      "path": "orchestrator/src/auth/users.ts",
      "action": "CREATE"
    },
    {
      "path": "client/src/components/AuthGate.tsx",
      "action": "CREATE"
    }
  ],
  "forbidden_files": [
    "workers/billing-worker/**",
    ".gates/**"
  ],
  "context_refs": [
    "docs/PROJECT_CHARTER.md",
    "PROJECT_BRIEF.md"
  ],
  "acceptance_criteria": [
    "Пароли хранятся только как хеш (argon2/bcrypt), plaintext не логируется",
    "Сессионная cookie httpOnly + SameSite; негативные тесты на неверный пароль и повторную регистрацию",
    "Выход из сессии инвалидирует её на сервере"
  ],
  "rollback_strategy": "git restore orchestrator/src/auth client/src/components/AuthGate.tsx",
  "budget": {
    "max_tokens": 8000,
    "max_cost_usd": 0.1,
    "max_attempts": 3
  },
  "human_approval": true,
  "model_role": "coder",
  "agent_report": null
}
---

# Наряд W01-002: W01-002-auth-skeleton

## Цель
Скелет аутентификации: пользователи, сессии, клиентский AuthGate.

## Правила
- Менять только target_files; выход за них — отклонение наряда до мержа.
- Не хватает данных — STOP + NEEDS_INFO, не импровизация.
- Завершение — status REVIEW + отчёт (что изменено, чем проверено, что осталось).

## Отчёт
agent_report: null (заполняется при REVIEW/DONE).
