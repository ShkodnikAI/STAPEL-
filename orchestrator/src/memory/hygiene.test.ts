import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, readdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { MarkdownMemory } from './markdown.ts';
import { classifyMemoryEntry, admitEntry, pruneCompleted, MemoryHygiene } from './hygiene.ts';

const fresh = () => new MarkdownMemory(mkdtempSync(join(tmpdir(), 'stapel-hyg-')));

test('classify: предпочтения/ограничения/факты → behavioral; фиксы/коммиты → worklog', () => {
  assert.equal(classifyMemoryEntry('Всегда использовать pnpm в этом проекте'), 'behavioral');
  assert.equal(classifyMemoryEntry('Нельзя трогать src/billing без тега [billing]'), 'behavioral');
  assert.equal(classifyMemoryEntry('Ограничение: бюджет волны 0.10 USD'), 'behavioral');
  assert.equal(classifyMemoryEntry('фикс: починил retry loop'), 'worklog');
  assert.equal(classifyMemoryEntry('коммит a04f9e9 запушен'), 'worklog');
  assert.equal(classifyMemoryEntry('отчёт волны W13 готов'), 'worklog');
  assert.equal(classifyMemoryEntry('step 0: a/m1'), 'operational');
  assert.equal(classifyMemoryEntry('случайная заметка без маркеров'), 'unknown');
  assert.equal(classifyMemoryEntry('   '), 'unknown');
});

test('classify: руководство важнее worklog-маркера (фикс с правилом на будущее)', () => {
  assert.equal(classifyMemoryEntry('фикс: retry loop; на будущее всегда тестировать 429'), 'behavioral');
});

test('admitEntry: behavioral принимается; worklog/operational/unknown отклоняются с причиной', () => {
  assert.equal(admitEntry('Предпочитаю короткие коммит-сообщения').admitted, true);
  const w = admitEntry('сделано: миграция схемы');
  assert.equal(w.admitted, false);
  assert.match(w.reason, /WORKLOG_NO_GUIDANCE/);
  const o = admitEntry('step 3: b/m2');
  assert.equal(o.admitted, false);
  assert.match(o.reason, /OPERATIONAL_EVENT/);
  const u = admitEntry('что-то непонятное');
  assert.equal(u.admitted, false);
  assert.match(u.reason, /UNKNOWN_NOT_BEHAVIORAL/);
});

test('pruneCompleted: удаляет worklog без руководства; behavioral/operational/unknown целы, порядок сохранён', () => {
  const journal = [
    'step 0: a/m1',
    'фикс: починил баг',
    'Всегда использовать pnpm',
    'коммит abc123',
    'step 1: b/m2',
    'случайная заметка',
    'отчёт: готово',
    '',
  ].join('\n');
  const { kept, removed } = pruneCompleted(journal);
  assert.deepEqual(removed, ['фикс: починил баг', 'коммит abc123', 'отчёт: готово']);
  assert.equal(kept, 'step 0: a/m1\nВсегда использовать pnpm\nstep 1: b/m2\nслучайная заметка\n');
});

test('pruneCompleted: worklog с руководством НЕ удаляется (несёт правило)', () => {
  const { kept, removed } = pruneCompleted('фикс: retry; на будущее всегда проверять 429\n');
  assert.deepEqual(removed, []);
  assert.equal(kept, 'фикс: retry; на будущее всегда проверять 429\n');
});

test('MemoryHygiene.remember: принятые записи в журнале, отклонённые — нет', () => {
  const m = fresh();
  const h = new MemoryHygiene(m);
  assert.equal(h.remember('Нельзя менять docs без гейта 10').admitted, true);
  assert.equal(h.remember('фикс: починил линтер').admitted, false);
  assert.equal(h.remember('step 9: c/m3').admitted, false); // события журнала пишет фабрика, не память
  assert.equal(m.readJournal(), 'Нельзя менять docs без гейта 10\n');
});

test('MemoryHygiene.prune: атомарная перезапись, .tmp не остаётся; без worklog — no-op', () => {
  const m = fresh();
  const h = new MemoryHygiene(m);
  m.appendJournal('step 0: a/m1');
  m.appendJournal('Всегда использовать pnpm');
  m.appendJournal('коммит abc123 запушен');
  const res = h.prune();
  assert.deepEqual(res.removed, ['коммит abc123 запушен']);
  assert.equal(m.readJournal(), 'step 0: a/m1\nВсегда использовать pnpm\n');
  assert.ok(!readdirSync(m.rootDir).some((f) => f.endsWith('.tmp')));
  assert.deepEqual(h.prune().removed, []); // повторный prune — no-op
});
