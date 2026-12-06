/**
 * Реестр скиллов (L2): skills/_index.json + skills/<id>/SKILL.md с frontmatter
 * provenance. Формат тела SKILL.md совместим с открытой экосистемой (skills.sh).
 */
import { readFileSync, writeFileSync, existsSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

export interface SkillOrigin {
  repo: string;
  commit: string;
  path: string;
}

export interface SkillMeta {
  id: string;
  name: string;
  description: string;
  triggers: string[];
  origin: SkillOrigin;
  license: string;
  status: 'pending-human-approval' | 'approved-by-human';
  sha256: string;
  installs?: number;
  stars?: number;
  history?: { commit: string; sha256: string; at: string }[];
}

export interface SkillsIndex {
  version: string;
  skills: SkillMeta[];
}

export function parseSkillMd(text: string): { meta: SkillMeta | null; body: string } {
  const m = /^---\n([\s\S]*?)\n---\n?/.exec(text);
  if (!m) return { meta: null, body: text };
  return { meta: JSON.parse(m[1]) as SkillMeta, body: text.slice(m[0].length) };
}

export function renderSkillMd(meta: SkillMeta, body: string): string {
  return `---\n${JSON.stringify(meta, null, 2)}\n---\n${body}`;
}

export function loadIndex(root: string): SkillsIndex {
  const p = join(root, '_index.json');
  if (!existsSync(p)) return { version: '1.0.0', skills: [] };
  return JSON.parse(readFileSync(p, 'utf-8')) as SkillsIndex;
}

export function saveIndex(root: string, idx: SkillsIndex): void {
  writeFileSync(join(root, '_index.json'), JSON.stringify(idx, null, 2) + '\n', 'utf-8');
}

export function listSkills(root: string): SkillMeta[] {
  if (!existsSync(root)) return [];
  const out: SkillMeta[] = [];
  for (const dir of readdirSync(root)) {
    const p = join(root, dir, 'SKILL.md');
    if (!existsSync(p)) continue;
    const { meta } = parseSkillMd(readFileSync(p, 'utf-8'));
    if (meta) out.push(meta);
  }
  return out;
}

export function readSkillBody(root: string, id: string): string {
  const p = join(root, id, 'SKILL.md');
  if (!existsSync(p)) throw new Error('SKILL_UNKNOWN: ' + id);
  return parseSkillMd(readFileSync(p, 'utf-8')).body;
}

export function approveSkill(root: string, id: string, approval: { by: string; at: string }): void {
  if (!approval.by || !approval.at) throw new Error('HUMAN_APPROVAL_REQUIRED: skill needs explicit human approval');
  const idx = loadIndex(root);
  const e = idx.skills.find((s) => s.id === id);
  if (!e) throw new Error('SKILL_UNKNOWN: ' + id);
  e.status = 'approved-by-human';
  saveIndex(root, idx);
  const p = join(root, id, 'SKILL.md');
  const { meta, body } = parseSkillMd(readFileSync(p, 'utf-8'));
  if (meta) {
    meta.status = 'approved-by-human';
    writeFileSync(p, renderSkillMd(meta, body), 'utf-8');
  }
}
