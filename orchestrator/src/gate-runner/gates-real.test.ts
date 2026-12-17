/**
 * gates-real.test.ts (W18-001): гейты 02/03/07 — реальные проверки через
 * gate-runner (subprocess), не SKIP-заглушки. Контракт наряда:
 * зелёное дерево → PASS (exit 0); сломанный файл (тип/тест/стиль) → FAILED
 * (exit ≠ 0) c evidence; отсутствие зависимостей → ЯВНЫЙ SKIP с причиной
 * (конвенция W16), не молчаливый exit 0. Фикстуры — временные деревья;
 * компилятор фикстуры — symlink на tsc репозитория (тесты уже идут под tsx,
 * значит orchestrator/node_modules установлен); если tsc нет — явный SKIP теста.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, writeFileSync, symlinkSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadManifest, runGate, verdict } from './runner.ts';

const here = dirname(fileURLToPath(import.meta.url));
const repo = join(here, '..', '..', '..');
const byId = new Map(loadManifest(repo).map((g) => [g.id, g]));
const repoTsc = join(repo, 'orchestrator', 'node_modules', '.bin', 'tsc');

function fixtureRoot(name: string): string {
  return mkdtempSync(join(tmpdir(), `stapel-gates-real-${name}-`));
}

/** «Проект» с tsconfig и исходниками; tsc=true — локальный компилятор symlink'ом. */
function writeTsProject(root: string, src: Record<string, string>, withTsc: boolean): void {
  const proj = join(root, 'proj');
  mkdirSync(join(proj, 'src'), { recursive: true });
  writeFileSync(
    join(proj, 'tsconfig.json'),
    JSON.stringify({
      compilerOptions: {
        target: 'ES2022',
        module: 'ESNext',
        moduleResolution: 'bundler',
        strict: true,
        noEmit: true,
        skipLibCheck: true,
      },
      include: ['src'],
    }),
  );
  for (const [name, text] of Object.entries(src)) {
    writeFileSync(join(proj, 'src', name), text);
  }
  if (withTsc) {
    mkdirSync(join(proj, 'node_modules', '.bin'), { recursive: true });
    symlinkSync(repoTsc, join(proj, 'node_modules', '.bin', 'tsc'));
  }
}

/** Пакет с scripts.test = node --test (без зависимостей — прогон из коробки). */
function writeTestPackage(root: string, name: string, testBody: string, withDeps = false): void {
  const dir = join(root, name);
  mkdirSync(dir, { recursive: true });
  const pkg: Record<string, unknown> = {
    name: `fixture-${name}`,
    private: true,
    scripts: { test: 'node --test' },
  };
  if (withDeps) pkg.devDependencies = { 'left-pad': '^1.3.0' };
  writeFileSync(join(dir, 'package.json'), JSON.stringify(pkg));
  writeFileSync(join(dir, 'smoke.test.js'), testBody);
}

const GREEN_TEST = [
  "const { test } = require('node:test');",
  "const assert = require('node:assert');",
  "test('fixture green', () => { assert.equal(1 + 1, 2); });",
  '',
].join('\n');

const BROKEN_TEST = [
  "const { test } = require('node:test');",
  "const assert = require('node:assert');",
  "test('fixture broken', () => { assert.equal(1 + 1, 3); });",
  '',
].join('\n');

test('манифест W18-001: описания 02/03/07 приведены к факту, severity сохранена', () => {
  for (const id of ['02_lint', '03_unit_tests', '07_formatting']) {
    const g = byId.get(id);
    assert.ok(g, `${id} есть в манифесте`);
    assert.ok(!/ЗАГЛУШКА|skeleton/i.test(g!.description ?? ''), `${id}: пометка ЗАГЛУШКА снята`);
    assert.match(g!.description ?? '', /реализован/i, `${id}: описание отражает реализацию`);
  }
  assert.equal(byId.get('02_lint')!.severity, 'BLOCKING');
  assert.equal(byId.get('03_unit_tests')!.severity, 'BLOCKING');
  assert.equal(byId.get('07_formatting')!.severity, 'WARNING');
});

test('02_lint: зелёное дерево фикстуры → PASS (exit 0, projects_checked=1)', async (t) => {
  if (!existsSync(repoTsc)) {
    t.skip(`SKIP: tsc репозитория не найден (${repoTsc}) — npm ci в orchestrator`);
    return;
  }
  const root = fixtureRoot('02-green');
  writeTsProject(root, { 'ok.ts': 'export const answer: number = 42;\n' }, true);
  const r = await runGate(repo, byId.get('02_lint')!, { args: [root] });
  assert.equal(r.exitCode, 0, `expected PASS: ${r.stdout}${r.stderr}`);
  assert.match(r.stdout, /02_lint: OK proj/);
  assert.match(r.stdout, /02_lint: projects_checked=1 failed=0 skipped=0/);
});

