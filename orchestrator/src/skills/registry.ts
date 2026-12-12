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

/**
 * Фронтматтер SKILL.md (W16-003).
 *
 * Metalogos (MX-006, наряд №1067) читает фронтматтер как YAML-строки `name:` и
 * `description:`; наша прежняя форма — JSON во фронтматтере — для него невидима:
 * прогон `mlog skill add skills/find-skills/SKILL.md` регистрировал скилл как «SKILL»
 * (откат на basename каталога) с пустым описанием. Поэтому пишем YAML, а читаем
 * обе формы (исторические JSON-фронтматтеры остаются валидны).
 *
 * Зависимостей не добавляем: YAML здесь подмножество (скаляры, блоки списков,
 * один вложенный map, список flat-map'ов) и разбирается вручную.
 */
const FIRST_KEY = /^\s*([A-Za-z0-9_]+):/;

function decodeScalar(raw: string): unknown {
  const v = raw.trim();
  if (v === '[]') return [];
  if (v.startsWith('"') && v.endsWith('"') && v.length >= 2) {
    try {
      return JSON.parse(v) as string;
    } catch {
      return v.slice(1, -1);
    }
  }
  if (/^-?\d+(\.\d+)?$/.test(v)) return Number(v);
  return v;
}

function encodeScalar(value: string | number): string {
  if (typeof value === 'number') return String(value);
  return JSON.stringify(String(value).replace(/\s*\n\s*/g, ' '));
}

/** Подмножество YAML → объект: скаляры, списки скаляров, вложенные map'ы, списки map'ов. */
function parseYamlSubset(block: string): Record<string, unknown> {
  const lines = block.replace(/\r\n/g, '\n').split('\n');
  const out: Record<string, unknown> = {};
  let i = 0;
  while (i < lines.length) {
    const line = lines[i];
    if (line.trim() === '' || line.startsWith('#')) {
      i += 1;
      continue;
    }
    const key = /^([A-Za-z0-9_]+):(.*)$/.exec(line);
    if (!key) {
      i += 1;
      continue; // чужая вложенность сюда не попадает: вложенные строки забирает блок ниже
    }
    const rest = key[2].trim();
    if (rest !== '') {
      out[key[1]] = decodeScalar(rest);
      i += 1;
      continue;
    }
    const body: string[] = [];
    i += 1;
    while (i < lines.length && (lines[i].startsWith(' ') || lines[i].trim() === '')) {
      if (lines[i].trim() !== '') body.push(lines[i]);
      i += 1;
    }
    out[key[1]] = parseYamlBlock(body);
  }
  return out;
}

/** Строки блока (каждая с ведущим пробелом): список скаляров, список map'ов или map. */
function parseYamlBlock(body: string[]): unknown {
  if (body.length === 0) return undefined;
  const indent = (l: string): number => l.length - l.trimStart().length;
  const first = body[0];
  if (!/^\s*-\s/.test(first)) {
    const flat: Record<string, unknown> = {};
    for (const l of body) {
      const m = /^\s*([A-Za-z0-9_]+):(.*)$/.exec(l);
      if (m) flat[m[1]] = decodeScalar(m[2]);
    }
    return flat;
  }
  const base = indent(first);
  const rows: unknown[] = [];
  let cur: Record<string, unknown> | null = null;
  for (const l of body) {
    const dash = /^(\s*)-\s+(.*)$/.exec(l);
    if (dash && dash[1].length === base) {
      const kv = /^([A-Za-z0-9_]+):(.*)$/.exec(dash[2]);
      if (!kv) {
        rows.push(decodeScalar(dash[2]));
        cur = null;
      } else {
        cur = {};
        cur[kv[1]] = decodeScalar(kv[2]);
        rows.push(cur);
      }
      continue;
    }
    const kv = /^\s*([A-Za-z0-9_]+):(.*)$/.exec(l);
    if (kv && cur) cur[kv[1]] = decodeScalar(kv[2]);
    else if (kv) rows.push({ [kv[1]]: decodeScalar(kv[2]) });
  }
  return rows;
}

/** YAML-блок из meta: name/description первыми строками — их читает mlog. */
function renderYaml(meta: SkillMeta): string {
  const lines: string[] = [];
  lines.push(`id: ${encodeScalar(meta.id)}`);
  lines.push(`name: ${encodeScalar(meta.name)}`);
  lines.push(`description: ${encodeScalar(meta.description)}`);
  const triggers = meta.triggers ?? [];
  if (triggers.length === 0) lines.push('triggers: []');
  else {
    lines.push('triggers:');
    for (const t of triggers) lines.push(`  - ${encodeScalar(t)}`);
  }
  lines.push('origin:');
  lines.push(`  repo: ${encodeScalar(meta.origin?.repo ?? '')}`);
  lines.push(`  commit: ${encodeScalar(meta.origin?.commit ?? '')}`);
  lines.push(`  path: ${encodeScalar(meta.origin?.path ?? '')}`);
  lines.push(`license: ${encodeScalar(meta.license ?? 'unknown')}`);
  lines.push(`status: ${encodeScalar(meta.status)}`);
  lines.push(`sha256: ${encodeScalar(meta.sha256)}`);
  if (typeof meta.installs === 'number') lines.push(`installs: ${meta.installs}`);
  if (typeof meta.stars === 'number') lines.push(`stars: ${meta.stars}`);
  if (meta.history && meta.history.length === 0) lines.push('history: []');
  if (meta.history?.length) {
    lines.push('history:');
    for (const h of meta.history) {
      lines.push(`  - commit: ${h.commit}`);
      lines.push(`    sha256: ${h.sha256}`);
      lines.push(`    at: ${encodeScalar(h.at)}`);
    }
  }
  return lines.join('\n');
}

function frontmatterKeys(block: string): boolean {
  return FIRST_KEY.test(block.split('\n')[0] ?? '');
}

export function parseSkillMd(text: string): { meta: SkillMeta | null; body: string } {
  const m = /^---\n([\s\S]*?)\n---\n?/.exec(text);
  if (!m) return { meta: null, body: text };
  const block = m[1].trim();
  const meta = block.startsWith('{')
    ? (JSON.parse(block) as SkillMeta) // историческая форма: JSON во фронтматтере
    : frontmatterKeys(block)
      ? (parseYamlSubset(block) as unknown as SkillMeta)
      : null;
  return { meta, body: text.slice(m[0].length) };
}

export function renderSkillMd(meta: SkillMeta, body: string): string {
  return `---\n${renderYaml(meta)}\n---\n${body}`;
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
