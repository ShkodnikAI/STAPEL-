/**
 * App (L1): холст + инспектор + экспорт графа. Единственный источник истины графа —
 * docs/machine-graph.json (импорт без копии); правки живут в состоянии до экспорта.
 * Палитра — токены DESIGN_SPECS: graphite #1A1A1A, paper #F7F5F0, steel #8C8C8C, brass #D3A444.
 */
import { useState } from 'react';
import { MachineCanvas } from './canvas/MachineCanvas.tsx';
import { BlockInspector } from './components/BlockInspector.tsx';
import { loadGraph, nodeById, exportGraph, type MachineGraph } from './canvas/graph-utils.ts';
import { applyConfigDraft } from './components/inspector.ts';
import { toMlog } from './canvas/mlog-export.ts';
import defaultGraph from '../../docs/machine-graph.json';

export function App() {
  const [graph, setGraph] = useState<MachineGraph>(() => loadGraph(defaultGraph));
  const [selected, setSelected] = useState<string | null>(null);
  const node = selected ? nodeById(graph, selected) : null;

  return (
    <div style={{ display: 'flex', height: '100vh', background: '#1A1A1A', color: '#F7F5F0', fontFamily: 'Inter, system-ui, sans-serif' }}>
      <main style={{ flex: 1, minWidth: 0 }}>
        <MachineCanvas graph={graph} onSelectNode={setSelected} />
      </main>
      <div style={{ width: 340, padding: 16, borderLeft: '1px solid #3A3A3A', overflowY: 'auto' }}>
        <h2 style={{ letterSpacing: 3, margin: '0 0 4px', color: '#D3A444' }}>STAPEL</h2>
        <p style={{ color: '#8C8C8C', fontSize: 12, marginTop: 0 }}>
          холст графа машины · профиль {graph.metadata.rigor_profile}
        </p>
        <BlockInspector
          key={selected ?? 'none'}
          node={node}
          onSave={(config) => {
            if (!selected) return 'узел не выбран';
            const res = applyConfigDraft(graph, selected, JSON.stringify(config));
            if (res.error) return res.error;
            setGraph(res.graph!);
            return null;
          }}
        />
        <button
          style={{ marginTop: 12, background: '#D3A444', color: '#1A1A1A', border: 0, padding: '8px 12px', fontWeight: 700, cursor: 'pointer' }}
          onClick={() => {
            const blob = new Blob([exportGraph(graph)], { type: 'application/json' });
            const a = document.createElement('a');
            a.href = URL.createObjectURL(blob);
            a.download = `${graph.id}.json`;
            a.click();
            URL.revokeObjectURL(a.href);
          }}
        >
          Экспорт графа (machine-graph-v1)
        </button>
        <button
          style={{ marginTop: 8, background: '#8C8C8C', color: '#1A1A1A', border: 0, padding: '8px 12px', fontWeight: 700, cursor: 'pointer' }}
          onClick={() => {
            try {
              const blob = new Blob([toMlog(graph)], { type: 'text/plain' });
              const a = document.createElement('a');
              a.href = URL.createObjectURL(blob);
              a.download = `${graph.id}.mlog`;
              a.click();
              URL.revokeObjectURL(a.href);
            } catch (e) {
              alert(String(e));
            }
          }}
        >
          Экспорт .mlog (Metalogos)
        </button>
      </div>
    </div>
  );
}
