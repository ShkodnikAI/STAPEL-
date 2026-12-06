import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { parseSkillMd, renderSkillMd, loadIndex, listSkills, approveSkill, type SkillMeta } from './registry.ts';
import { findSkills } from './find.ts';
import { installSkill, updateSkill, sha256 } from './install.ts';

const fresh = () => mkdtempSync(join(tmpdir(), 'stapel-skills-'));
const BODY = '# Find Skills\n\nUse this skill when the user asks to find a skill.\n';
const fakeFetch = (body: string, ok = true): typeof fetch =>
  (async () => ({ ok, status: ok ? 200 : 404, text: async () => body })) as unknown as typeof fetch;
const SRC = { owner: 'vercel-labs', repo: 'skills', commit: 'a41bdd0', path: 'skills/find-skills/SKILL.md' };

test('parse/render round-trip: frontmatter + тело без изменений', () => {
  const meta: SkillMeta = {
    id: 'find-skills', name: 'find-skills', description: 'discovery', triggers: ['find skill'],
    origin: { repo: 'https://github.com/vercel-labs/skills', commit: 'a41bdd0', path: SRC.path },
    license: 'unknown', status: 'pending-human-approval', sha256: sha256(BODY),
  };
  const md = renderSkillMd(meta, BODY);
  const back = parseSkillMd(md);
  assert.deepEqual(back.meta, meta);
  assert.equal(back.body, BODY);
  assert.equal(parseSkillMd(BODY).meta, null);
});

test('install: provenance + sha256 + pending-human-approval; индекс обновлён', async () => {
  const root = fresh();
  const meta = await installSkill({ root, source: SRC, description: 'skill discovery', triggers: ['find skill', 'search skills'], fetchImpl: fakeFetch(BODY) });
  assert.equal(meta.id, 'find-skills');
  assert.equal(meta.status, 'pending-human-approval');
  assert.equal(meta.sha256, sha256(BODY));
  assert.equal(meta.origin.commit, 'a41bdd0');
  const idx = loadIndex(root);
  assert.equal(idx.skills.length, 1);
  assert.ok(readFileSync(join(root, 'find-skills', 'SKILL.md'), 'utf-8').includes(BODY.trim()));
  assert.deepEqual(listSkills(root).map((s) => s.id), ['find-skills']);
});

test('install без approval не даёт approved; approve только с by/at', async () => {
  const root = fresh();
  await installSkill({ root, source: SRC, fetchImpl: fakeFetch(BODY) });
  assert.throws(() => approveSkill(root, 'find-skills', { by: '', at: '' }), /HUMAN_APPROVAL_REQUIRED/);
  approveSkill(root, 'find-skills', { by: 'owner', at: '2026-12-06' });
  assert.equal(loadIndex(root).skills[0].status, 'approved-by-human');
  assert.equal(listSkills(root)[0].status, 'approved-by-human');
});

test('install: HTTP отказ → SKILL_FETCH_FAILED loud', async () => {
  await assert.rejects(() => installSkill({ root: fresh(), source: SRC, fetchImpl: fakeFetch('', false) }), /SKILL_FETCH_FAILED/);
});

test('find: ранжирование по keyword; quality unknown не выдумывается', async () => {
  const root = fresh();
  await installSkill({ root, source: SRC, description: 'skill discovery meta-skill', triggers: ['find skill', 'search skills'], fetchImpl: fakeFetch(BODY) });
  const hits = findSkills('find skill discovery', loadIndex(root).skills);
  assert.equal(hits.length, 1);
  assert.ok(hits[0].score > 0);
  assert.equal(hits[0].quality.installs, 'unknown');
  assert.equal(hits[0].quality.stars, 'unknown');
  assert.deepEqual(findSkills('quantum cooking', loadIndex(root).skills), []);
});

test('find: известные installs/stars передаются как есть', () => {
  const meta: SkillMeta = {
    id: 'x', name: 'react-best-practices', description: 'react performance', triggers: ['react'],
    origin: { repo: 'r', commit: 'c', path: 'p' }, license: 'MIT', status: 'approved-by-human',
    sha256: 'h', installs: 185000, stars: 41500,
  };
  const hits = findSkills('react performance', [meta]);
  assert.equal(hits[0].quality.installs, 185000);
  assert.equal(hits[0].quality.stars, 41500);
});

test('update: новое содержимое → новый sha, history, снова pending; без изменений → updated false', async () => {
  const root = fresh();
  await installSkill({ root, source: SRC, fetchImpl: fakeFetch(BODY) });
  approveSkill(root, 'find-skills', { by: 'owner', at: '2026-12-06' });
  const same = await updateSkill(root, 'find-skills', { commit: 'a41bdd0', fetchImpl: fakeFetch(BODY) });
  assert.equal(same.updated, false);
  const upd = await updateSkill(root, 'find-skills', { commit: 'bbb222', fetchImpl: fakeFetch(BODY + '\nnew line\n') });
  assert.equal(upd.updated, true);
  assert.equal(upd.meta.status, 'pending-human-approval');
  assert.equal(upd.meta.origin.commit, 'bbb222');
  assert.equal(upd.meta.history!.length, 1);
  assert.equal(upd.meta.history![0].commit, 'a41bdd0');
});
