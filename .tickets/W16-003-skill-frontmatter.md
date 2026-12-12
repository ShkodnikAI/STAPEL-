---
{
  "id": "W16-003",
  "wave_id": "W16",
  "priority": "P1",
  "status": "DONE",
  "requires": [
    "W16-001"
  ],
  "tags": [
    "mlog",
    "skills",
    "interop",
    "MX-006"
  ],
  "target_files": [
    {
      "path": "orchestrator/src/skills/registry.ts",
      "action": "MODIFY"
    },
    {
      "path": "orchestrator/src/skills/skills.test.ts",
      "action": "MODIFY"
    },
    {
      "path": "skills/find-skills/SKILL.md",
      "action": "MODIFY"
    }
  ],
  "forbidden_files": [
    "orchestrator/src/waves/**",
    "orchestrator/src/mlog/**",
    "client/**",
    "workers/**",
    ".gates/**",
    "docs/**",
    ".tickets/**",
    "skills/_index.json"
  ],
  "context_refs": [
    "orchestrator/src/skills/registry.ts",
    "docs/SKILLS.md",
    "skills/_index.json"
  ],
  "acceptance_criteria": [
    "renderSkillMd пишет YAML-фронтматтер (name/description первыми строками) — прочитываемый `mlog skill add` без отката на basename каталога",
    "parseSkillMd принимает обе формы: YAML (новая) и JSON-во-фронтматтере (исторические файлы) — обратная совместимость, без новых runtime-зависимостей",
    "skills/find-skills/SKILL.md конвертирован в YAML и сохраняет id/triggers/origin/license/status",
    "Проверено на реальном бинаре: `mlog skill add skills/find-skills/SKILL.md` регистрирует имя find-skills (не SKILL) и описание непустое",
    "suite skills.test.ts зелёный (в т.ч. round-trip renderSkillMd→parseSkillMd)"
  ],
  "rollback_strategy": "git restore orchestrator/src/skills/registry.ts orchestrator/src/skills/skills.test.ts skills/find-skills/SKILL.md",
  "budget": {
    "max_tokens": 9000,
    "max_cost_usd": 0.12,
    "max_attempts": 3
  },
  "human_approval": false,
  "model_role": "coder",
  "agent_report": {
    "summary": "orchestrator/src/skills/registry.ts: renderSkillMd пишет YAML-подмножество (id/name первыми строками, description одной строкой в двойных кавычках — свёрнутый блок mlog читает как '>-', это проверено), parseSkillMd читает обе формы (YAML и исторический JSON во фронтматтере) без новых зависимостей. skills/find-skills/SKILL.md сконвертирован конвертером на самом себе: тело осталось байт-в-байт, sha256 тела == sha256 в _index.json (c00eeea0e13e…), meta переживает round-trip.",
    "commands_run": [
      "npx tsx --test src/skills/skills.test.ts → 10/10 (с MLOG_BIN)",
      "mlog skill add skills/find-skills/SKILL.md → 'skill: find-skills', registry name=find-skills, description 182 символа, status=pending (до правки: 'SKILL' и пустое описание)",
      "mlog skill find find → 'find-skills [pending] …'",
      "skill_read(\"find-skills\") до аппрува → [SKILL_NOT_APPROVED]; после mlog skill approve --actor → вернул тело (approved-only гейт)",
      "git status после прогонов — реестр и packs писались во временный каталог, репозиторий чист"
    ]
  }
}
---

# Наряд W16-003: фронтматтер SKILL.md, читаемый mlog

## Цель
MX-006 реализован (`mlog skill add/find/approve`, approved-only инъекция — проверено
живым прогоном). Но `mlog skill add` читает фронтматтер как YAML (`name:`, `description:`),
а Стапель пишет JSON во фронтматтере: прогон зарегистрировал наш скилл как `SKILL`
с пустым описанием (откат на basename каталога). Нужно привести вывод к YAML,
сохранив чтение исторических JSON-файлов.

## Граница
_index.json и реестр-гейты не меняются; новых runtime-зависимостей не добавляем.
