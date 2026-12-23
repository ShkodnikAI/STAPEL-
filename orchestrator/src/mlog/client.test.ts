import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, mkdtempSync, rmSync } from 'node:fs';
import { execFile } from 'node:child_process';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { promisify } from 'node:util';
import { MlogClient } from './client.ts';

const execFileAsync = promisify(execFile);

const BIN = process.env.MLOG_BIN ?? '';
const HAVE = BIN !== '' && existsSync(BIN);
const skip = HAVE ? false : 'MLOG_BIN не задан или бинарь отсутствует: bash scripts/fetch-mlog.sh';
const client = () => new MlogClient(BIN);

const HELLO = `entity greeting: String = "Hello, Stapel!"

pattern Shout(s: String) -> String { return upper(s) + "!" }

flow Main { input: String = greeting -> Shout -> output }
`;

const LEAK = `pattern Send(data: String) -> String {
  let _ = respond("200 OK", env("MLOG_LEAK_SUITE_TOKEN"))
  return "sent"
}
`;

test('version: релизный pin 0.43.0 (W16-001/MX-001…006 + W16-005/MX-007 в пине)', { skip }, async () => {
  const r = await client().version();
  assert.equal(r.code, 0);
  assert.ok(r.stdout.includes('0.43.0'), r.stdout);
});

// W16-005 / MX-007 (ADR-0238): canvas-диалект machine-graph-v1 «1.0.0» приехал в
// релиз v0.43.0 (наряд mlog №1106, коммит c40a98d4f0f6). На прежнем пине v0.42.0
// этот же документ отвергался: [GRAPH_VERSION]. Контракт round-trip — СТРУКТУРНАЯ
// эквивалентность + идемпотентность compile(parse(compile(doc))) == compile(doc):
// parse-back добавляет дефолты (name/input_type/input_value) и упорядочивает узлы
// по топологии потока, поэтому побайтовое равенство JSON — неверный критерий
// (фиксировано прогоном 2026-12-23, docs/research/mlog-release-intake-runbook.md шаг 4).
const GRAPH_DOC = resolve(import.meta.dirname, '../../../docs/machine-graph.json');

interface GNode {
  id: string;
  type: string;
  position: { x: number; y: number };
  data: { label: string; config?: Record<string, unknown>; body?: string };
}
interface GEdge {
  id: string;
  source: string;
  target: string;
}
interface GDoc {
  id: string;
  version: string;
  metadata: Record<string, unknown>;
  nodes: GNode[];
  edges: GEdge[];
  input_type?: string;
}

test('MX-007/W16-005: холст Стапеля компилируется и возвращается round-trip без изменений холста', { skip }, async () => {
  assert.ok(existsSync(GRAPH_DOC), 'docs/machine-graph.json отсутствует');
  const src = JSON.parse(readFileSync(GRAPH_DOC, 'utf-8')) as GDoc;
  const dir = mkdtempSync(join(tmpdir(), 'stapel-graph-'));
  const mlog1 = join(dir, 'g1.mlog');
  const mlog2 = join(dir, 'g2.mlog');
  const back = join(dir, 'roundtrip.json');

  const c = client();
  const compile = await c.graphCompile(GRAPH_DOC, mlog1);
  assert.equal(compile.code, 0, compile.stdout + compile.stderr);
  assert.ok(readFileSync(mlog1, 'utf-8').includes('flow Main'), 'эталонный холст → один flow');

  await assert.doesNotReject(
    execFileAsync(BIN, ['check', mlog1]),
    'mlog check на экспортированном графе',
  );

  const parse = await c.graphParse(mlog1, back);
  assert.equal(parse.code, 0, parse.stdout + parse.stderr);
  const doc = JSON.parse(readFileSync(back, 'utf-8')) as GDoc;

  assert.equal(doc.version, src.version, 'версия документа восстановлена');
  assert.equal(doc.id, src.id, 'id документа восстановлен');
  assert.deepEqual(doc.metadata, src.metadata, 'metadata восстановлена');
  assert.equal(doc.input_type, 'String');
  assert.deepEqual(
    doc.nodes.map((n) => n.id).sort(),
    src.nodes.map((n) => n.id).sort(),
    'все узлы восстановлены',
  );
  const byId = new Map(doc.nodes.map((n) => [n.id, n]));
  for (const n of src.nodes) {
    const g = byId.get(n.id);
    assert.ok(g, `узел ${n.id} потерян`);
    assert.equal(g.type, n.type, `${n.id}: роль(type) восстановлена`);
    assert.deepEqual(g.position, n.position, `${n.id}: позиция восстановлена`);
    assert.equal(g.data.label, n.data.label, `${n.id}: label восстановлен`);
    assert.deepEqual(g.data.config, n.data.config, `${n.id}: config восстановлен`);
    assert.equal(g.data.body, undefined, `${n.id}: pass-through не фабрикуется как body`);
  }
  const key = (e: GEdge) => `${e.id}|${e.source}|${e.target}`;
  assert.deepEqual(
    doc.edges.map(key).sort(),
    src.edges.map(key).sort(),
    'рёбра (id/source/target) восстановлены с исходными id',
  );
  assert.equal(doc.edges.length, src.edges.length);

  // стабильная форма: перекомпиляция восстановленного документа — идентична
  const recomp = await c.graphCompile(back, mlog2);
  assert.equal(recomp.code, 0, recomp.stdout + recomp.stderr);
  assert.equal(readFileSync(mlog2, 'utf-8'), readFileSync(mlog1, 'utf-8'),
    'compile(parse(compile(doc))) == compile(doc)');
  rmSync(dir, { recursive: true, force: true });
});

test('run: flow исполняется в mlog', { skip }, async () => {
  const r = await client().runSource(HELLO);
  assert.equal(r.code, 0, r.stderr);
  assert.ok(r.stdout.includes('HELLO, STAPEL!'), r.stdout);
});

test('check: секрет в ответе отклоняется STATIC-гейтом mlog', { skip }, async () => {
  const r = await client().checkSource(LEAK);
  assert.notEqual(r.code, 0);
  assert.ok((r.stdout + r.stderr).includes('SECRET_LEAK'), r.stdout + r.stderr);
});

test('check: чистый flow проходит', { skip }, async () => {
  const r = await client().checkSource(HELLO);
  assert.equal(r.code, 0, r.stdout + r.stderr);
});
