---
{
  "id": "W10-001",
  "wave_id": "W10_SKILLS",
  "priority": "P0",
  "status": "DONE",
  "requires": ["W08-002"],
  "tags": ["skills", "registry", "provenance"],
  "target_files": [
    { "path": "orchestrator/src/skills/registry.ts", "action": "CREATE" },
    { "path": "orchestrator/src/skills/find.ts", "action": "CREATE" },
    { "path": "orchestrator/src/skills/install.ts", "action": "CREATE" },
    { "path": "orchestrator/src/skills/skills.test.ts", "action": "CREATE" },
    { "path": "skills/README.md", "action": "CREATE" },
    { "path": "skills/_index.json", "action": "CREATE" },
    { "path": "skills/find-skills/SKILL.md", "action": "CREATE" },
    { "path": "docs/METALOGOS_EXTENSIONS.md", "action": "MODIFY" },
    { "path": "docs/API.md", "action": "MODIFY" }
  ],
  "forbidden_files": ["workers/billing-worker/**", "client/**"],
  "context_refs": ["PROJECT_BRIEF.md", "docs/METALOGOS_EXTENSIONS.md"],
  "acceptance_criteria": [
    "Реестр skills/_index.json + skills/<id>/SKILL.md с frontmatter provenance (repo/commit/path/license/sha256/status)",
    "findSkills: ранжирование по keyword-совпадению name/description/triggers; quality-сигналы installs/stars только если известны, иначе unknown (не выдумывать)",
    "installSkill: fetch SKILL.md (инъектируемый), карантинная запись с provenance, status pending-human-approval без явного approval",
    "approveSkill: только с by/at; иначе HUMAN_APPROVAL_REQUIRED",
    "Первый установленный скилл: vercel-labs/skills@find-skills (реальный fetch, commit из GitHub API), pending-human-approval",
    "MX-006: нативная поддержка скиллов в Metalogos — задание владельцу"
  ],
  "rollback_strategy": "git restore orchestrator/src/skills skills docs/METALOGOS_EXTENSIONS.md",
  "budget": { "max_tokens": 9000, "max_cost_usd": 0.12, "max_attempts": 3 },
  "human_approval": false,
  "model_role": "coder",
  "agent_report": {
    "summary": "Механизм скиллов (запрос владельца, образец agenticskills.io/find-skills): реестр skills/_index.json + SKILL.md с frontmatter provenance (repo/commit/path/license/sha256/status); findSkills — keyword-ранжирование, quality-сигналы unknown если не известны; installSkill — fetch raw GitHub (инъектируемый), pending-human-approval без явного approval; updateSkill — новый sha → history + снова pending; approveSkill — только by/at. Первый скилл установлен реальным fetch: vercel-labs/skills@find-skills, commit 773fb2c7bbf16781670a3520affc4abd0c6151ae (GitHub API), статус pending-human-approval — ждёт утверждения владельца. MX-006 (нативные скиллы в Metalogos) добавлен владельцу. Amendment: docs/API.md MODIFY (гейт 10). Инцидент: первая попытка scratch упала на top-level await вне package (CJS) — обёрнуто в async main, раскрыто в отчёте.",
    "commands_run": [
      "npx tsx --test src/skills/skills.test.ts — 7/7 pass",
      "npx tsx ../../.scratch-w10/install-skill.ts — installed find-skills pending-human-approval",
      "node GitHub API commits?path=skills/find-skills/SKILL.md — sha 773fb2c"
    ],
    "needs_info_questions": []
  }
}
---

# Наряд W10-001: реестр скиллов + find + install (механизм по запросу владельца)

## Цель
Запрос владельца (вне очереди): механизм работы со скиллами по образцу
agenticskills.io/skills/find-skills (Skills CLI / skills.sh / SKILL.md), но с
дисциплиной фабрики: provenance, clean-room legal, human approval, честные
quality-сигналы. Совместимость формата SKILL.md сохранена (тело без изменений).

## Metalogos-first
Нативной поддержки скиллов в mlog нет → MX-006 (задание владельцу); до доработки
механизм — адаптер Стапеля, инструкции скиллов injected в контекст learnable-паттерна.

## Зависимости
Нет новых npm: node-stdlib (fetch, fs, crypto).

## Amendment (раскрыт)
docs/API.md MODIFY: гейт 10_docs_freshness требует упоминания новых exports — раздел skills добавляется в том же наряде.

## Отчёт
agent_report: null (заполняется при REVIEW/DONE).
