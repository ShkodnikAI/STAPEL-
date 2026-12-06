/**
 * Инспектор блока (L1, представление): черновик config, ошибка валидации до сохранения.
 * Сервер перепроверяет контракт независимо; клиентский гейт — UX, не граница безопасности.
 * При смене узла компонент пересоздаётся через key={node.id} на стороне App.
 */
import { useState } from 'react';
import type { MachineNode } from '../canvas/graph-utils.ts';
import { configDraftText } from './inspector.ts';

export interface BlockInspectorProps {
  node: MachineNode | null;
  /** Возвращает текст ошибки или null при успехе. */
  onSave: (config: unknown) => string | null;
}

export function BlockInspector({ node, onSave }: BlockInspectorProps) {
  const [draft, setDraft] = useState(node ? configDraftText(node) : '');
  const [error, setError] = useState<string | null>(null);
  if (!node) {
    return (
      <aside className="inspector empty" data-testid="block-inspector">
        Выберите блок на холсте
      </aside>
    );
  }
  return (
    <aside className="inspector" data-testid="block-inspector">
      <h3>{node.data.label ?? node.id}</h3>
      <code>{node.type}</code>
      <textarea value={draft} onChange={(e) => setDraft(e.target.value)} rows={10} spellCheck={false} />
      {error && <p role="alert">{error}</p>}
      <button
        onClick={() => {
          let parsed: unknown;
          try {
            parsed = JSON.parse(draft);
          } catch (e) {
            setError('JSON: ' + (e as Error).message);
            return;
          }
          setError(onSave(parsed));
        }}
      >
        Сохранить конфиг
      </button>
    </aside>
  );
}
