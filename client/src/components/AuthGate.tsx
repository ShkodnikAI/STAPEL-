/**
 * AuthGate (L1, скелет M1 + рендер W18-003): контракты и чистая логика гейта
 * аутентификации + JSX-рендер по gateDecision (show-login / show-app /
 * show-locked). Runtime-зависимостей нет (react — существующая зависимость
 * клиента). Сервер перепроверяет сессию независимо (ТЗ: клиент — не граница
 * безопасности). Форма логина/регистрации вызывает HTTP-роуты W17-001 через
 * auth-api.ts (транспорт инъектируется); пароль не сохраняется в localStorage.
 */
import { useState } from 'react';
import type { FormEvent, ReactElement, ReactNode } from 'react';
import type { AuthErrorCode } from './auth-api.ts';

export type AuthState = 'anonymous' | 'authenticated' | 'locked';

export interface Credentials {
  email: string;
  password: string;
}

export const AUTH_COOKIE = 'stapel_sid';

export function validateCredentials(c: Credentials): string[] {
  const errors: string[] = [];
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(c.email)) errors.push('email: неверный формат');
  if (c.password.length < 8) errors.push('password: минимум 8 символов');
  return errors;
}

export function gateDecision(state: AuthState, sessionValid: boolean): 'show-login' | 'show-app' | 'show-locked' {
  if (state === 'locked') return 'show-locked';
  if (state === 'authenticated' && sessionValid) return 'show-app';
  return 'show-login';
}

/** Контракт компонента для M2: рендер выбирается по gateDecision, данные — с сервера. */
export interface AuthGateProps {
  state: AuthState;
  sessionValid: boolean;
  children?: ReactNode;
}

/** Обработчики формы (W18-003): контейнер (App) владеет состоянием и auth-api. */
export interface AuthGateFormProps extends AuthGateProps {
  onLogin(c: Credentials): void | Promise<void>;
  onRegister(c: Credentials): void | Promise<void>;
  /** Запрос в полёте — кнопки блокируются. */
  busy?: boolean;
  /** Детерминированный текст отказа сервера/сети (authErrorText) или null. */
  message?: string | null;
}

/** Палитра DESIGN_SPECS: graphite/paper/steel/brass. */
const palette = {
  graphite: '#1A1A1A',
  paper: '#F7F5F0',
  steel: '#8C8C8C',
  brass: '#D3A444',
} as const;

/**
 * Рендер гейта: show-app → children; show-locked → панель блокировки;
 * show-login → форма (клиентская валидация validateCredentials до отправки,
 * серверные отказы показывает message из контейнера). Чистая логика выбора —
 * gateDecision (тестируется без DOM).
 */
export function AuthGate(props: AuthGateFormProps): ReactElement {
  const { state, sessionValid, children, onLogin, onRegister, busy = false, message = null } = props;
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fieldErrors, setFieldErrors] = useState<string[]>([]);
  const decision = gateDecision(state, sessionValid);

  if (decision === 'show-app') return <>{children}</>;

  if (decision === 'show-locked') {
    return (
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100vh', background: palette.graphite, color: palette.paper, fontFamily: 'Inter, system-ui, sans-serif' }}>
        <div style={{ border: `1px solid ${palette.steel}`, padding: 24, maxWidth: 420 }}>
          <h2 style={{ letterSpacing: 3, margin: '0 0 8px', color: palette.brass }}>STAPEL</h2>
          <p style={{ color: palette.paper }}>Сессия заблокирована.</p>
          {message ? <p style={{ color: palette.steel, fontSize: 13 }}>{message}</p> : null}
        </div>
      </div>
    );
  }

  const submit = (mode: 'login' | 'register') => (e: FormEvent) => {
    e.preventDefault();
    const errors = validateCredentials({ email, password });
    setFieldErrors(errors);
    if (errors.length > 0 || busy) return;
    void (mode === 'login' ? onLogin({ email, password }) : onRegister({ email, password }));
  };

  const inputStyle = {
    background: palette.graphite,
    color: palette.paper,
    border: `1px solid ${palette.steel}`,
    padding: '8px 10px',
    width: '100%',
    boxSizing: 'border-box' as const,
    fontFamily: 'inherit',
  };
  const buttonBase = { padding: '8px 12px', fontWeight: 700, cursor: busy ? 'wait' : 'pointer', border: 0, fontFamily: 'inherit' };

  return (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100vh', background: palette.graphite, color: palette.paper, fontFamily: 'Inter, system-ui, sans-serif' }}>
      <form onSubmit={submit('login')} style={{ border: `1px solid ${palette.steel}`, padding: 24, width: 320 }}>
        <h2 style={{ letterSpacing: 3, margin: '0 0 4px', color: palette.brass }}>STAPEL</h2>
        <p style={{ color: palette.steel, fontSize: 12, marginTop: 0 }}>фабрика софта · вход</p>
        <label style={{ display: 'block', fontSize: 12, color: palette.steel, marginBottom: 4 }} htmlFor="auth-email">
          Email
        </label>
        <input
          id="auth-email"
          type="email"
          autoComplete="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          style={{ ...inputStyle, marginBottom: 12 }}
        />
        <label style={{ display: 'block', fontSize: 12, color: palette.steel, marginBottom: 4 }} htmlFor="auth-password">
          Пароль
        </label>
        <input
          id="auth-password"
          type="password"
          autoComplete="current-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          style={{ ...inputStyle, marginBottom: 12 }}
        />
        {fieldErrors.length > 0 ? (
          <ul style={{ color: palette.brass, fontSize: 12, margin: '0 0 12px', paddingLeft: 18 }}>
            {fieldErrors.map((err) => (
              <li key={err}>{err}</li>
            ))}
          </ul>
        ) : null}
        {message ? (
          <p role="alert" style={{ color: palette.brass, fontSize: 13, margin: '0 0 12px' }}>
            {message}
          </p>
        ) : null}
        <button type="submit" disabled={busy} style={{ ...buttonBase, background: palette.brass, color: palette.graphite, width: '100%' }}>
          Войти
        </button>
        <button type="button" disabled={busy} onClick={submit('register')} style={{ ...buttonBase, background: palette.steel, color: palette.graphite, width: '100%', marginTop: 8 }}>
          Зарегистрироваться
        </button>
      </form>
    </div>
  );
}

/**
 * Детерминированный текст отказа по коду auth-api (W17-001 коды ответов):
 * одинаковый код → одинаковый текст (тестируется без DOM).
 */
export function authErrorText(code: AuthErrorCode, fields?: string[]): string {
  switch (code) {
    case 'INVALID_INPUT':
      return fields && fields.length > 0 ? `Проверьте поля: ${fields.join('; ')}` : 'Проверьте поля';
    case 'DUPLICATE_REGISTRATION':
      return 'Email уже зарегистрирован — войдите';
    case 'INVALID_CREDENTIALS':
      return 'Неверный email или пароль';
    case 'UNAUTHENTICATED':
      return 'Сессия недействительна — войдите снова';
    case 'UNREACHABLE':
      return 'Сервер недоступен — попробуйте позже';
    case 'INVALID_RESPONSE':
      return 'Некорректный ответ сервера';
    default: {
      const exhaustive: never = code;
      return exhaustive;
    }
  }
}

