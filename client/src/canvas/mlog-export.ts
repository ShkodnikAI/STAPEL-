/**
 * Экспорт графа машины в .mlog flows (L1, временный слой до MX-005).
 * Узлы → patterns + entity-конфиги; рёбра → топологическая цепочка flow Main.
 * Цикл → GRAPH_CYCLE (loud). Клиент не импортирует orchestrator (граница уровней).
 */
import type { MachineGraph } from './graph-utils.ts';

const ident = (id: string): string => id.replace(/[^A-Za-z0-9_]/g, '_');
const esc = (s: string): string => s.replace(/\\/g, '\\\\').replace(/"/g, '\\"').replace(/\n/g, '\\n');

export function toMlog(graph: MachineGraph): string {
  const indeg = new Map<string, number>(graph.nodes.map((n) => [n.id, 0]));
  const adj = new Map<string, string[]>();
  for (const e of graph.edges) {
    indeg.set(e.target, (indeg.get(e.target) ?? 0) + 1);
    adj.set(e.source, [...(adj.get(e.source) ?? []), e.target]);
  }
  const queue = graph.nodes.filter((n) => indeg.get(n.id) === 0).map((n) => n.id);
  const order: string[] = [];
  while (queue.length > 0) {
    const id = queue.shift()!;
    order.push(id);
    for (const t of adj.get(id) ?? []) {
      const d = (indeg.get(t) ?? 0) - 1;
      indeg.set(t, d);
      if (d === 0) queue.push(t);
    }
  }
  if (order.length !== graph.nodes.length) {
    throw new Error('GRAPH_CYCLE: граф машины должен быть ацикличным для экспорта в flow');
  }
  const lines: string[] = [`// machine-graph ${graph.id} v${graph.version} -> Metalogos flows (MX-005)`, ''];
  for (const id of order) {
    const node = graph.nodes.find((n) => n.id === id)!;
    const cfg = JSON.stringify(node.data.config ?? {});
    lines.push(`entity cfg_${ident(id)}: String = "${esc(cfg)}"`);
    lines.push(`pattern Node_${ident(id)}(input: String) -> String { return input + "\\n" + cfg_${ident(id)} }`);
    lines.push('');
  }
  lines.push(`flow Main { input: String = "" -> ${order.map((id) => 'Node_' + ident(id)).join(' -> ')} -> output }`);
  return lines.join('\n') + '\n';
}
