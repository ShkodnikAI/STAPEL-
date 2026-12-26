import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import {
  MLOG_ENGINE_ID, MLOG_MAX_SECTIONS, MlogEngineError,
  buildDesignProgram, parseEngineStdout, createMlogInternalAdapter,
} from './mlog-engine.ts';
import { AdapterInputError, adaptDesign, createAdapterRegistry } from './adapters.ts';
import { PALETTE } from './design.ts';
import { startDesignServer, type DesignServerHandle } from './server.ts';

const BIN = process.env.MLOG_BIN ?? '';
const HAVE = BIN !== '' && existsSync(BIN);
const skip = HAVE ? false : 'MLOG_BIN не задан или бинарь отсутствует: bash scripts/fetch-mlog.sh';

// ---- чистые функции: программа и парсер (без бинаря) ----

test('buildDesignProgram: палитра §1 и секции — все TOKEN/COMPONENT строки, валидная форма .mlog', () => {
  const prog = buildDesignProgram(2);
  for (const [name, hex] of Object.entries(PALETTE)) {
    assert.ok(prog.includes(`TOKEN ${name} ${hex}`), `TOKEN ${name} отсутствует`);
  }
  assert.ok(prog.includes('COMPONENT AppShell graphite,paper'));
  assert.ok(prog.includes('COMPONENT SectionPanel-2 graphite,paper'));
  assert.ok(!prog.includes('SectionPanel-3'), 'секций ровно сколько запрошено');
  assert.ok(prog.includes('flow Main'), 'flow присутствует');
  assert.ok(prog.includes('entity design_spec'), 'entity присутствует');
});

test('parseEngineStdout: TOKEN/COMPONENT разбираются; мусор и пустота — MlogEngineError (fail-loud)', () => {
  const out = parseEngineStdout('TOKEN brass #D3A444\nCOMPONENT AppShell graphite,paper\n');
  assert.deepEqual(out.colors, { brass: '#D3A444' });
  assert.deepEqual(out.components, [{ name: 'AppShell', tokens: ['graphite', 'paper'] }]);
  assert.throws(() => parseEngineStdout(''), MlogEngineError);
  assert.throws(() => parseEngineStdout('TOKEN brass\n'), MlogEngineError);
  assert.throws(() => parseEngineStdout('Привет, я дизайн\n'), MlogEngineError);
});

// ---- fail-closed: нет бинаря → NEEDS_INFO, имитации нет ----

test('без MLOG_BIN адаптер даёт AdapterInputError → NEEDS_INFO (fail-closed, без имитации)', () => {
  const adapter = createMlogInternalAdapter({ binPath: '/nonexistent/mlog-linux-x86_64' });
  assert.equal(adapter.id, MLOG_ENGINE_ID);
  assert.throws(() => adapter.toEngineOutput({}), AdapterInputError);
  const registry = createAdapterRegistry([adapter]);
  const res = adaptDesign(registry, MLOG_ENGINE_ID, {});
  assert.equal(res.status, 'NEEDS_INFO');
  assert.ok(res.status === 'NEEDS_INFO' && res.questions[0].includes('MLOG_BIN'), JSON.stringify(res));
});

test('мусорный raw: не-объект и sections вне 1..8 → AdapterInputError (вопросы детерминированы)', () => {
  const adapter = createMlogInternalAdapter({ binPath: HAVE ? BIN : '/nonexistent/mlog' });
  // без бинаря отказ по MLOG_BIN раньше; с бинарём — по форме входа. Оба пути fail-closed.
  assert.throws(() => adapter.toEngineOutput('строка'), AdapterInputError);
  if (HAVE) {
    assert.throws(() => adapter.toEngineOutput({ sections: 0 }), AdapterInputError);
    assert.throws(() => adapter.toEngineOutput({ sections: MLOG_MAX_SECTIONS + 1 }), AdapterInputError);
    assert.throws(() => adapter.toEngineOutput({ colors: 'не объект' }), AdapterInputError);
  }
});

// ---- живой прогон на реальном бинаре (MLOG_BIN, пин intake v0.43.0) ----

