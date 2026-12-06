import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { approveSkill } from './registry.ts';
import { installSkill } from './install.ts';
import { useSkills, skillContextForAgent } from './use.ts';

const fresh = () => mkdtempSync(join(tmpdir(), 'stapel-skills-use-'));
const BODY = '# Find Skills\n\nUse this skill when the user asks to find a skill.\n';
const fakeFetch = (body: string): typeof fetch =>
  (async () => ({ ok: true, status: 200, text: async () => body })) as unknown as typeof fetch;
const SRC = { owner: 'vercel-labs', repo: 'skills', commit: '773fb2c', path: 'skills/find-skills/SKILL.md' };

test('useSkills: pending → SKILL_NOT_APPROVED loud; unknown → SKILL_UNKNOWN', async () => {
  const root = fresh();
  await installSkill({ root, source: SRC, fetchImpl: fakeFetch(BODY) });
  assert.throws(() => useSkills(root, ['find-skills']), /SKILL_NOT_APPROVED/);
  assert.throws(() => useSkills(root, ['nope']), /SKILL_UNKNOWN/);
});

test('useSkills: approved → тело без изменений + provenance-заголовок', async () => {
  const root = fresh();
  await installSkill({ root, source: SRC, fetchImpl: fakeFetch(BODY) });
  approveSkill(root, 'find-skills', { by: 'owner', at: '2026-12-06' });
  const ctx = useSkills(root, ['find-skills']);
  assert.ok(ctx.includes(BODY.trim()));
  assert.ok(ctx.includes('## Skill: find-skills (https://github.com/vercel-labs/skills@773fb2c)'));
});

test('skillContextForAgent: пустой список → пусто; иначе заголовок + контекст', async () => {
  const root = fresh();
  assert.equal(skillContextForAgent(root, []), '');
  await installSkill({ root, source: SRC, fetchImpl: fakeFetch(BODY) });
  approveSkill(root, 'find-skills', { by: 'owner', at: '2026-12-06' });
  const ctx = skillContextForAgent(root, ['find-skills']);
  assert.ok(ctx.startsWith('# Утверждённые скиллы'));
  assert.ok(ctx.includes('Use this skill when the user asks to find a skill.'));
});

test('интеграция с mlog: skillContextForAgent → buildPrepareSource содержит инструкции', async () => {
  const root = fresh();
  await installSkill({ root, source: SRC, fetchImpl: fakeFetch(BODY) });
  approveSkill(root, 'find-skills', { by: 'owner', at: '2026-12-06' });
  const { buildPrepareSource } = await import('../mlog/agent.ts');
  const src = buildPrepareSource(skillContextForAgent(root, ['find-skills']), 'найди скилл для changelog');
  assert.ok(src.includes('Use this skill when the user asks to find a skill.'));
  assert.ok(src.includes('entity ctx: String'));
});

test('обновление скилла сбрасывает approval: use снова loud', async () => {
  const root = fresh();
  await installSkill({ root, source: SRC, fetchImpl: fakeFetch(BODY) });
  approveSkill(root, 'find-skills', { by: 'owner', at: '2026-12-06' });
  const { updateSkill } = await import('./install.ts');
  await updateSkill(root, 'find-skills', { commit: 'ccc333', fetchImpl: fakeFetch(BODY + 'changed\n') });
  assert.throws(() => useSkills(root, ['find-skills']), /SKILL_NOT_APPROVED/);
});
