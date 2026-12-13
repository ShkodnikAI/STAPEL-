/**
 * App (L1): холст + инспектор + экспорт графа + очередь внимания (W15-001)
 * + живой фид сессий оркестратора (W17-003). Единственный источник истины
 * графа — docs/machine-graph.json (импорт без копии); правки живут в состоянии
 * до экспорта. Локальные сессии — localStorage + импорт/экспорт JSON; фид
 * опрашивает GET /sessions каждые 5 секунд (VITE_FEED_URL, по умолчанию
 * относительный /api/sessions через dev-proxy) и сливается с локальным
 * состоянием: фид авторитетен, локальное прочтение не перезаписывается.
 * Палитра — токены DESIGN_SPECS: graphite #1A1A1A, paper #F7F5F0,
 * steel #8C8C8C, brass #D3A444.
 */
import { useEffect, useRef, useState } from 'react';
import { MachineCanvas } from './canvas/MachineCanvas.tsx';
import { BlockInspector } from './components/BlockInspector.tsx';
import { AttentionQueue } from './components/AttentionQueue.tsx';
import { loadGraph, nodeById, exportGraph, type MachineGraph } from './canvas/graph-utils.ts';
import { applyConfigDraft } from './components/inspector.ts';
import { toMlog } from './canvas/mlog-export.ts';
import {
  loadSessions,
  saveSessions,
  parseSessions,
  serializeSessions,
  openSession,
  type SessionStorage,
} from './components/session-store.ts';
import { pollFeed, mergeFeedSessions, type FeedPoll } from './components/feed.ts';
import type { SessionInfo } from './components/attention.ts';
import defaultGraph from '../../docs/machine-graph.json';

/** Вне браузера (SSR-smoke) localStorage нет — сессии живут только в памяти. */
const storage: SessionStorage =
  typeof localStorage !== 'undefined'
    ? localStorage
    : { getItem: () => null, setItem: () => {} };

/** Относительный URL — dev-proxy vite ведёт на сервис фида (preview-среда). */
const FEED_URL: string = import.meta.env?.VITE_FEED_URL ?? '/api/sessions';
const FEED_POLL_MS = 5_000;

function download(name: string, content: string, type: string): void {
  const blob = new Blob([content], { type });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = name;
  a.click();
  URL.revokeObjectURL(a.href);
}

export function App() {
  const [graph, setGraph] = useState<MachineGraph>(() => loadGraph(defaultGraph));
  const [selected, setSelected] = useState<string | null>(null);
  const [sessions, setSessions] = useState<SessionInfo[]>(() => loadSessions(storage));
  const [currentSessionId, setCurrentSessionId] = useState<string | undefined>(undefined);
  const [feed, setFeed] = useState<FeedPoll | null>(null);
  const sessionsFileRef = useRef<HTMLInputElement>(null);
  const node = selected ? nodeById(graph, selected) : null;
  const isBrowser = typeof window !== 'undefined';

  useEffect(() => {
    saveSessions(storage, sessions);
  }, [sessions]);

  /** Живой фид (W17-003): опрос оркестратора; сбой не роняет App (feed → off). */
  useEffect(() => {
    if (!isBrowser) return;
    let stopped = false;
    const tick = async () => {
      const result = await pollFeed(FEED_URL);
      if (!stopped) setFeed(result);
    };
    void tick();
    const timer = setInterval(() => void tick(), FEED_POLL_MS);
    return () => {
      stopped = true;
      clearInterval(timer);
    };
  }, [isBrowser]);

  /** Видимый список: фид авторитетен, локальный read — overlay (feed.ts). */
  const visibleSessions = feed?.ok ? mergeFeedSessions(sessions, feed.snapshot.sessions) : sessions;

  /** Открытие сессии: markRead снимает только unread (failed/вопросы остаются).
   *  Фидовая-only сессия получает локальный read-overlay, чтобы прочтение не
   *  сбрасывалось следующим опросом. */
  const openSessionById = (id: string) => {
    setCurrentSessionId(id);
    setSessions((prev) => {
      const next = openSession(prev, id);
      if (!prev.some((s) => s.id === id) && feed?.ok) {
        const fs = feed.snapshot.sessions.find((s) => s.id === id);
        if (fs) next.push({ ...fs, state: fs.state === 'unread' ? 'read' : fs.state });
      }
      return next;
    });
  };

  const importSessions = async (file: File) => {
    try {
      const parsed = parseSessions(JSON.parse(await file.text()));
      if (parsed.errors.length > 0) {
        alert('Импорт сессий отклонён:\n' + parsed.errors.join('\n'));
        return;
      }
      setSessions(parsed.sessions);
      setCurrentSessionId(undefined);
    } catch (e) {
      alert('Импорт сессий: ' + String(e));
    }
  };

  return (
    <div style={{ display: 'flex', height: '100vh', background: '#1A1A1A', color: '#F7F5F0', fontFamily: 'Inter, system-ui, sans-serif' }}>
      <main style={{ flex: 1, minWidth: 0 }}>
        <MachineCanvas graph={graph} onSelectNode={setSelected} />
      </main>
      <div style={{ width: 340, padding: 16, borderLeft: '1px solid #3A3A3A', overflowY: 'auto' }}>
        <h2 style={{ letterSpacing: 3, margin: '0 0 4px', color: '#D3A444' }}>STAPEL</h2>
        <p style={{ color: '#8C8C8C', fontSize: 12, marginTop: 0 }}>
          холст графа машины · профиль {graph.metadata.rigor_profile} · фид:{' '}
          <span style={{ color: feed?.ok ? '#D3A444' : '#8C8C8C' }} title={feed?.ok ? `seq ${feed.snapshot.seq}` : feed ? feed.reason : 'опрос…'}>
            {!isBrowser || feed === null ? '…' : feed.ok ? 'live' : 'off'}
          </span>
        </p>
        <AttentionQueue
          sessions={visibleSessions}
          currentId={currentSessionId}
          onOpen={openSessionById}
          onNext={openSessionById}
        />
        <div style={{ display: 'flex', gap: 8, margin: '8px 0 12px' }}>
          <button
            style={{ background: '#3A3A3A', color: '#F7F5F0', border: '1px solid #8C8C8C', padding: '6px 10px', cursor: 'pointer' }}
            onClick={() => sessionsFileRef.current?.click()}
          >
            Импорт сессий (JSON)
          </button>
          <button
            style={{ background: '#3A3A3A', color: '#F7F5F0', border: '1px solid #8C8C8C', padding: '6px 10px', cursor: 'pointer' }}
            onClick={() => download('stapel-sessions.json', serializeSessions(sessions), 'application/json')}
          >
            Экспорт сессий
          </button>
          <input
            ref={sessionsFileRef}
            type="file"
            accept="application/json,.json"
            style={{ display: 'none' }}
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) void importSessions(file);
              e.target.value = '';
            }}
          />
        </div>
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
          onClick={() => download(`${graph.id}.json`, exportGraph(graph), 'application/json')}
        >
          Экспорт графа (machine-graph-v1)
        </button>
        <button
          style={{ marginTop: 8, background: '#8C8C8C', color: '#1A1A1A', border: 0, padding: '8px 12px', fontWeight: 700, cursor: 'pointer' }}
          onClick={() => {
            try {
              download(`${graph.id}.mlog`, toMlog(graph), 'text/plain');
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
