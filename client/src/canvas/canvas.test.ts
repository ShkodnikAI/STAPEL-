import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { renderToString } from 'react-dom/server';
import { createElement } from 'react';
import { loadGraph, exportGraph, updateNodeConfig, toFlowNodes, toFlowEdges, nodeById } from './graph-utils.ts';
import { applyConfigDraft, configDraftText } from '../components/inspector.ts';
import { SchemaValidationError } from '../schemas/validator.ts';
import { MachineCanvas } from './MachineCanvas.tsx';
import { BlockInspector } from '../components/BlockInspector.tsx';

const here = dirname(fileURLToPath(import.meta.url));
const repo = join(here, '..', '..', '..');
const raw = JSON.parse(readFileSync(join(repo, 'docs/machine-graph.json'), 'utf8'));

test('loadGraph: валидный граф из docs проходит', () => {
  const g = loadGraph(raw);
  assert.equal(g.nodes.length, 5);
});

test('loadGraph: невалидный id узла → SCHEMA_VALIDATION_FAILED', () => {
  const bad = JSON.parse(JSON.stringify(raw));
  bad.nodes[0].id = 'BAD_ID';
  assert.throws(() => loadGraph(bad), (e: unknown) => e instanceof SchemaValidationError && e.code === 'SCHEMA_VALIDATION_FAILED');
});

test('экспорт round-trip: export(load(g)) глубоко равен g', () => {
  const g = loadGraph(raw);
  assert.deepEqual(JSON.parse(exportGraph(g)), raw);
});

test('updateNodeConfig иммутабелен и валидирует config до возврата', () => {
  const g = loadGraph(raw);
  const next = updateNodeConfig(g, 'node-router', { mode: 'manual' });
  assert.deepEqual(nodeById(next, 'node-router')!.data.config, { mode: 'manual' });
  assert.deepEqual(nodeById(g, 'node-router')!.data.config, { mode: 'priority' });
  assert.throws(() => updateNodeConfig(g, 'node-router', 42), (e: unknown) => e instanceof SchemaValidationError);
});

test('маппинг React Flow сохраняет id/position/label и рёбра', () => {
  const g = loadGraph(raw);
  const nodes = toFlowNodes(g);
  assert.equal(nodes[0].id, 'node-initializer');
  assert.deepEqual(nodes[0].position, { x: 0, y: 0 });
  assert.equal(nodes[0].data.label, 'Инициализатор среды');
  const edges = toFlowEdges(g);
  assert.equal(edges[0].source, 'node-initializer');
  assert.equal(edges[0].target, 'node-router');
});

test('инспектор: валидный черновик применяется', () => {
  const g = loadGraph(raw);
  const res = applyConfigDraft(g, 'node-router', '{"mode":"manual"}');
  assert.ok(res.graph);
  assert.deepEqual(nodeById(res.graph!, 'node-router')!.data.config, { mode: 'manual' });
});

test('инспектор: битый JSON и невалидный config отклоняются до сохранения', () => {
  const g = loadGraph(raw);
  assert.ok(applyConfigDraft(g, 'node-router', '{ broken').error);
  const bad = applyConfigDraft(g, 'node-router', '42');
  assert.ok(bad.error && bad.error.includes('SCHEMA_VALIDATION_FAILED'));
  assert.equal(bad.graph, undefined);
});

test('configDraftText: пустой config → {}', () => {
  const g = loadGraph(raw);
  const node = { ...g.nodes[0], data: {} };
  assert.equal(configDraftText(node), '{}');
});

test('server-render MachineCanvas не падает и содержит обёртку react-flow', () => {
  const html = renderToString(createElement(MachineCanvas, { graph: loadGraph(raw) }));
  assert.ok(html.includes('react-flow'));
  assert.ok(html.includes('machine-canvas'));
});

test('server-render BlockInspector: пустой и с узлом', () => {
  const empty = renderToString(createElement(BlockInspector, { node: null, onSave: () => null }));
  assert.ok(empty.includes('Выберите блок'));
  const g = loadGraph(raw);
  const html = renderToString(createElement(BlockInspector, { node: g.nodes[1], onSave: () => null }));
  assert.ok(html.includes('Model Router'));
  assert.ok(html.includes('model_router'));
});
