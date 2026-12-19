/**
 * AuthGate.test.ts (W18-003): рендер-ЛОГИКА гейта без DOM (в клиентском suite
 * нет jsdom — контракт M1: чистая логика тестируется напрямую): матрица
 * gateDecision, детерминированность authErrorText по кодам W17-001,
 * клиентская валидация validateCredentials, наличие JSX-компонента.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  gateDecision,
  validateCredentials,
  authErrorText,
  AuthGate,
  AUTH_COOKIE,
  type AuthState,
} from './AuthGate.tsx';
import type { AuthErrorCode } from './auth-api.ts';

test('gateDecision: полная матрица (state × sessionValid)', () => {
  const cases: Array<[AuthState, boolean, 'show-login' | 'show-app' | 'show-locked']> = [
    ['anonymous', false, 'show-login'],
    ['anonymous', true, 'show-login'],
    ['authenticated', true, 'show-app'],
    ['authenticated', false, 'show-login'],
    ['locked', true, 'show-locked'],
    ['locked', false, 'show-locked'],
  ];
  for (const [state, valid, expected] of cases) {
    assert.equal(gateDecision(state, valid), expected, `${state}/${valid}`);
  }
});

test('authErrorText: каждый код — непустой детерминированный текст', () => {
  const codes: AuthErrorCode[] = [
    'INVALID_INPUT',
    'DUPLICATE_REGISTRATION',
    'INVALID_CREDENTIALS',
    'UNAUTHENTICATED',
    'UNREACHABLE',
    'INVALID_RESPONSE',
  ];
  for (const code of codes) {
    const a = authErrorText(code);
    const b = authErrorText(code);
    assert.ok(a.length > 0, `${code}: текст непустой`);
    assert.equal(a, b, `${code}: детерминированность`);
  }
  // разные коды → разные тексты (сообщения не сливаются)
  const texts = codes.map((c) => authErrorText(c));
  assert.equal(new Set(texts).size, codes.length);
});

test('authErrorText: INVALID_INPUT включает поля сервера', () => {
  const text = authErrorText('INVALID_INPUT', ['email: неверный формат']);
  assert.ok(text.includes('email: неверный формат'));
  assert.equal(authErrorText('INVALID_INPUT', []), 'Проверьте поля');
  assert.equal(authErrorText('INVALID_INPUT'), 'Проверьте поля');
});

test('validateCredentials: валидные данные → []; ошибки детерминированы', () => {
  assert.deepStrictEqual(validateCredentials({ email: 'a@b.co', password: 'longpassword' }), []);
  assert.deepStrictEqual(validateCredentials({ email: 'не-email', password: 'longpassword' }), ['email: неверный формат']);
  assert.deepStrictEqual(validateCredentials({ email: 'a@b.co', password: 'коротк' }), ['password: минимум 8 символов']);
  assert.equal(validateCredentials({ email: 'x', password: 'y' }).length, 2);
});

test('контракты M1 сохранены: AUTH_COOKIE, AuthGate — компонент (function)', () => {
  assert.equal(AUTH_COOKIE, 'stapel_sid');
  assert.equal(typeof AuthGate, 'function');
});
