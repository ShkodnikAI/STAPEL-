/**
 * ProjectSwitcher (L1, W22-003): переключатель проектов в шапке App.
 * Список — GET /projects (W22-001), активный проект — выбор владельца;
 * создание — POST /projects {name}. Вся чистая логика (разбор ответа,
 * валидация имени, решение о видимости ошибки) — в projects-api.ts и здесь
 * (switcherView), компонент только рендерит и вызывает колбэки (паттерн
 * AttentionQueue). Отказ API не роняет экран: честная ошибка в строке
 * состояния, холст остаётся на defaultGraph (fail-closed, без имитации).
 * Палитра — токены DESIGN_SPECS §1.
 */
import { useState } from 'react';
import { validateProjectName, type ProjectMeta } from './projects-api.ts';

export interface ProjectSwitcherProps {
  /** Список проектов владельца; null — API недоступен/не отвечал. */
  projects: readonly ProjectMeta[] | null;
  /** Активный проект; null — холст на defaultGraph. */
  activeId: string | null;
  /** Строка честной ошибки (причина отказа API/создания); null — чисто. */
  error: string | null;
  busy: boolean;
  onSelect: (projectId: string) => void;
  onCreate: (name: string) => void;
}

export interface SwitcherView {
  kind: 'unavailable' | 'list';
  options: { id: string; label: string }[];
  errorText: string | null;
}

/**
 * Чистая проекция состояния в вид (тестируется без DOM — контракт M1):
 * список недоступен → 'unavailable' с причиной; иначе 'list' с подписями
 * (имя + отметка своего роутера моделей, W22-002).
 */
export function switcherView(projects: readonly ProjectMeta[] | null, error: string | null): SwitcherView {
  if (projects === null) {
    return {
      kind: 'unavailable',
      options: [],
      errorText: error ?? 'реестр проектов недоступен — холст на графе по умолчанию',
    };
  }
  return {
    kind: 'list',
    options: projects.map((p) => ({
      id: p.projectId,
      label: p.hasCustomRouter ? `${p.name} · свои модели` : p.name,
    })),
    errorText: error,
  };
}

export function ProjectSwitcher({ projects, activeId, error, busy, onSelect, onCreate }: ProjectSwitcherProps) {
  const view = switcherView(projects, error);
  const [name, setName] = useState('');
  const [nameError, setNameError] = useState<string | null>(null);

  const submitCreate = () => {
    const invalid = validateProjectName(name);
    if (invalid) {
      setNameError(invalid);
      return;
    }
    setNameError(null);
    onCreate(name.trim());
    setName('');
  };

  return (
    <div data-testid="project-switcher" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
      {view.kind === 'unavailable' ? (
        <span style={{ color: '#8C8C8C', fontSize: 13 }}>проект: stapel-mvp (по умолчанию)</span>
      ) : (
        <select
          data-testid="project-select"
          value={activeId ?? ''}
          disabled={busy}
          onChange={(e) => onSelect(e.target.value)}
          style={{ background: '#1A1A1A', color: '#F7F5F0', border: '1px solid #8C8C8C', padding: '4px 8px', fontSize: 13 }}
        >
          {view.options.map((o) => (
            <option key={o.id} value={o.id}>{o.label}</option>
          ))}
        </select>
      )}
      <input
        data-testid="project-name"
        type="text"
        value={name}
        placeholder="новый проект"
        disabled={busy}
        onChange={(e) => setName(e.target.value)}
        onKeyDown={(e) => { if (e.key === 'Enter') submitCreate(); }}
        style={{ background: '#1A1A1A', color: '#F7F5F0', border: '1px solid #3A3A3A', padding: '4px 8px', fontSize: 13, width: 140 }}
      />
      <button
        data-testid="project-create"
        type="button"
        disabled={busy}
        onClick={submitCreate}
        style={{ background: '#D3A444', color: '#1A1A1A', border: 0, padding: '4px 10px', fontWeight: 700, cursor: busy ? 'wait' : 'pointer', fontSize: 13 }}
      >
        Создать
      </button>
      {(nameError || view.errorText) && (
        <span data-testid="project-error" style={{ color: '#D3A444', fontSize: 12 }}>
          {nameError ?? view.errorText}
        </span>
      )}
    </div>
  );
}
