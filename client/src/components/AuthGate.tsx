/**
 * AuthGate (L1, скелет M1): контракты и чистая логика гейта аутентификации.
 * JSX-рендер подключается нарядом M2 (react); здесь runtime-зависимостей нет
 * (type-only импорт erased). Сервер перепроверяет сессию независимо (ТЗ: клиент — не граница безопасности).
 */
import type { ReactNode } from 'react';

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
