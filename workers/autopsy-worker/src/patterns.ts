/**
 * Техничка (L3): clean-room библиотека паттернов (ТЗ B6/S3). Карточка = описание +
 * provenance + собственная реализация; чужой код НЕ копируется. Регистрация —
 * только после явного утверждения человеком (patterns/README.md).
 */
import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';

export interface PatternOrigin {
  repo: string;
  commit: string;
  file: string;
  license: string;
}

export interface PatternProposal {
  id: string;
  name: string;
  origin: PatternOrigin;
  description: string;
  provides: string[];
  gates?: string[];
  anti?: boolean;
}

export interface IndexEntry {
  id: string;
  file: string;
  origin: string;
  legal: string;
  status: string;
}

export interface PatternsIndex {
  version: string;
  patterns: IndexEntry[];
}

export const CLEAN_ROOM_LEGAL = 'clean-room: описание и собственная реализация; чужой код не копируется (B6)';

export function cleanRoomCheck(cardText: string, foreignSource: string): void {
  for (const line of foreignSource.split('\n')) {
    const t = line.trim();
    if (t.length >= 20 && cardText.includes(t)) {
      throw new Error('CLEAN_ROOM_VIOLATION: verbatim foreign line in card: ' + t.slice(0, 40));
    }
  }
}

export function proposePattern(root: string, p: PatternProposal, foreignSource?: string): { file: string; entry: IndexEntry } {
  const id = p.anti ? 'anti-' + p.id : p.id;
  const file = id + '.yaml';
  const card = [
    `id: ${id}`,
    `name: ${p.name}`,
    'version: 0.1',
    `origin_repo: ${p.origin.repo}`,
    `origin_commit: ${p.origin.commit}`,
    `origin_file: ${p.origin.file}`,
    `origin_license: ${p.origin.license}`,
    `legal: "${CLEAN_ROOM_LEGAL}"`,
    'status: pending-human-approval',
    `description: "${p.description.replace(/"/g, '\\"')}"`,
    'provides:',
    ...p.provides.map((x) => `  - "${x}"`),
    ...(p.gates && p.gates.length > 0 ? ['gates:', ...p.gates.map((g) => `  - ${g}`)] : []),
    ...(p.anti ? ['anti_pattern: true', 'verdict: МУСОР'] : []),
    '',
  ].join('\n');
  if (foreignSource !== undefined) cleanRoomCheck(card, foreignSource);
  mkdirSync(root, { recursive: true });
  writeFileSync(join(root, file), card, 'utf-8');
  const idxPath = join(root, '_index.json');
  const idx: PatternsIndex = existsSync(idxPath) ? JSON.parse(readFileSync(idxPath, 'utf-8')) : { version: '1.0.0', patterns: [] };
  const entry: IndexEntry = {
    id,
    file,
    origin: `${p.origin.repo}@${p.origin.commit}:${p.origin.file}`,
    legal: CLEAN_ROOM_LEGAL,
    status: 'pending-human-approval',
  };
  idx.patterns = idx.patterns.filter((e) => e.id !== id);
  idx.patterns.push(entry);
  writeFileSync(idxPath, JSON.stringify(idx, null, 2) + '\n', 'utf-8');
  return { file, entry };
}

export function approvePattern(root: string, id: string, approval: { by: string; at: string }): void {
  if (!approval.by || !approval.at) throw new Error('HUMAN_APPROVAL_REQUIRED: pattern registration needs explicit human approval');
  const idxPath = join(root, '_index.json');
  const idx: PatternsIndex = JSON.parse(readFileSync(idxPath, 'utf-8'));
  const e = idx.patterns.find((x) => x.id === id);
  if (!e) throw new Error('PATTERN_UNKNOWN: ' + id);
  e.status = 'approved-by-human';
  e.legal += `; approved by ${approval.by} at ${approval.at}`;
  writeFileSync(idxPath, JSON.stringify(idx, null, 2) + '\n', 'utf-8');
  const cardPath = join(root, e.file);
  const card = readFileSync(cardPath, 'utf-8').replace('status: pending-human-approval', 'status: approved-by-human');
  writeFileSync(cardPath, card, 'utf-8');
}
