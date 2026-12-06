---
{
  "id": "W06-003",
  "wave_id": "W06_M5",
  "priority": "P1",
  "status": "DONE",
  "requires": ["W06-002"],
  "tags": ["waves", "report", "honesty"],
  "target_files": [
    { "path": "orchestrator/src/waves/report.ts", "action": "CREATE" },
    { "path": "orchestrator/src/waves/report.test.ts", "action": "CREATE" }
  ],
  "forbidden_files": ["workers/billing-worker/**", "client/**"],
  "context_refs": ["PROJECT_BRIEF.md", "orchestrator/src/waves/runner.ts"],
  "acceptance_criteria": [
    "renderWaveReport: Markdown-таблица нарядов (статус, попытки, evidence/причина) + totals",
    "Секция «Честность»: все паузы/эскалации с причинами; если их нет — явная строка об этом",
    "Детерминированный вывод; статусы и причины как в журнале, без приукрашивания"
  ],
  "rollback_strategy": "git restore orchestrator/src/waves/report.ts orchestrator/src/waves/report.test.ts",
  "budget": { "max_tokens": 5000, "max_cost_usd": 0.06, "max_attempts": 3 },
  "human_approval": false,
  "model_role": "documenter",
  "agent_report": {
    "summary": "renderWaveReport: Markdown-таблица (наряд/статус/попытки/evidence-причина), totals, секция «Честность» со всеми паузами и причинами либо явной строкой об их отсутствии; детерминированный вывод. 4 теста; полный orchestrator с MLOG_BIN: 84/84 pass, 0 skipped; без бинаря: 77 pass + 7 skip (mlog-тесты честно скипаются). Поправка отчёта: первая формулировка заявила «75/75 с MLOG_BIN», хотя прогон шёл без бинаря (77/7skip) — исправлено follow-up коммитом после перепрогона с MLOG_BIN. Волна W06_M5 закрыта (3/3) — работа не зависела от MX-доработок платформы.",
    "commands_run": [
      "npx tsx --test src/waves/report.test.ts — 4/4 pass (pipefail)",
      "npx tsc --noEmit -p orchestrator — OK",
      "полный прогон orchestrator без MLOG_BIN — 77 pass / 7 skip (первый прогон, отчёт поправлен)", "MLOG_BIN=… полный прогон orchestrator — 84/84 pass, 0 skipped"
    ],
    "needs_info_questions": []
  }
}
---

# Наряд W06-003: отчёт волны (Markdown + секция «Честность»)

## Цель
Отчёт волны для владельца и для CONTEXT: статусы, evidence, totals, паузы с причинами.
Не зависит от MX-доработок (слой Стапеля; MX-003 позже даст нативный wave_report).

## Зависимости
Нет новых npm.

## Отчёт
agent_report: null (заполняется при REVIEW/DONE).
