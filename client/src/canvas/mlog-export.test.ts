import { test } from 'node:test';
import assert from 'node:assert/strict';
import { toMlog } from './mlog-export.ts';
import { loadGraph, type MachineGraph } from './graph-utils.ts';
import defaultGraph from '../../../docs/machine-graph.json';

test('toMlog: patterns на все узлы, flow в топологическом порядке', () => {
  const g = loadGraph(defaultGraph);
  const src = toMlog(g);
  for (const n of g.nodes) {
    assert.ok(src.includes(`pattern Node_${n.id.replace(/[^A-Za-z0-9_]/g, '_')}(`), n.id);
    assert.ok(src.includes(`entity cfg_${n.id.replace(/[^A-Za-z0-9_]/g, '_')}: String`));
  }
  const flow = src.split('\n').find((l) => l.startsWith('flow Main'))!;
  const chain = flow.match(/Node_[A-Za-z0-9_]+/g)!;
  assert.equal(chain.length, g.nodes.length);
  for (const e of g.edges) {
    const s = 'Node_' + e.source.replace(/[^A-Za-z0-9_]/g, '_');
    const t = 'Node_' + e.target.replace(/[^A-Za-z0-9_]/g, '_');
    assert.ok(chain.indexOf(s) < chain.indexOf(t), `${e.source} -> ${e.target}`);
  }
});

test('цикл → GRAPH_CYCLE loud', () => {
  const g = loadGraph(defaultGraph);
  const cyclic: MachineGraph = {
    ...g,
    edges: [...g.edges, { id: 'e-loop', source: g.nodes[g.nodes.length - 1].id, target: g.nodes[0].id }],
  };
  assert.throws(() => toMlog(cyclic), /GRAPH_CYCLE/);
});

test('экранирование конфига с кавычками и переносами', () => {
  const g = loadGraph(defaultGraph);
  const n = g.nodes[0];
  const dirty: MachineGraph = {
    ...g,
    nodes: g.nodes.map((x) => (x.id === n.id ? { ...x, data: { ...x.data, config: { note: 'он сказал "да"\nи ушёл' } } } : x)),
  };
  const src = toMlog(dirty);
  // JSON.stringify уже экранирует; esc удваивает обратные слэши для mlog-литерала:
  // кавычка внутри JSON (\") становится \\\" в .mlog, перенос (\n) становится \\n.
  assert.ok(src.includes('\\\\\\"да\\\\\\"'), src);
  const sid = n.id.replace(/[^A-Za-z0-9_]/g, '_');
  const line = src.split('\n').find((l) => l.startsWith(`entity cfg_${sid}`))!;
  assert.ok(line.includes('\\\\n'));
  assert.ok(!line.slice(line.indexOf('=') + 1).includes('\n'));
});

test('санитизация идентификаторов: дефисы → подчёркивания', () => {
  const g = loadGraph(defaultGraph);
  const renamed: MachineGraph = {
    ...g,
    nodes: g.nodes.map((x, i) => (i === 0 ? { ...x, id: 'a-b' } : x)),
    edges: g.edges.map((e) => ({ ...e, source: e.source === g.nodes[0].id ? 'a-b' : e.source, target: e.target === g.nodes[0].id ? 'a-b' : e.target })),
  };
  const src = toMlog(renamed);
  assert.ok(src.includes('pattern Node_a_b('));
  assert.ok(!src.includes('Node_a-b'));
});
