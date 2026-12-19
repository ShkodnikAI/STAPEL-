import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  REFERENCE_ADAPTER, AdapterInputError, createAdapterRegistry, adaptDesign,
  type DesignEngineAdapter,
} from './adapters.ts';
import { PALETTE } from './design.ts';

test('контракт DesignEngineAdapter: референсный адаптер — id/description/toEngineOutput', () => {
  assert.equal(REFERENCE_ADAPTER.id, 'reference-local');
  assert.ok(REFERENCE_ADAPTER.description.length > 0);
  assert.equal(typeof REFERENCE_ADAPTER.toEngineOutput, 'function');
  const out = REFERENCE_ADAPTER.toEngineOutput({});
  assert.equal(out.engine, 'reference-local');
  assert.ok(out.colors && out.components);
});

test('референсный адаптер детерминирован: одинаковый вход → одинаковый выход (без Date/random)', () => {
  const raw = { sections: 2, colors: { accent: '#D3A444' } };
  const a = REFERENCE_ADAPTER.toEngineOutput(raw);
  const b = REFERENCE_ADAPTER.toEngineOutput(raw);
  assert.deepEqual(a, b);
  // Вход не мутируется.
  assert.deepEqual(raw, { sections: 2, colors: { accent: '#D3A444' } });
});

test('референсный генератор: палитра DESIGN_SPECS §1 полностью + каркас и секции', () => {
  const out = REFERENCE_ADAPTER.toEngineOutput({ sections: 2 });
  assert.deepEqual(out.colors, { ...PALETTE });
  const names = (out.components ?? []).map((c) => c.name);
  assert.deepEqual(names, ['AppShell', 'BrandMark', 'Wordmark', 'SectionPanel-1', 'SectionPanel-2']);
  const shell = (out.components ?? []).find((c) => c.name === 'AppShell');
  assert.deepEqual(shell?.tokens, ['graphite', 'paper']);
});

test('sections по умолчанию 3; невалидные sections/цвета/форма → AdapterInputError (fail-closed)', () => {
  const def = REFERENCE_ADAPTER.toEngineOutput(undefined);
  assert.equal((def.components ?? []).filter((c) => c.name.startsWith('SectionPanel')).length, 3);
  const bad: unknown[] = ['мусор', 42, [1], { sections: 0 }, { sections: 9 }, { sections: 1.5 }, { sections: '2' }, { colors: 'не-объект' }, { colors: { x: 7 } }];
  for (const raw of bad) {
    assert.throws(() => REFERENCE_ADAPTER.toEngineOutput(raw), AdapterInputError, `кейс ${JSON.stringify(raw)}`);
  }
  const e = new AdapterInputError(['вопрос 1', 'вопрос 2']);
  assert.equal(e.code, 'ADAPTER_NEEDS_INFO');
  assert.deepEqual(e.questions, ['вопрос 1', 'вопрос 2']);
});

test('adaptDesign OK: референсный вывод нормализуется — токены палитры и карта компонентов', () => {
  const registry = createAdapterRegistry();
  const result = adaptDesign(registry, 'reference-local', { sections: 1 });
  assert.equal(result.status, 'OK');
  if (result.status !== 'OK') return;
  assert.deepEqual(result.tokens, { ...PALETTE });
  assert.deepEqual(result.components.map((c) => c.name), ['AppShell', 'BrandMark', 'SectionPanel-1', 'Wordmark']); // сортировка нормализатора
  assert.deepEqual(result.components.find((c) => c.name === 'BrandMark')?.tokens, ['brass', 'brass-ink']);
});

test('off-palette цвет проходит сквозь адаптер → REJECTED brand guard нормализатора', () => {
  const registry = createAdapterRegistry();
  const result = adaptDesign(registry, 'reference-local', { colors: { custom: '#FF0000' } });
  assert.equal(result.status, 'REJECTED');
  if (result.status !== 'REJECTED') return;
  assert.ok(result.errors.some((e) => e.includes('#FF0000') && e.includes('вне палитры')));
  // Подмена палитрного токена чужим HEX — тоже REJECTED (адаптер палитру не охраняет, guard — в нормализаторе).
  const replaced = adaptDesign(registry, 'reference-local', { colors: { brass: '#123456' } });
  assert.equal(replaced.status, 'REJECTED');
});

test('неизвестный движок → NEEDS_INFO с вопросом (внешние адаптеры — после выбора владельца)', () => {
  const registry = createAdapterRegistry();
  const result = adaptDesign(registry, 'super-ai-gen', {});
  assert.equal(result.status, 'NEEDS_INFO');
  if (result.status !== 'NEEDS_INFO') return;
  assert.ok(result.questions[0].includes('super-ai-gen'));
  assert.ok(result.questions[0].includes('reference-local')); // реестр перечислен
});

test('adaptDesign: пустой/не-строковый engine и мусорный raw → NEEDS_INFO (детерминированные вопросы)', () => {
  const registry = createAdapterRegistry();
  for (const engine of [undefined, '', '  ', 42, null]) {
    const r = adaptDesign(registry, engine, {});
    assert.equal(r.status, 'NEEDS_INFO', `engine=${String(engine)}`);
  }
  const garbage = adaptDesign(registry, 'reference-local', 'мусор');
  assert.equal(garbage.status, 'NEEDS_INFO');
  if (garbage.status === 'NEEDS_INFO') assert.ok(garbage.questions[0].includes('raw'));
});

test('реестр: ids() детерминирован, дубликат id отклоняется при создании', () => {
  const registry = createAdapterRegistry();
  assert.deepEqual(registry.ids(), ['reference-local']);
  assert.equal(registry.get('reference-local'), REFERENCE_ADAPTER);
  assert.equal(registry.get('нет'), undefined);
  const fake: DesignEngineAdapter = { id: 'reference-local', description: 'дубликат', toEngineOutput: () => ({ engine: 'x' }) };
  assert.throws(() => createAdapterRegistry([REFERENCE_ADAPTER, fake]), /ADAPTER_DUPLICATE_ID/);
  const empty = createAdapterRegistry([]);
  assert.deepEqual(empty.ids(), []);
});
