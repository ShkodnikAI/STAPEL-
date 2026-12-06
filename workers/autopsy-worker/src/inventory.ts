/** Инвентаризация чужого репо (L3, stateless, только чтение). */
import { readdirSync, statSync, readFileSync, existsSync } from 'node:fs';
import { join, extname } from 'node:path';

export interface Inventory {
  files: number;
  loc: number;
  hasReadme: boolean;
  hasDocs: boolean;
  hasChangelog: boolean;
  hasLicense: boolean;
  hasSecurity: boolean;
  lockfile: boolean;
  manifest: boolean;
  scripts: string[];
  testFiles: number;
  srcDirs: boolean;
  multiModule: boolean;
  risky: string[];
}

const CODE_EXT = new Set(['.js', '.ts', '.tsx', '.py', '.rs', '.go', '.java', '.rb', '.mlog']);
const SKIP = new Set(['node_modules', '.git', 'dist', 'build', 'target', '.venv']);

export function inventory(dir: string): Inventory {
  const inv: Inventory = {
    files: 0, loc: 0, hasReadme: false, hasDocs: false, hasChangelog: false, hasLicense: false,
    hasSecurity: false, lockfile: false, manifest: false, scripts: [], testFiles: 0,
    srcDirs: false, multiModule: false, risky: [],
  };
  const topDirs: string[] = [];
  const walk = (d: string, depth: number): void => {
    if (depth > 4) return;
    for (const name of readdirSync(d)) {
      if (SKIP.has(name)) continue;
      const p = join(d, name);
      const st = statSync(p);
      if (st.isDirectory()) {
        if (depth === 0) topDirs.push(name);
        if (name === 'src') inv.srcDirs = true;
        if (name === 'docs') inv.hasDocs = true;
        if (['workers', 'packages', 'modules', 'apps'].includes(name)) inv.multiModule = true;
        walk(p, depth + 1);
        continue;
      }
      inv.files += 1;
      const lower = name.toLowerCase();
      if (lower.startsWith('readme')) inv.hasReadme = true;
      if (lower.startsWith('changelog')) inv.hasChangelog = true;
      if (lower.startsWith('license') || lower.startsWith('copying')) inv.hasLicense = true;
      if (lower.startsWith('security')) inv.hasSecurity = true;
      if (['package-lock.json', 'yarn.lock', 'pnpm-lock.yaml', 'cargo.lock', 'poetry.lock'].includes(lower)) inv.lockfile = true;
      if (name === 'package.json') {
        inv.manifest = true;
        try {
          const pj = JSON.parse(readFileSync(p, 'utf-8')) as { scripts?: Record<string, string> };
          inv.scripts = Object.keys(pj.scripts ?? {});
        } catch { /* битый manifest — учтён как manifest без scripts */ }
      }
      if (/(\.test\.|\.spec\.|_test\.|^test_)/.test(name) || d.endsWith('/tests')) inv.testFiles += 1;
      const ext = extname(name);
      if (CODE_EXT.has(ext)) {
        const text = readFileSync(p, 'utf-8');
        inv.loc += text.split('\n').length;
        for (const m of text.matchAll(/eval\(|new Function\(|shell:\s*true/g)) {
          inv.risky.push(`${p}: ${m[0]}`);
        }
      }
    }
  };
  walk(dir, 0);
  if (topDirs.filter((n) => ['src', 'lib', 'workers', 'packages', 'modules', 'apps'].includes(n)).length >= 2) inv.multiModule = true;
  if (existsSync(join(dir, 'pyproject.toml')) || existsSync(join(dir, 'Cargo.toml'))) inv.manifest = true;
  return inv;
}
