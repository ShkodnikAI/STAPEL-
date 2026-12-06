/**
 * Холст графа машины (L1): React Flow, готовый холст (anti-goal ТЗ: свой не пишем).
 * Стили reactflow подключаются в точке входа (main.tsx), не здесь — server-render тестов.
 */
import { ReactFlow, Background, Controls } from 'reactflow';
import { toFlowNodes, toFlowEdges, type MachineGraph } from './graph-utils.ts';

export interface MachineCanvasProps {
  graph: MachineGraph;
  onSelectNode?: (id: string) => void;
}

export function MachineCanvas({ graph, onSelectNode }: MachineCanvasProps) {
  return (
    <div style={{ width: '100%', height: '100%' }} data-testid="machine-canvas">
      <ReactFlow
        nodes={toFlowNodes(graph)}
        edges={toFlowEdges(graph)}
        onNodeClick={(_event, node) => onSelectNode?.(node.id)}
        fitView
      >
        <Background />
        <Controls />
      </ReactFlow>
    </div>
  );
}
