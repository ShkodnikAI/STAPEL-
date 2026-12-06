/**
 * Инспектор блока (L1, чистая логика): черновик config как JSON-текст,
 * применение с валидацией против контракта ДО сохранения.
 */
import { updateNodeConfig, nodeById, type MachineGraph, type MachineNode } from '../canvas/graph-utils.ts';
import { SchemaValidationError } from '../schemas/validator.ts';

export function configDraftText(node: MachineNode): string {
  return JSON.stringify(node.data.config ?? {}, null, 2);
}

export function applyConfigDraft(
  graph: MachineGraph,
  nodeId: string,
  text: string,
): { graph?: MachineGraph; error?: string } {
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch (e) {
    return { error: 'JSON: ' + (e as Error).message };
  }
  try {
    return { graph: updateNodeConfig(graph, nodeId, parsed) };
  } catch (e) {
    if (e instanceof SchemaValidationError) return { error: e.message };
    throw e;
  }
}

export { nodeById };
