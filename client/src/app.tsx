/**
 * App (L1): холст + инспектор + экспорт графа + очередь внимания (W15-001)
 * + живой фид сессий оркестратора (W17-003) + гейт аутентификации (W18-003:
 * AuthGate оборачивает App, сессия проверяется через GET /auth/me; отказ
 * сервера — fail-closed на форме входа). Единственный источник истины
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
import { AuthGate, gateDecision, authErrorText, type AuthState, type Credentials } from './components/AuthGate.tsx';
import { login as authLogin, register as authRegister, logout as authLogout, fetchMe, type AuthUser } from './components/auth-api.ts';
import { ProjectSwitcher } from './components/ProjectSwitcher.tsx';
import { listProjects, createProject, fetchProjectGraph, type ProjectMeta } from './components/projects-api.ts';
import defaultGraph from '../../docs/machine-graph.json';

/** Вне браузера (SSR-smoke) localStorage нет — сессии живут только в памяти. */
const storage: SessionStorage =
  typeof localStorage !== 'undefined'
    ? localStorage
    : { getItem: () => null, setItem: () => {} };

/** Относительный URL — dev-proxy vite ведёт на сервис фида (preview-среда). */
const FEED_URL: string = import.meta.env?.VITE_FEED_URL ?? '/api/sessions';
/** Относительный URL реестра проектов (W22-003) — dev-proxy ведёт на сервис проектов. */
const PROJECTS_URL: string = import.meta.env?.VITE_PROJECTS_URL ?? '/projects';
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

  /** Auth-состояние (W18-003): fail-closed — старт с show-login, сессия только через /auth/me. */
  const [authState, setAuthState] = useState<AuthState>('anonymous');
  const [sessionValid, setSessionValid] = useState(false);
  const [authUser, setAuthUser] = useState<AuthUser | null>(null);
  const [authMessage, setAuthMessage] = useState<string | null>(null);
  const [authBusy, setAuthBusy] = useState(false);

  /** Мультипроект (W22-003): реестр, активный проект, честная ошибка (без имитации). */
  const [projects, setProjects] = useState<ProjectMeta[] | null>(null);
  const [activeProjectId, setActiveProjectId] = useState<string | null>(null);
  const [projectsError, setProjectsError] = useState<string | null>(null);
  const [projectsBusy, setProjectsBusy] = useState(false);

  useEffect(() => {
    saveSessions(storage, sessions);
  }, [sessions]);

  /** Проверка существующей cookie-сессии при загрузке (GET /auth/me). */
  useEffect(() => {
    if (!isBrowser) return;
    let stopped = false;
    void (async () => {
      const me = await fetchMe();
      if (stopped) return;
      if (me.ok) {
        setAuthUser(me.user);
        setAuthState('authenticated');
        setSessionValid(true);
      } else if (me.code !== 'UNAUTHENTICATED') {
        // Сервер недоступен/мусор — остаёмся на форме входа с причиной (App не падает).
        setAuthMessage(authErrorText(me.code));
      }
    })();
    return () => {
      stopped = true;
    };
  }, [isBrowser]);

  /** Реестр проектов (W22-003): загрузка после входа; отказ — честная ошибка, холст на defaultGraph. */
  useEffect(() => {
    if (!isBrowser || gateDecision(authState, sessionValid) !== 'show-app') return;
    let stopped = false;
    void (async () => {
      const res = await listProjects(PROJECTS_URL);
      if (stopped) return;
      if (res.ok) {
        setProjects(res.value);
        setActiveProjectId((cur) => cur ?? res.value[0]?.projectId ?? null);
        setProjectsError(null);
      } else {
        setProjects(null);
        setProjectsError(res.reason === 'unauthenticated'
          ? 'реестр проектов: нет сессии'
          : 'реестр проектов недоступен — холст на графе по умолчанию');
      }
    })();
    return () => {
      stopped = true;
    };
  }, [isBrowser, authState, sessionValid]);

  /** Граф активного проекта (W22-003): смена проекта перезагружает холст; отказ/мусор — defaultGraph. */
  useEffect(() => {
    if (!isBrowser || activeProjectId === null) return;
    let stopped = false;
    void (async () => {
      const res = await fetchProjectGraph(activeProjectId, PROJECTS_URL);
      if (stopped) return;
      if (!res.ok) {
        setProjectsError(`граф проекта «${activeProjectId}» недоступен — холст на графе по умолчанию`);
        return;
      }
      try {
        setGraph(loadGraph(res.value)); // клиентская перепроверка схемой machine-graph-v1
        setSelected(null);
        setProjectsError(null);
      } catch (e) {
        setProjectsError(`граф проекта «${activeProjectId}» отклонён схемой: ${String(e)}`);
      }
    })();
    return () => {
      stopped = true;
    };
  }, [isBrowser, activeProjectId]);

  /** Живой фид (W17-003; W22-003: фильтр по активному проекту): сбой не роняет App (feed → off). */
  useEffect(() => {
    if (!isBrowser) return;
    let stopped = false;
    const url = activeProjectId
      ? `${FEED_URL}?projectId=${encodeURIComponent(activeProjectId)}`
      : FEED_URL;
    const tick = async () => {
      const result = await pollFeed(url);
      if (!stopped) setFeed(result);
    };
    void tick();
    const timer = setInterval(() => void tick(), FEED_POLL_MS);
    return () => {
      stopped = true;
      clearInterval(timer);
    };
  }, [isBrowser, activeProjectId]);

  /** Создание проекта (W22-003): успех → список + активация; отказ — честная причина. */
  const createProjectByName = async (name: string): Promise<void> => {
    setProjectsBusy(true);
    try {
      const res = await createProject(name, PROJECTS_URL);
      if (res.ok) {
        setProjects((prev) => [...(prev ?? []), res.value]);
        setActiveProjectId(res.value.projectId);
        setProjectsError(null);
      } else {
        setProjectsError(res.reason === 'invalid'
          ? 'создание проекта отклонено сервером (пустое имя или граф вне схемы)'
          : `создание проекта не удалось: ${res.reason}`);
      }
    } finally {
      setProjectsBusy(false);
    }
  };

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

  /**
   * Вход/регистрация (W18-003): после успеха сессия ПРОВЕРЯЕТСЯ через
   * GET /auth/me (клиент не граница безопасности); любой отказ —
   * детерминированный текст authErrorText, форма входа сохраняется.
   */
  const submitAuth = async (mode: 'login' | 'register', c: Credentials): Promise<void> => {
    setAuthBusy(true);
    setAuthMessage(null);
    try {
      const res = mode === 'login' ? await authLogin(c.email, c.password) : await authRegister(c.email, c.password);
      if (!res.ok) {
        setAuthState('anonymous');
        setSessionValid(false);
        setAuthMessage(authErrorText(res.code, res.fields));
        return;
      }
      const me = await fetchMe();
      if (me.ok) {
        setAuthUser(me.user);
        setAuthState('authenticated');
        setSessionValid(true);
      } else {
        setAuthState('anonymous');
        setSessionValid(false);
        setAuthMessage(authErrorText(me.ok ? 'UNAUTHENTICATED' : me.code));
      }
    } finally {
      setAuthBusy(false);
    }
  };

  /** Выход: идемпотентный серверный + локальный сброс; сеть недоступна — честное сообщение. */
  const doLogout = async (): Promise<void> => {
    setAuthBusy(true);
    try {
      const res = await authLogout();
      setAuthState('anonymous');
      setSessionValid(false);
      setAuthUser(null);
      setAuthMessage(res.ok ? null : 'Сервер недоступен — локальный выход выполнен; серверная сессия истечёт по TTL');
    } finally {
      setAuthBusy(false);
    }
  };

  const decision = gateDecision(authState, sessionValid);
  if (decision !== 'show-app') {
    return (
      <AuthGate
        state={authState}
        sessionValid={sessionValid}
        busy={authBusy}
        message={authMessage}
        onLogin={(c) => void submitAuth('login', c)}
        onRegister={(c) => void submitAuth('register', c)}
      />
    );
  }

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
        <p style={{ color: '#8C8C8C', fontSize: 12, margin: '0 0 8px', display: 'flex', alignItems: 'center', gap: 8 }}>
          <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }} title={authUser?.email ?? ''}>
            {authUser?.email ?? 'сессия'}
          </span>
          <button
            type="button"
            disabled={authBusy}
            onClick={() => void doLogout()}
            style={{ background: '#3A3A3A', color: '#F7F5F0', border: '1px solid #8C8C8C', padding: '2px 8px', cursor: authBusy ? 'wait' : 'pointer', fontSize: 12 }}
          >
            Выйти
          </button>
        </p>
        <div style={{ margin: '0 0 10px' }}>
          <ProjectSwitcher
            projects={projects}
            activeId={activeProjectId}
            error={projectsError}
            busy={projectsBusy}
            onSelect={setActiveProjectId}
            onCreate={(name) => void createProjectByName(name)}
          />
        </div>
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
