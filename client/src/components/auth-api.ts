/**
 * auth-api (L1, W18-003): fetch-обёртки HTTP-роутов auth (W17-001):
 * POST /auth/register|login|logout, GET /auth/me. Cookie HttpOnly — браузер
 * хранит его сам (credentials: 'include'); JS пароль и sid не сохраняет
 * (ни в памяти между вызовами, ни в localStorage — клиент не граница
 * безопасности, сервер перепроверяет сессию на каждый запрос).
 * Транспорт инъектируется (в App — fetch, в тестах — fake), как в feed.ts.
 * Fail-closed: сервер недоступен → UNREACHABLE, мусор в ответе →
 * INVALID_RESPONSE; коды ответов W17-001 отображаются детерминированно:
 * 400 INVALID_INPUT (+fields), 409 DUPLICATE_REGISTRATION,
 * 401 INVALID_CREDENTIALS / UNAUTHENTICATED. Прочие статусы (413/404/405/500)
 * и несовпадение формы тела → INVALID_RESPONSE (неожиданный ответ).
 * Базовый URL — VITE_AUTH_URL, по умолчанию относительный '/auth'
 * (reverse-proxy/gateway в продакшне; dev-proxy vite — вне границ наряда).
 */

export interface AuthUser {
  id: string;
  email: string;
}

/** Коды отказов — детерминированное отображение ответов сервера (W17-001). */
export type AuthErrorCode =
  | 'INVALID_INPUT'
  | 'DUPLICATE_REGISTRATION'
  | 'INVALID_CREDENTIALS'
  | 'UNAUTHENTICATED'
  | 'UNREACHABLE'
  | 'INVALID_RESPONSE';

export type AuthResult =
  | { ok: true; user: AuthUser }
  | { ok: false; code: AuthErrorCode; fields?: string[] };

export type LogoutResult = { ok: true } | { ok: false; code: 'UNREACHABLE' | 'INVALID_RESPONSE' };

/** Минимальный структурный контракт транспорта (совместим с fetch). */
export interface AuthResponse {
  ok: boolean;
  status: number;
  json(): Promise<unknown>;
}

export interface AuthRequestInit {
  method: 'GET' | 'POST';
  body?: string;
  headers?: Record<string, string>;
  credentials: 'include';
}

export type AuthFetcher = (url: string, init: AuthRequestInit) => Promise<AuthResponse>;

/** Дефолтный транспорт: браузерный fetch с cookie (HttpOnly — сам браузер). */
export const authFetch: AuthFetcher = (url, init) =>
  fetch(url, {
    method: init.method,
    body: init.body,
    headers: init.headers,
    credentials: init.credentials,
  }) as unknown as Promise<AuthResponse>;

export const DEFAULT_AUTH_BASE = '/auth';

/** Базовый URL роутов auth: VITE_AUTH_URL (дефолт '/auth' — относительный). */
export function authBase(): string {
  const env = (import.meta as { env?: Record<string, string | undefined> }).env;
  return env?.VITE_AUTH_URL ?? DEFAULT_AUTH_BASE;
}

function isUserShape(v: unknown): v is AuthUser {
  return (
    typeof v === 'object' &&
    v !== null &&
    typeof (v as AuthUser).id === 'string' &&
    typeof (v as AuthUser).email === 'string'
  );
}

/**
 * Разбор тела ошибки сервера: { error, fields? } (контракт W17-001).
 * unknownStatus — код по умолчанию, если тело не читается/не совпало.
 */
function mapErrorBody(raw: unknown, status: number, fallback: AuthErrorCode): { code: AuthErrorCode; fields?: string[] } {
  if (typeof raw === 'object' && raw !== null) {
    const err = (raw as Record<string, unknown>).error;
    const fields = (raw as Record<string, unknown>).fields;
    if (err === 'INVALID_INPUT') {
      return { code: 'INVALID_INPUT', fields: Array.isArray(fields) ? fields.map(String) : [] };
    }
    if (err === 'DUPLICATE_REGISTRATION') return { code: 'DUPLICATE_REGISTRATION' };
    if (err === 'INVALID_CREDENTIALS') return { code: 'INVALID_CREDENTIALS' };
    if (err === 'UNAUTHENTICATED') return { code: 'UNAUTHENTICATED' };
  }
  if (status === 401) return { code: fallback === 'INVALID_CREDENTIALS' ? 'INVALID_CREDENTIALS' : 'UNAUTHENTICATED' };
  return { code: 'INVALID_RESPONSE' };
}

async function callAuth(
  path: '/register' | '/login' | '/me',
  init: { method: 'GET' | 'POST'; body?: unknown },
  fetcher: AuthFetcher,
  base: string,
  unauthorizedAs: AuthErrorCode,
): Promise<AuthResult> {
  let res: AuthResponse;
  try {
    res = await fetcher(base + path, {
      method: init.method,
      body: init.body === undefined ? undefined : JSON.stringify(init.body),
      headers: init.body === undefined ? undefined : { 'content-type': 'application/json' },
      credentials: 'include',
    });
  } catch {
    return { ok: false, code: 'UNREACHABLE' };
  }
  let raw: unknown = null;
  let parsed = false;
  try {
    raw = await res.json();
    parsed = true;
  } catch {
    parsed = false;
  }
  if (res.status === 200 || res.status === 201) {
    return isUserShape(raw) ? { ok: true, user: raw } : { ok: false, code: 'INVALID_RESPONSE' };
  }
  if (!parsed) return { ok: false, code: res.status === 401 ? unauthorizedAs : 'INVALID_RESPONSE' };
  return { ok: false, ...mapErrorBody(raw, res.status, unauthorizedAs) };
}

/** POST /auth/register: 201 + user | 400 INVALID_INPUT | 409 DUPLICATE_REGISTRATION. */
export function register(email: string, password: string, fetcher: AuthFetcher = authFetch, base: string = authBase()): Promise<AuthResult> {
  return callAuth('/register', { method: 'POST', body: { email, password } }, fetcher, base, 'UNAUTHENTICATED');
}

/** POST /auth/login: 200 + user | 401 INVALID_CREDENTIALS | 400 INVALID_INPUT. */
export function login(email: string, password: string, fetcher: AuthFetcher = authFetch, base: string = authBase()): Promise<AuthResult> {
  return callAuth('/login', { method: 'POST', body: { email, password } }, fetcher, base, 'INVALID_CREDENTIALS');
}

/** GET /auth/me: 200 + user | 401 UNAUTHENTICATED — проверка сессии после логина. */
export function fetchMe(fetcher: AuthFetcher = authFetch, base: string = authBase()): Promise<AuthResult> {
  return callAuth('/me', { method: 'GET' }, fetcher, base, 'UNAUTHENTICATED');
}

/** POST /auth/logout: идемпотентный 200; сеть/мусор → детерминированный отказ. */
export async function logout(fetcher: AuthFetcher = authFetch, base: string = authBase()): Promise<LogoutResult> {
  let res: AuthResponse;
  try {
    res = await fetcher(base + '/logout', { method: 'POST', credentials: 'include' });
  } catch {
    return { ok: false, code: 'UNREACHABLE' };
  }
  if (res.status !== 200) return { ok: false, code: 'INVALID_RESPONSE' };
  let raw: unknown;
  try {
    raw = await res.json();
  } catch {
    return { ok: false, code: 'INVALID_RESPONSE' };
  }
  return typeof raw === 'object' && raw !== null && (raw as Record<string, unknown>).ok === true
    ? { ok: true }
    : { ok: false, code: 'INVALID_RESPONSE' };
}
