/**
 * AttentionQueue (L1, карточка №4): очередь сессий, требующих внимания.
 * Вся логика приоритетов — в attention.ts (чистая, покрыта тестами);
 * компонент только рендерит и вызывает колбэки. Палитра — DESIGN_SPECS §1.
 * Интеграция в App — отдельный наряд (M10-004 app.tsx не трогает).
 */
import { attentionQueue, nextAttention, type SessionInfo, type SessionState } from './attention.ts';

export interface AttentionQueueProps {
  sessions: readonly SessionInfo[];
  currentId?: string;
  /** Клик по сессии: App открывает её и применяет markRead (снимает только unread). */
  onOpen: (id: string) => void;
  /** Кнопка «Дальше»: переход к следующей требующей внимания одной командой. */
  onNext: (id: string) => void;
}

const STATE_LABEL: Record<SessionState, string> = {
  running: 'работает',
  failed: 'ошибка',
  unreachable: 'нет связи',
  'needs-input': 'нужен ответ',
  unread: 'не прочитано',
  read: 'прочитано',
  done: 'завершена',
};

/** Цвета бейджей — токены DESIGN_SPECS: brass #D3A444, steel #8C8C8C, graphite #1A1A1A. */
const STATE_COLOR: Record<SessionState, string> = {
  running: '#8C8C8C',
  failed: '#D3A444',
  unreachable: '#D3A444',
  'needs-input': '#D3A444',
  unread: '#8C8C8C',
  read: '#8C8C8C',
  done: '#8C8C8C',
};

export function AttentionQueue({ sessions, currentId, onOpen, onNext }: AttentionQueueProps) {
  const queue = attentionQueue(sessions);
  const next = nextAttention(sessions, currentId);
  return (
    <section data-testid="attention-queue" style={{ background: '#1A1A1A', color: '#F7F5F0', padding: 12 }}>
      <h3 style={{ color: '#D3A444', margin: '0 0 8px', letterSpacing: 1 }}>
        Внимание ({queue.length})
      </h3>
      {queue.length === 0 ? (
        <p style={{ color: '#8C8C8C', fontSize: 13 }}>Все сессии спокойны.</p>
      ) : (
        <ul style={{ listStyle: 'none', margin: 0, padding: 0 }}>
          {queue.map((s) => (
            <li key={s.id} style={{ margin: '4px 0' }}>
              <button
                onClick={() => onOpen(s.id)}
                style={{
                  background: s.id === currentId ? '#3A3A3A' : 'transparent',
                  color: '#F7F5F0', border: '1px solid #3A3A3A', padding: '6px 8px',
                  cursor: 'pointer', width: '100%', textAlign: 'left',
                }}
              >
                <span style={{ color: STATE_COLOR[s.state], fontWeight: 700, marginRight: 8 }}>
                  {STATE_LABEL[s.state]}
                </span>
                {s.title}
              </button>
            </li>
          ))}
        </ul>
      )}
      <button
        disabled={!next}
        onClick={() => next && onNext(next.id)}
        style={{
          marginTop: 8, background: next ? '#D3A444' : '#3A3A3A', color: '#1A1A1A',
          border: 0, padding: '8px 12px', fontWeight: 700, cursor: next ? 'pointer' : 'default',
        }}
      >
        Дальше → {next ? next.title : 'очередь пуста'}
      </button>
    </section>
  );
}
