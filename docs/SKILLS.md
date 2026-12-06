# Механизм скиллов Стапеля

Запрос владельца (2026-12-06, вне очереди): механизм работы со скиллами по образцу
[agenticskills.io/skills/find-skills](https://agenticskills.io/skills/find-skills) —
мета-скилл Vercel Labs для Skills CLI (`npx skills find/add/update`, экосистема skills.sh).
Стапель принимает формат `SKILL.md` открытой экосистемы и добавляет дисциплину фабрики.

## Формат и реестр
- `skills/<id>/SKILL.md`: frontmatter (JSON между `---`) + тело инструкции без изменений.
- Frontmatter: `id/name/description/triggers`, `origin {repo, commit, path}`, `license`,
  `sha256` тела, `status`, опционально `installs/stars`, `history` обновлений.
- Реестр: `skills/_index.json` (версия + записи).

## Жизненный цикл
1. **find** — `findSkills(query, skills)`: keyword-совпадение name/description/triggers,
   ранжирование по score. Quality-сигналы `installs/stars` передаются только если известны,
   иначе `unknown`: популярность не выдумывается и не заменяет ревью безопасности.
2. **install** — `installSkill({root, source{owner,repo,commit,path}, ...})`: fetch
   `raw.githubusercontent.com` (fetch инъектируется для тестов), запись с provenance,
   статус `pending-human-approval`. Отказ fetch → `SKILL_FETCH_FAILED` (loud).
3. **approve** — `approveSkill(root, id, {by, at})`: только явное утверждение человеком;
   без by/at → `HUMAN_APPROVAL_REQUIRED`.
4. **use** — `useSkills(root, ids)` / `skillContextForAgent(root, ids)`: контекст только
   approved-скиллов; pending → `SKILL_NOT_APPROVED`, неизвестный → `SKILL_UNKNOWN`.
   Строка идёт в `contextMarkdown` learnable-паттерна mlog (W05-002) — Metalogos-first.
5. **update** — `updateSkill(root, id, {commit})`: новый sha256 → запись в `history`,
   статус снова `pending-human-approval` (новое содержимое утверждает человек заново).

## Первый установленный скилл
`skills/find-skills/` — vercel-labs/skills, commit `773fb2c7bbf16781670a3520affc4abd0c6151ae`
(резолв через GitHub API commits?path=skills/find-skills/SKILL.md), sha256 тела
`c00eeea0e13e…`, license `unknown` (не проверена), installs/stars не заявлены.
Статус: **pending-human-approval** — использование в агентах запрещено до утверждения владельцем.

## Пример поиска в открытой экосистеме (справочно, CLI Vercel Labs)
```bash
npx skills find react performance
```
В Стапеле поиск идёт по локальному реестру (`findSkills`); установка из экосистемы —
через `installSkill` с provenance, а не копированием вручную.

## Metalogos-first
Нативной поддержки скиллов в Metalogos нет → задание **MX-006** владельцу
(`docs/METALOGOS_EXTENSIONS.md`): `mlog skill add/find/approve`, provenance-хранилище,
инъекция только approved-инструкций. До доработки механизм — адаптер Стапеля
(`orchestrator/src/skills/`), инструкции injected через contextMarkdown.

## Проверено
- `orchestrator/src/skills/skills.test.ts` — 7/7 (parse/install/approve/find/update).
- `orchestrator/src/skills/use.test.ts` — 4/4 (loud-отказы, provenance-контекст, сброс approval).
- Реальный fetch find-skills: installed pending-human-approval, find score=13, installs=unknown.
