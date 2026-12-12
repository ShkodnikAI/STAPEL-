import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, mkdtempSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { parseSkillMd, renderSkillMd, loadIndex, listSkills, approveSkill, type SkillMeta } from './registry.ts';
import { findSkills } from './find.ts';
import { MlogClient } from '../mlog/client.ts';

const BIN = process.env.MLOG_BIN ?? '';
const HAVE = BIN !== '' && existsSync(BIN);
const skip = HAVE ? false : 'MLOG_BIN не задан или бинарь отсутствует: bash scripts/fetch-mlog.sh';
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

// ---------------------------------------------------------------- W16-003

const LEGACY_JSON_FM = `---
{
  "id": "legacy-skill",
  "name": "legacy-skill",
  "description": "историческая форма: JSON во фронтматтере",
  "triggers": ["legacy"],
  "origin": { "repo": "https://github.com/x/y", "commit": "c1", "path": "SKILL.md" },
  "license": "unknown",
  "status": "approved-by-human",
  "sha256": "deadbeef"
}
---

Тело legacy.
`;

test('W16-003: фронтматтер — YAML на записи, обе формы на чтении (обратная совместимость)', () => {
  const meta: SkillMeta = {
    id: 'find-skills', name: 'find-skills', description: 'discovery: two, words', triggers: ['find skill'],
    origin: { repo: 'https://github.com/vercel-labs/skills', commit: 'a41bdd0', path: 'skills/find-skills/SKILL.md' },
    license: 'unknown', status: 'pending-human-approval', sha256: sha256(BODY),
  };
  const md = renderSkillMd(meta, BODY);
  // mlog читает name/description как YAML-строки: JSON-форма для него невидима
  assert.ok(/^name: "find-skills"$/m.test(md), md.split('\n').slice(0, 4).join(' | '));
  assert.ok(/^description: "discovery: two, words"$/m.test(md));
  assert.ok(!md.includes('"id":'), 'JSON-блока во фронтматтере больше нет');
  assert.deepEqual(parseSkillMd(md).meta, meta);
  // историческая JSON-форма остаётся читаемой
  const legacy = parseSkillMd(LEGACY_JSON_FM);
  assert.equal(legacy.meta?.id, 'legacy-skill');
  assert.equal(legacy.meta?.status, 'approved-by-human');
  assert.deepEqual(legacy.meta?.origin, { repo: 'https://github.com/x/y', commit: 'c1', path: 'SKILL.md' });
  assert.equal(legacy.body, '\nТело legacy.\n');
});

test('W16-003: history (список map\'ов) переживает round-trip', () => {
  const meta: SkillMeta = {
    id: 'h', name: 'h', description: 'd', triggers: [],
    origin: { repo: 'r', commit: 'c0', path: 'p' }, license: 'MIT',
    status: 'approved-by-human', sha256: 's',
    history: [{ commit: 'c-1', sha256: 's-1', at: '2026-12-01T00:00:00.000Z' }, { commit: 'c-2', sha256: 's-2', at: '2026-12-09T00:00:00.000Z' }],
  };
  assert.deepEqual(parseSkillMd(renderSkillMd(meta, BODY)).meta, meta);
});

test('W16-003:pack Стапеля читается реестром Metalogos (живой прогон 0.42.0)', { skip }, async () => {
  const { mkdtempSync: mk, rmSync: rm } = await import('node:fs');
  const { tmpdir: td } = await import('node:os');
  const dir = mk(join(td(), 'stapel-mlog-skill-'));
  try {
    const repo = join(process.cwd(), '..');
    const pack = join(repo, 'skills', 'find-skills', 'SKILL.md');
    const client = new MlogClient(BIN, { cwd: dir, env: { METALOGOS_SKILL_REGISTRY: join(dir, 'reg.json') } });
    const add = await client.skillAdd(pack);
    assert.equal(add.code, 0, add.stderr);
    const find = await client.skillFind('find');
    assert.match(find.stdout, /^find-skills \[pending\]/m, find.stdout);
    // имя взято из фронтматтера, а не из basename каталога ('SKILL')
    assert.ok(!find.stdout.includes('SKILL ['), find.stdout);
    const reg = JSON.parse(readFileSync(join(dir, 'reg.json'), 'utf-8'));
    assert.equal(reg.skills['find-skills'].name, 'find-skills');
    assert.ok(reg.skills['find-skills'].description.length > 40, 'описание не пустое');
    assert.equal(reg.skills['find-skills'].status, 'pending');
    // инъекция до аппрува запрещена (approved-only гейт MX-006)
    const read = await client.runSource(
      'pattern S(_t: String) -> String { return skill_read("find-skills") }\nflow SF { input: String = "x" -> S -> output }\n',
    );
    assert.match(read.stderr + read.stdout, /SKILL_NOT_APPROVED/);
  } finally {
    rm(dir, { recursive: true, force: true });
  }
});
