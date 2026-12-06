import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, writeFileSync, readFileSync, mkdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { buildTechWriterOutput, applyFiles, hypeScan, type TwInput } from './postprocess.ts';

const tree = (): string => {
  const d = mkdtempSync(join(tmpdir(), 'stapel-tw-'));
  writeFileSync(join(d, 'README.md'), '# proj\n\n## Запуск\n\nстарый текст\n\n## Другое\n\nсохранить\n');
  writeFileSync(join(d, 'CHANGELOG.md'), '# CHANGELOG\n');
  mkdirSync(join(d, 'docs'));
  writeFileSync(join(d, 'docs', 'limitations.md'), '# limits\n');
  mkdirSync(join(d, 'tests'));
  writeFileSync(join(d, 'tests', 'x.test.ts'), '// evidence\n');
  return d;
};
const IN = (root: string, over: Partial<TwInput> = {}): TwInput => ({
  waveId: 'W09_M8',
  treeRoot: root,
  tickets: [{ id: 'W09-001', priority: 'P0', summary: 'пост-процессор', evidence: 'tests/x.test.ts' }],
  ...over,
});

test('CHANGELOG: точный формат строки на наряд', () => {
  const out = buildTechWriterOutput(IN(tree()));
  assert.equal(out.status, 'OK');
  const cl = out.files.find((f) => f.path === 'CHANGELOG.md')!;
  assert.equal(cl.content.trim(), '- Наряд №W09-001 (волна W09_M8, P0): пост-процессор — проверено: tests/x.test.ts');
});

test('limitations: формула «Реализовано X. НЕ реализовано Y. Проверено Z»', () => {
  const out = buildTechWriterOutput(IN(tree(), { limitations: [{ realized: 'экспорт JSON', notRealized: 'экспорт PDF', verified: 'tests/x.test.ts' }] }));
  const lim = out.files.find((f) => f.path === 'docs/limitations.md')!;
  assert.ok(lim.content.includes('Реализовано экспорт JSON. НЕ реализовано экспорт PDF. Проверено tests/x.test.ts.'));
});

test('права: код запрещён → PERMISSION_DENIED', () => {
  const root = tree();
  assert.throws(() => applyFiles(root, [{ path: 'src/index.ts', action: 'APPEND', content: 'x' }]), /PERMISSION_DENIED/);
});

test('PATCH_SECTION: соседние разделы сохранены', () => {
  const root = tree();
  const out = buildTechWriterOutput(IN(root, { readmePatch: { anchor: '## Запуск', content: 'новый текст запуска' } }));
  applyFiles(root, out.files);
  const readme = readFileSync(join(root, 'README.md'), 'utf-8');
  assert.ok(readme.includes('новый текст запуска'));
  assert.ok(!readme.includes('старый текст'));
  assert.ok(readme.includes('## Другое'));
  assert.ok(readme.includes('сохранить'));
});

test('отсутствующий anchor → NEEDS_INFO с вопросом', () => {
  const out = buildTechWriterOutput(IN(tree(), { readmePatch: { anchor: '## Нет такого', content: 'x' } }));
  assert.equal(out.status, 'NEEDS_INFO');
  assert.ok(out.questions.some((q) => q.includes('anchor не найден')));
});

test('claims: evidence есть → verified; нет → removed + вопрос', () => {
  const root = tree();
  const out = buildTechWriterOutput(IN(root, { claims: [
    { claim: 'экспорт работает', evidence: 'tests/x.test.ts' },
    { claim: 'PDF оффлайн', evidence: 'tests/pdf.test.ts' },
  ] }));
  assert.equal(out.claims[0].verified, true);
  assert.equal(out.claims[1].verified, false);
  assert.deepEqual(out.unverified_claims_removed, ['PDF оффлайн']);
  assert.equal(out.status, 'NEEDS_INFO');
});

test('hype без метрики → HYPE_IN_OUTPUT loud; с метрикой — проходит', () => {
  assert.throws(() => buildTechWriterOutput(IN(tree(), { tickets: [{ id: 'W09-001', priority: 'P0', summary: 'всё просто и легко', evidence: 'tests/x.test.ts' }] })), /HYPE_IN_OUTPUT/);
  assert.deepEqual(hypeScan('надёжно (99.9% uptime за 30 дней)'), []);
  assert.ok(hypeScan('надёжно без цифр').length > 0);
});

test('нет нарядов → NEEDS_INFO, не догадки', () => {
  const out = buildTechWriterOutput(IN(tree(), { tickets: [] }));
  assert.equal(out.status, 'NEEDS_INFO');
  assert.ok(out.questions[0].includes('нет нарядов'));
});
