import { test } from 'node:test';
import assert from 'node:assert/strict';
import { PALETTE, canonicalHex, normalizeDesign } from './design.ts';

test('палитра: 5 токенов DESIGN_SPECS §1', () => {
  assert.deepEqual(PALETTE, {
    brass: '#D3A444', 'brass-ink': '#A87F2F', steel: '#8C8C8C', graphite: '#1A1A1A', paper: '#F7F5F0',
  });
});

test('canonicalHex: #RGB → #RRGGBB, регистр, пробелы; не-HEX → null', () => {
  assert.equal(canonicalHex('#d3a444'), '#D3A444');
  assert.equal(canonicalHex(' #1a1 '), '#11AA11');
  assert.equal(canonicalHex('F7F5F0'), '#F7F5F0');
  assert.equal(canonicalHex('rgb(1,2,3)'), null);
  assert.equal(canonicalHex('#GGGGGG'), null);
  assert.equal(canonicalHex(''), null);
});

test('цвета движка резолвятся в токены по HEX, имя цвета не важно', () => {
  const res = normalizeDesign({
    engine: 'test-engine',
    colors: { 'primary-accent': '#d3a444', 'bg-dark': '#1A1A1A', 'фон': '#f7f5f0' },
  });
  assert.equal(res.status, 'OK');
  if (res.status !== 'OK') return;
  assert.deepEqual(res.tokens, { brass: '#D3A444', graphite: '#1A1A1A', paper: '#F7F5F0' });
});

test('brand guard: off-palette цвет → REJECTED с причиной', () => {
  const res = normalizeDesign({ engine: 'e', colors: { accent: '#FF0000' } });
  assert.equal(res.status, 'REJECTED');
  if (res.status !== 'REJECTED') return;
  assert.ok(res.errors.some((e) => e.includes('#FF0000') && e.includes('вне палитры')));
});

test('не-HEX и не-строка в colors → REJECTED', () => {
  const res = normalizeDesign({ engine: 'e', colors: { a: 'red', b: 42 } });
  assert.equal(res.status, 'REJECTED');
  if (res.status !== 'REJECTED') return;
  assert.equal(res.errors.length, 2);
});

test('карта компонентов: дедупликация, сортировка, валидация токенов и пропсов', () => {
  const res = normalizeDesign({
    engine: 'e',
    components: [
      { name: 'Card', props: { radius: 8, title: 'x', dark: true }, tokens: ['paper', 'brass', 'paper'] },
      { name: 'Button', tokens: ['brass'] },
      { name: 'Card', tokens: ['steel'] }, // дубль — первое вхождение
    ],
  });
  assert.equal(res.status, 'OK');
  if (res.status !== 'OK') return;
  assert.deepEqual(res.components.map((c) => c.name), ['Button', 'Card']);
  const card = res.components[1];
  assert.deepEqual(card.tokens, ['brass', 'paper']);
  assert.deepEqual(card.props, { dark: true, radius: 8, title: 'x' });
});

test('компонент со ссылкой на неизвестный токен → REJECTED', () => {
  const res = normalizeDesign({ engine: 'e', components: [{ name: 'X', tokens: ['neon'] }] });
  assert.equal(res.status, 'REJECTED');
  if (res.status !== 'REJECTED') return;
  assert.ok(res.errors.some((e) => e.includes('neon')));
});

test('NEEDS_INFO: не объект, нет engine, неверные формы colors/components', () => {
  assert.equal(normalizeDesign(null).status, 'NEEDS_INFO');
  assert.equal(normalizeDesign([]).status, 'NEEDS_INFO');
  assert.equal(normalizeDesign('x').status, 'NEEDS_INFO');
  assert.equal(normalizeDesign({}).status, 'NEEDS_INFO');
  assert.equal(normalizeDesign({ engine: 'e', colors: [] }).status, 'NEEDS_INFO');
  assert.equal(normalizeDesign({ engine: 'e', components: {} }).status, 'NEEDS_INFO');
  const res = normalizeDesign({});
  if (res.status === 'NEEDS_INFO') assert.ok(res.questions.length > 0);
});

test('детерминизм: порядок ключей/компонентов на входе не влияет; вход не мутируется', () => {
  const a = { engine: 'e', colors: { z: '#D3A444', a: '#1A1A1A' }, components: [{ name: 'B' }, { name: 'A' }] };
  const b = { engine: 'e', colors: { a: '#1A1A1A', z: '#D3A444' }, components: [{ name: 'A' }, { name: 'B' }] };
  const ra = normalizeDesign(a);
  const rb = normalizeDesign(b);
  assert.deepEqual(ra, rb);
  assert.deepEqual(Object.keys(a.colors), ['z', 'a']);
  assert.deepEqual(a.components.map((c) => c.name), ['B', 'A']);
});

test('пустой вывод движка (только engine) → OK с пустыми токенами/компонентами', () => {
  const res = normalizeDesign({ engine: 'e' });
  assert.equal(res.status, 'OK');
  if (res.status !== 'OK') return;
  assert.deepEqual(res.tokens, {});
  assert.deepEqual(res.components, []);
});
