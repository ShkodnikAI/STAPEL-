/**
 * Tech Writer пост-процессор волны (L3, ТЗ §2.1): OUTPUT_SCHEMA, права только
 * docs/**, README.md, CHANGELOG.md; только подтверждённое диффом/тестами;
 * ограничения явно; NEEDS_INFO вместо догадок; hype без метрики — loud.
 */
import { existsSync, readFileSync, appendFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

export interface TwTicket {
  id: string;
  priority: string;
  summary: string;
  evidence: string;
}

export interface TwInput {
  waveId: string;
  tickets: TwTicket[];
  treeRoot: string;
  limitations?: { realized: string; notRealized: string; verified: string }[];
  claims?: { claim: string; evidence: string }[];
  readmePatch?: { anchor: string; content: string };
}

export interface TwFile {
  path: string;
  action: 'APPEND' | 'PATCH_SECTION';
  anchor?: string;
  content: string;
}

export interface TwOutput {
  status: 'OK' | 'NEEDS_INFO';
  questions: string[];
  files: TwFile[];
  claims: { claim: string; evidence: string; verified: boolean }[];
  unverified_claims_removed: string[];
}

const HYPE = ['просто', 'легко', 'очевидно', 'мгновенно', 'надёжно', 'масштабируемо', 'скоро будет', 'высокая производительность', 'прорыв', 'уникальный', 'революционный'];

export function hypeScan(text: string): string[] {
  const hits: string[] = [];
  // метрика = десятичное число или число с единицей/процентом; номера нарядов не метрика
  const metric = /\d+[.,]\d+|\d+\s*(%|мс|ms|с|сек|мин|час|дн|раз|токен|tok|uptime|p95|p99|rps|req)/i;
  for (const line of text.split('\n')) {
    const lower = line.toLowerCase();
    for (const w of HYPE) {
      if (lower.includes(w) && !metric.test(line)) hits.push(`${w}: ${line.trim().slice(0, 60)}`);
    }
  }
  return hits;
}

const ALLOWED = (p: string): boolean => p === 'README.md' || p === 'CHANGELOG.md' || p.startsWith('docs/');

export function buildTechWriterOutput(input: TwInput): TwOutput {
  const questions: string[] = [];
  if (input.tickets.length === 0) questions.push('NEEDS_INFO: нет нарядов завершённой волны');
  const claims = (input.claims ?? []).map((c) => ({ ...c, verified: existsSync(join(input.treeRoot, c.evidence)) }));
  const unverified_claims_removed = claims.filter((c) => !c.verified).map((c) => c.claim);
  for (const c of claims.filter((x) => !x.verified)) {
    questions.push(`NEEDS_INFO: evidence не найден для заявления «${c.claim}»: ${c.evidence}`);
  }
  const files: TwFile[] = [];
  const changelog = input.tickets
    .map((t) => `- Наряд №${t.id} (волна ${input.waveId}, ${t.priority}): ${t.summary} — проверено: ${t.evidence}`)
    .join('\n');
  if (changelog) files.push({ path: 'CHANGELOG.md', action: 'APPEND', content: changelog + '\n' });
  if (input.limitations && input.limitations.length > 0) {
    const lim = input.limitations.map((l) => `Реализовано ${l.realized}. НЕ реализовано ${l.notRealized}. Проверено ${l.verified}.`).join('\n');
    files.push({ path: 'docs/limitations.md', action: 'APPEND', content: lim + '\n' });
  }
  if (input.readmePatch) {
    const readmePath = join(input.treeRoot, 'README.md');
    const readme = existsSync(readmePath) ? readFileSync(readmePath, 'utf-8') : '';
    if (!readme.split('\n').some((l) => l.trim() === input.readmePatch!.anchor)) {
      questions.push(`NEEDS_INFO: anchor не найден в README: ${input.readmePatch.anchor}`);
    } else {
      files.push({ path: 'README.md', action: 'PATCH_SECTION', anchor: input.readmePatch.anchor, content: input.readmePatch.content });
    }
  }
  const hype = hypeScan(files.map((f) => f.content).join('\n'));
  if (hype.length > 0) throw new Error('HYPE_IN_OUTPUT: ' + hype.join('; '));
  return { status: questions.length > 0 ? 'NEEDS_INFO' : 'OK', questions, files, claims, unverified_claims_removed };
}

export function applyFiles(root: string, files: TwFile[]): void {
  for (const f of files) {
    if (!ALLOWED(f.path)) throw new Error('PERMISSION_DENIED: Tech Writer may not touch ' + f.path);
    const target = join(root, f.path);
    if (f.action === 'APPEND') {
      appendFileSync(target, f.content, 'utf-8');
      continue;
    }
    const text = readFileSync(target, 'utf-8');
    const lines = text.split('\n');
    const start = lines.findIndex((l) => l.trim() === f.anchor);
    if (start < 0) throw new Error('NEEDS_INFO_ANCHOR: ' + f.anchor);
    const level = (f.anchor!.match(/^#+/) ?? ['##'])[0].length;
    let end = lines.length;
    for (let i = start + 1; i < lines.length; i++) {
      const m = /^(#+)\s/.exec(lines[i]);
      if (m && m[1].length <= level) { end = i; break; }
    }
    const next = [...lines.slice(0, start + 1), '', f.content.replace(/\n$/, ''), '', ...lines.slice(end)];
    writeFileSync(target, next.join('\n'), 'utf-8');
  }
}
