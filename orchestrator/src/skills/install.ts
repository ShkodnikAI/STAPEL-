/**
 * install/update скиллов (L2): fetch SKILL.md из GitHub raw (инъектируемый fetch),
 * карантинная запись с provenance (repo/commit/path/license/sha256), статус
 * pending-human-approval без явного approval. Тело SKILL.md не модифицируется.
 */
import { writeFileSync, mkdirSync, readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { join } from 'node:path';
import { loadIndex, saveIndex, parseSkillMd, renderSkillMd, type SkillMeta } from './registry.ts';

export interface SkillSource {
  owner: string;
  repo: string;
  commit: string;
  path: string;
}

export interface InstallOpts {
  root: string;
  source: SkillSource;
  description?: string;
  triggers?: string[];
  license?: string;
  installs?: number;
  stars?: number;
  approval?: { by: string; at: string };
  fetchImpl?: typeof fetch;
}

export const sha256 = (text: string): string => createHash('sha256').update(text, 'utf-8').digest('hex');

export async function installSkill(opts: InstallOpts): Promise<SkillMeta> {
  const id = opts.source.path.split('/').slice(-2, -1)[0] ?? opts.source.path;
  const url = `https://raw.githubusercontent.com/${opts.source.owner}/${opts.source.repo}/${opts.source.commit}/${opts.source.path}`;
  const f = opts.fetchImpl ?? fetch;
  const r = await f(url);
  if (!r.ok) throw new Error('SKILL_FETCH_FAILED: ' + url + ' HTTP ' + r.status);
  const body = await r.text();
  const meta: SkillMeta = {
    id,
    name: id,
    description: opts.description ?? '',
    triggers: opts.triggers ?? [],
    origin: { repo: `https://github.com/${opts.source.owner}/${opts.source.repo}`, commit: opts.source.commit, path: opts.source.path },
    license: opts.license ?? 'unknown',
    status: opts.approval && opts.approval.by && opts.approval.at ? 'approved-by-human' : 'pending-human-approval',
    sha256: sha256(body),
    ...(opts.installs !== undefined ? { installs: opts.installs } : {}),
    ...(opts.stars !== undefined ? { stars: opts.stars } : {}),
  };
  mkdirSync(join(opts.root, id), { recursive: true });
  writeFileSync(join(opts.root, id, 'SKILL.md'), renderSkillMd(meta, body), 'utf-8');
  const idx = loadIndex(opts.root);
  idx.skills = idx.skills.filter((s) => s.id !== id);
  idx.skills.push(meta);
  saveIndex(opts.root, idx);
  return meta;
}

export async function updateSkill(root: string, id: string, opts: { commit: string; fetchImpl?: typeof fetch }): Promise<{ updated: boolean; meta: SkillMeta }> {
  const idx = loadIndex(root);
  const old = idx.skills.find((s) => s.id === id);
  if (!old) throw new Error('SKILL_UNKNOWN: ' + id);
  const source: SkillSource = {
    owner: old.origin.repo.replace('https://github.com/', '').split('/')[0],
    repo: old.origin.repo.replace('https://github.com/', '').split('/')[1],
    commit: opts.commit,
    path: old.origin.path,
  };
  const f = opts.fetchImpl ?? fetch;
  const url = `https://raw.githubusercontent.com/${source.owner}/${source.repo}/${source.commit}/${source.path}`;
  const r = await f(url);
  if (!r.ok) throw new Error('SKILL_FETCH_FAILED: ' + url + ' HTTP ' + r.status);
  const body = await r.text();
  const hash = sha256(body);
  if (hash === old.sha256) return { updated: false, meta: old };
  const meta: SkillMeta = {
    ...old,
    origin: { ...old.origin, commit: opts.commit },
    sha256: hash,
    status: 'pending-human-approval', // новое содержимое — снова утверждение человеком
    history: [...(old.history ?? []), { commit: old.origin.commit, sha256: old.sha256, at: new Date().toISOString() }],
  };
  writeFileSync(join(root, id, 'SKILL.md'), renderSkillMd(meta, body), 'utf-8');
  idx.skills = idx.skills.map((s) => (s.id === id ? meta : s));
  saveIndex(root, idx);
  return { updated: true, meta };
}

export function skillFileSha(root: string, id: string): string {
  const { body } = parseSkillMd(readFileSync(join(root, id, 'SKILL.md'), 'utf-8'));
  return sha256(body);
}
