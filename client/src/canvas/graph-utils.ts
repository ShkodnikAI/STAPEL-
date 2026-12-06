/**
 * Граф машины (L1): загрузка/экспорт/правки против контракта machine-graph-v1.
 * Источник истины — JSON в репозитории проекта; холст только рисует и редактирует.
 */
import schema from '../schemas/machine-graph-v1.json';
import { assertValid } from '../schemas/validator.ts';

export interface MachineNode {
  id: string;
  type: string;
  position: { x: number; y: number };
  data: { label?: string; config?: Record<string, unknown> };
}

export interface MachineEdge {
  id: string;
  source: string;
  target: string;
  sourceHandle?: string;
  targetHandle?: string;
}

export interface MachineGraph {
  id: string;
  version: string;
  metadata: { project_name: string; rigor_profile: string; default_fallback_model?: string };
  nodes: MachineNode[];
  edges: MachineEdge[];
}

export function loadGraph(input: unknown): MachineGraph {
  assertValid(input, schema as any);
  return input as MachineGraph;
}

export function exportGraph(graph: MachineGraph): string {
  return JSON.stringify(graph, null, 2) + '\n';
}

/** Иммутабельная правка config узла с валидацией всего графа до возврата. */
export function updateNodeConfig(graph: MachineGraph, nodeId: string, config: unknown): MachineGraph {
  const next: MachineGraph = {
    ...graph,
    nodes: graph.nodes.map((n) => (n.id === nodeId ? { ...n, data: { ...n.data, config: config as Record<string, unknown> } } : n)),
  };
  assertValid(next, schema as any);
  return next;
}

export function nodeById(graph: MachineGraph, nodeId: string): MachineNode | null {
  return graph.nodes.find((n) => n.id === nodeId) ?? null;
}

export function toFlowNodes(graph: MachineGraph) {
  return graph.nodes.map((n) => ({ id: n.id, position: n.position, data: { label: n.data.label ?? n.id } }));
}

export function toFlowEdges(graph: MachineGraph) {
  return graph.edges.map((e) => ({ id: e.id, source: e.source, target: e.target }));
}