test('02_lint: ошибка типов → FAILED (exit ≠ 0), вывод tsc в stderr как evidence', async (t) => {
  if (!existsSync(repoTsc)) {
    t.skip(`SKIP: tsc репозитория не найден (${repoTsc}) — npm ci в orchestrator`);
    return;
  }
  const root = fixtureRoot('02-broken');
  writeTsProject(root, { 'bad.ts': "export const answer: number = 'forty-two';\n" }, true);
  const r = await runGate(repo, byId.get('02_lint')!, { args: [root] });
  assert.notEqual(r.exitCode, 0, 'ошибка типов обязана давать FAILED');
  assert.match(r.stdout, /02_lint: FAILED proj/);
  assert.match(r.stdout, /projects_checked=0 failed=1/);
  assert.match(r.stderr, /error TS\d+/, 'evidence компилятора — в stderr');
  assert.match(r.stderr, /bad\.ts/, 'evidence содержит путь к сломанному файлу');
});

test('02_lint: проект без установленного typescript → явный SKIP с причиной (exit 0)', async () => {
  const root = fixtureRoot('02-skip');
  writeTsProject(root, { 'ok.ts': 'export const answer: number = 42;\n' }, false);
  const r = await runGate(repo, byId.get('02_lint')!, { args: [root] });
  assert.equal(r.exitCode, 0, `SKIP не блокирует: ${r.stdout}${r.stderr}`);
  assert.match(r.stdout, /02_lint: SKIP proj — typescript не установлен/);
  assert.match(r.stdout, /projects_checked=0 failed=0 skipped=1/);
});

test('03_unit_tests: зелёный suite фикстуры → PASS (exit 0, suites_passed=1)', async () => {
  const root = fixtureRoot('03-green');
  writeTestPackage(root, 'pkggreen', GREEN_TEST);
  const r = await runGate(repo, byId.get('03_unit_tests')!, { args: [root] });
  assert.equal(r.exitCode, 0, `expected PASS: ${r.stdout}${r.stderr}`);
  assert.match(r.stdout, /03_unit_tests: OK pkggreen/);
  assert.match(r.stdout, /suites_passed=1 failed=0 skipped=0/);
});

test('03_unit_tests: упавший тест → FAILED (exit ≠ 0), TAP-evidence в stderr', async () => {
  const root = fixtureRoot('03-broken');
  writeTestPackage(root, 'pkgbroken', BROKEN_TEST);
  const r = await runGate(repo, byId.get('03_unit_tests')!, { args: [root] });
  assert.notEqual(r.exitCode, 0, `упавший тест обязан давать FAILED: ${r.stdout}${r.stderr}`);
  assert.match(r.stdout, /03_unit_tests: FAILED pkgbroken/);
  assert.match(r.stdout, /suites_passed=0 failed=1/);
  assert.match(r.stderr, /not ok 1 - fixture broken/, 'TAP-свидетельство — в stderr');
});

test('03_unit_tests: зависимости объявлены, node_modules нет → явный SKIP с причиной', async () => {
  const root = fixtureRoot('03-skip');
  writeTestPackage(root, 'pkgskip', GREEN_TEST, true);
  const r = await runGate(repo, byId.get('03_unit_tests')!, { args: [root] });
  assert.equal(r.exitCode, 0, `SKIP не блокирует: ${r.stdout}${r.stderr}`);
  assert.match(r.stdout, /03_unit_tests: SKIP pkgskip — зависимости объявлены, но node_modules нет/);
  assert.match(r.stdout, /suites_passed=0 failed=0 skipped=1/);
});

test('07_formatting: чистый стиль → PASS (exit 0, findings=0)', async () => {
  const root = fixtureRoot('07-green');
  writeFileSync(join(root, 'clean.ts'), 'export const clean = 1;\n');
  const r = await runGate(repo, byId.get('07_formatting')!, { args: [root] });
  assert.equal(r.exitCode, 0, `expected PASS: ${r.stdout}${r.stderr}`);
  assert.match(r.stdout, /07_formatting: files_checked=1 findings=0/);
});

test('07_formatting: грязный файл (хвостовой пробел, таб, нет финального NL) → FAILED со списком находок', async () => {
  const root = fixtureRoot('07-broken');
  writeFileSync(join(root, 'dirty.ts'), 'export const dirty = 1;   \n\tconst x = 2;');
  const r = await runGate(repo, byId.get('07_formatting')!, { args: [root] });
  assert.notEqual(r.exitCode, 0, 'находки стиля обязаны давать exit 1 (WARNING-гейт)');
  assert.match(r.stdout, /files_checked=1 findings=3/);
  assert.match(r.stdout, /STYLE dirty\.ts: символ табуляции/);
  assert.match(r.stdout, /STYLE dirty\.ts: нет финального перевода строки/);
  assert.match(r.stdout, /STYLE dirty\.ts:1: хвостовой пробел/);
});

test('07_formatting: WARNING-гейт — вердикт волны не блокирует даже при находках', async () => {
  const root = fixtureRoot('07-verdict');
  writeFileSync(join(root, 'dirty.ts'), 'export const dirty = 1;   \n');
  const r = await runGate(repo, byId.get('07_formatting')!, { args: [root] });
  assert.equal(r.exitCode, 1);
  assert.equal(r.severity, 'WARNING');
  assert.equal(verdict([r]), 'PASS', 'WARNING exit 1 не делает вердикт FAILED (ТЗ §8)');
});
