import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, existsSync, readdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { MarkdownMemory } from './markdown.ts';

const fresh = () => new MarkdownMemory(mkdtempSync(join(tmpdir(), 'stapel-mem-')));

test('write/read CONTEXT.md round-trip; tmp-файлов не остаётся', () => {
  const m = fresh();
  m.writeContext('## Состояние\n\nвсё зелёное\n');
  assert.equal(m.readContext(), '## Состояние\n\nвсё зелёное\n');
  assert.ok(!readdirSync(m.rootDir).some((f) => f.endsWith('.tmp')));
});

test('updateSection сохраняет остальные секции', () => {
  const m = fresh();
  m.writeContext('## A\n\nтело a\n\n## B\n\nтело b\n');
  m.updateSection('A', 'новое a');
  const secs = m.sections();
  assert.equal(secs.get('A'), 'новое a');
  assert.equal(secs.get('B'), 'тело b');
});

test('журнал append-only, порядок сохраняется', () => {
  const m = fresh();
  m.appendJournal('шаг 1');
  m.appendJournal('шаг 2');
  assert.equal(m.readJournal(), 'шаг 1\nшаг 2\n');
});

test('rewriteJournal: атомарная перезапись, appendJournal после неё работает, .tmp не остаётся', () => {
  const m = fresh();
  m.appendJournal('строка 1');
  m.appendJournal('строка 2');
  m.rewriteJournal('очищено\n');
  assert.equal(m.readJournal(), 'очищено\n');
  m.appendJournal('строка 3');
  assert.equal(m.readJournal(), 'очищено\nстрока 3\n');
  assert.ok(!readdirSync(m.rootDir).some((f) => f.endsWith('.tmp')));
});

test('flush не падает на пустой памяти и fsyncит существующие файлы', () => {
  const m = fresh();
  m.flush();
  m.writeContext('## X\n\ny\n');
  m.appendJournal('z');
  m.flush();
  assert.ok(existsSync(join(m.rootDir, 'CONTEXT.md')));
  assert.ok(existsSync(join(m.rootDir, 'MEMORY.md')));
});
