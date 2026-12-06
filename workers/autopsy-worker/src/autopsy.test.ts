import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, writeFileSync, mkdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { execSync } from 'node:child_process';
import { inventory } from './inventory.ts';
import { score, average, verdict } from './score.ts';
import { autopsy, renderAutopsyReport } from './autopsy.ts';

const goodFixture = (): string => {
  const d = mkdtempSync(join(tmpdir(), 'stapel-good-'));
  mkdirSync(join(d, 'src'));
  mkdirSync(join(d, 'docs'));
  writeFileSync(join(d, 'package.json'), JSON.stringify({
    name: 'good', scripts: {
      build: 'node -e "process.exit(0)"',
      test: 'node -e "process.exit(0)"',
      lint: 'node -e "process.exit(0)"',
    },
  }));
  writeFileSync(join(d, 'package-lock.json'), '{}');
  writeFileSync(join(d, 'src', 'index.js'), 'export const x = 1;\n');
  writeFileSync(join(d, 'src', 'a.test.js'), 'assert(1);\n');
  writeFileSync(join(d, 'README.md'), '# good\n');
  writeFileSync(join(d, 'docs', 'x.md'), '# x\n');
  writeFileSync(join(d, 'CHANGELOG.md'), '# cl\n');
  writeFileSync(join(d, 'LICENSE'), 'MIT\n');
  writeFileSync(join(d, 'SECURITY.md'), '# sec\n');
  return d;
};

const badFixture = (): string => {
  const d = mkdtempSync(join(tmpdir(), 'stapel-bad-'));
  writeFileSync(join(d, 'index.js'), 'const x = eval("1+1");\n');
  return d;
};

test('границы вердикта точно по ТЗ: 4.0 / 2.5 / 2.49', () => {
  assert.equal(verdict(4.0), 'ГОДНОТА');
  assert.equal(verdict(3.9), 'ЧАСТИЧНО');
  assert.equal(verdict(2.5), 'ЧАСТИЧНО');
  assert.equal(verdict(2.49), 'МУСОР');
});

test('годный фикстур: as-is pass, вердикт ГОДНОТА', async () => {
  const r = await autopsy({ kind: 'local', path: goodFixture() });
  assert.equal(r.asIs.runs.filter((x) => !x.skipped && x.code === 0).length, 3);
  assert.equal(r.verdict, 'ГОДНОТА');
  assert.ok(r.average >= 4.0);
});

test('мусорный фикстур: eval, без тестов/README → МУСОР', async () => {
  const r = await autopsy({ kind: 'local', path: badFixture() });
  assert.equal(r.verdict, 'МУСОР');
  assert.ok(r.inventory.risky.length >= 1);
  assert.ok(r.asIs.reason!.startsWith('NO_MANIFEST'));
});

test('git URL: карантинный clone file:// фикстура → вердикт и отчёт', async () => {
  const d = goodFixture();
  execSync('git init -q && git add -A && git -c user.email=t@t -c user.name=t commit -qm init', { cwd: d });
  const r = await autopsy({ kind: 'git', url: 'file://' + d });
  assert.equal(r.verdict, 'ГОДНОТА');
  const md = renderAutopsyReport(r);
  assert.ok(md.includes('# Вердикт Патологоанатома: ГОДНОТА'));
  assert.ok(md.includes('по КОДУ (B5)'));
  assert.ok(md.includes('нейтральная 3'));
});

test('битый git URL → QUARANTINE_CLONE_FAILED loud', async () => {
  await assert.rejects(() => autopsy({ kind: 'git', url: 'file:///nonexistent-repo-xyz' }), /QUARANTINE_CLONE_FAILED/);
});

test('инвентаризация: risky-паттерны и testFiles считаются', () => {
  const d = badFixture();
  writeFileSync(join(d, 'b.spec.js'), 'x\n');
  const inv = inventory(d);
  assert.equal(inv.testFiles, 1);
  assert.ok(inv.risky.some((x) => x.includes('eval(')));
});

test('рубрика: failing test as-is снижает качество', async () => {
  const d = goodFixture();
  writeFileSync(join(d, 'package.json'), JSON.stringify({
    name: 'failtest', scripts: { test: 'node -e "process.exit(1)"', lint: 'node -e "process.exit(0)"' },
  }));
  const r = await autopsy({ kind: 'local', path: d });
  const testRun = r.asIs.runs.find((x) => x.script === 'test')!;
  assert.equal(testRun.code, 1);
  assert.ok(r.scores.quality <= 3);
  assert.ok(r.scores.notes.some((n) => n.includes('test as-is FAIL')));
});
