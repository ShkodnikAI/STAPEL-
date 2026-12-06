# Скиллы Стапеля (skills/)

Механизм работы со скиллами по запросу владельца (образец: agenticskills.io /
skills.sh / Vercel Labs find-skills). Формат тела `SKILL.md` совместим с открытой
экосистемой; поверх — frontmatter provenance фабрики.

## Правила
- Каждый скилл: `skills/<id>/SKILL.md` + запись в `_index.json`.
- Provenance: repo/commit/path/license/sha256; тело не модифицируется.
- Установка и обновление → `pending-human-approval`; использование в агентах
  разрешено только после `approved-by-human` (явные by/at).
- Quality-сигналы (installs/stars) — только известные; иначе `unknown`.
  Популярность ≠ ревью безопасности (см. find-skills «When not to use»).
- Инструкции скиллов injected в контекст learnable-паттерна mlog (Metalogos-first);
  нативная поддержка скиллов в Metalogos — задание MX-006 владельцу.

## Команды механизма (orchestrator/src/skills/)
- `findSkills(query, skills)` — keyword-поиск с ранжированием.
- `installSkill({root, source, ...})` — fetch raw GitHub + provenance + pending.
- `updateSkill(root, id, {commit})` — новый sha → history + снова pending.
- `approveSkill(root, id, {by, at})` — явное утверждение человеком.
- `useSkills(root, ids)` (W10-002) — контекст только approved-скиллов.