test('mlog-internal: живой прогон — check+run на реальном бинаре, вывод → EngineDesignOutput', { skip }, () => {
  const adapter = createMlogInternalAdapter();
  const out = adapter.toEngineOutput({});
  assert.equal(out.engine, MLOG_ENGINE_ID);
  assert.deepEqual(out.colors, { ...PALETTE }, 'палитра §1 из вывода движка');
  const names = (out.components ?? []).map((c) => c.name);
  assert.deepEqual(names, ['AppShell', 'BrandMark', 'Wordmark', 'SectionPanel-1', 'SectionPanel-2', 'SectionPanel-3']);
});

test('mlog-internal детерминирован: одинаковый вход → одинаковый выход (два живых прогона)', { skip }, () => {
  const adapter = createMlogInternalAdapter();
  const a = adapter.toEngineOutput({ sections: 2 });
  const b = adapter.toEngineOutput({ sections: 2 });
  assert.deepEqual(a, b);
  assert.equal((a.components ?? []).length, 5); // каркас 3 + секции 2
});

test('mlog-internal → normalizeDesign: OK, токены и карта компонентов; off-palette → REJECTED (brand guard)', { skip }, () => {
  const registry = createAdapterRegistry([createMlogInternalAdapter()]);
  const ok = adaptDesign(registry, MLOG_ENGINE_ID, { sections: 2 });
  assert.equal(ok.status, 'OK');
  if (ok.status === 'OK') {
    assert.deepEqual(ok.tokens, { ...PALETTE });
    assert.ok(ok.components.every((c) => c.tokens.every((t) => t in PALETTE)));
  }
  const bad = adaptDesign(registry, MLOG_ENGINE_ID, { colors: { accent: '#FF00FF' } });
  assert.equal(bad.status, 'REJECTED');
  if (bad.status === 'REJECTED') assert.ok(bad.errors.some((e) => e.includes('brand guard')));
});

test('mlog-internal через mlog check: программа движка проходит STATIC-гейты бинаря (check rc=0)', { skip }, () => {
  // check уже исполняется внутри toEngineOutput (fail-closed: отказ check → MlogEngineError).
  // Явный живой прогон: успешная генерация доказывает, что check+run прошли на реальном бинаре.
  const out = createMlogInternalAdapter().toEngineOutput({ sections: 1 });
  assert.equal(out.engine, MLOG_ENGINE_ID);
});

// ---- HTTP end-to-end: POST /adapt c engine=mlog-internal ----

test('POST /adapt engine=mlog-internal → 200 OK end-to-end (дефолтный реестр сервера)', { skip }, async () => {
  let handle: DesignServerHandle | undefined;
  try {
    handle = await startDesignServer({ port: 0, host: '127.0.0.1' });
    const res = await fetch(`http://127.0.0.1:${handle.port}/adapt`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ engine: 'mlog-internal', payload: { sections: 2 } }),
    });
    assert.equal(res.status, 200);
    const body = await res.json() as { status: string; tokens: Record<string, string>; components: unknown[] };
    assert.equal(body.status, 'OK');
    assert.deepEqual(body.tokens, { ...PALETTE });
    assert.equal(body.components.length, 5);
  } finally {
    await handle?.close();
  }
});

test('POST /adapt engine=mlog-internal без MLOG_BIN → 400 NEEDS_INFO (fail-closed по HTTP)', async () => {
  // Сервер с инжектированным реестром без бинаря — HTTP-семантика отказа.
  const adapter = createMlogInternalAdapter({ binPath: '/nonexistent/mlog-linux-x86_64' });
  let handle: DesignServerHandle | undefined;
  try {
    handle = await startDesignServer({ port: 0, host: '127.0.0.1', adapters: createAdapterRegistry([adapter]) });
    const res = await fetch(`http://127.0.0.1:${handle.port}/adapt`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ engine: 'mlog-internal', payload: {} }),
    });
    assert.equal(res.status, 400);
    const body = await res.json() as { status: string; questions: string[] };
    assert.equal(body.status, 'NEEDS_INFO');
    assert.ok(body.questions[0].includes('MLOG_BIN'));
  } finally {
    await handle?.close();
  }
});
