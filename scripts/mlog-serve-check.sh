#!/usr/bin/env bash
# MX-004 / W18-006: живой HTTP-прогон `mlog serve` с session_auth (v0.42.0).
# Поднимает сервер на временной программе (session_auth: "true", middleware
# [csrf, session, rate_limit] — форма контракт-теста Metalogos
# naryad_1064_session_auth.rs) и прогоняет матрицу /_auth/register|login|logout
# + доступ без сессии. Без curl (в песочнице его нет): HTTP — node fetch.
# Использование: MLOG_BIN=/path/to/mlog bash scripts/mlog-serve-check.sh [PORT]
# Выход: 0 — вся матрица совпала с эталоном REFERENCE/№1064; 1 — расхождение
# или сервер не поднялся (fail-loud, без имитации). Отчёт: docs/research/mlog-serve-session-auth.md
set -euo pipefail

BIN="${MLOG_BIN:?MLOG_BIN не задан — сначала bash scripts/fetch-mlog.sh (intake W16-001, SHA256)}"
PORT="${1:-${MLOG_CHECK_PORT:-8090}}"
HOST="127.0.0.1"
WORK="$(mktemp -d /tmp/mlog-serve-check.XXXXXX)"
SERVE_PID=""

cleanup() {
  if [ -n "$SERVE_PID" ] && kill -0 "$SERVE_PID" 2>/dev/null; then kill "$SERVE_PID" 2>/dev/null || true; wait "$SERVE_PID" 2>/dev/null || true; fi
  rm -rf "$WORK"
}
trap cleanup EXIT

cat > "$WORK/probe.mlog" <<MLOG
mlogserver {
  port: $PORT
  session_auth: "true"
  middleware: [csrf, session, rate_limit]
  route "/public" method=GET {
    return "public-area"
  }
  route "/admin-only" method=GET requires=[admin] {
    return "secret-area"
  }
}
MLOG

echo "== mlog serve: старт ($BIN, порт $PORT, программа $WORK/probe.mlog)"
"$BIN" serve "$WORK/probe.mlog" > "$WORK/serve.log" 2>&1 &
SERVE_PID=$!

# Подъём: встроенный GET /health (node fetch — curl в песочнице нет; `mlog health`
# трактует аргумент как точный URL и для голой базы даёт 404 — не используем),
# до 30 попыток × 1 с.
up=""
for _ in $(seq 1 30); do
  if ! kill -0 "$SERVE_PID" 2>/dev/null; then break; fi
  if node -e "fetch('http://$HOST:$PORT/health').then((r) => process.exit(r.status === 200 ? 0 : 1)).catch(() => process.exit(1))" >/dev/null 2>&1; then up="1"; break; fi
  sleep 1
done
if [ -z "$up" ]; then
  echo "== ПРОВАЛ: сервер не поднялся за 30 с. Лог serve:"
  tail -20 "$WORK/serve.log" || true
  exit 1
fi
echo "== сервер поднят (health 200). Матрица запросов:"

set +e
BASE="http://$HOST:$PORT" node - <<'NODE'
const base = process.env.BASE;
const results = [];
let failures = 0;

const check = (name, ok, detail) => {
  results.push(`${ok ? 'OK  ' : 'FAIL'} ${name}${detail ? ` — ${detail}` : ''}`);
  if (!ok) failures += 1;
};

const cookiesOf = (res) => res.headers.getSetCookie?.() ?? [];
const csrfOf = (res) => {
  for (const c of cookiesOf(res)) {
    if (c.startsWith('_mlog_csrf=')) return c.split(';')[0].slice('_mlog_csrf='.length);
  }
  return null;
};
const sessionOf = (res) => {
  for (const c of cookiesOf(res)) {
    if (c.startsWith('_mlog_session=')) return c;
  }
  return null;
};
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const main = async () => {
  // 1. GET /public без cookie: 200 + выдача CSRF-пары №125 (cookie = токен).
  let res = await fetch(`${base}/public`);
  let token0 = csrfOf(res);
  check('GET /public без сессии → 200 "public-area"', res.status === 200 && (await res.text()) === 'public-area', `факт: ${res.status}`);
  check('GET выдаёт _mlog_csrf (JS-readable, без HttpOnly)', token0 !== null, token0 ? `токен ${token0.slice(0, 8)}…` : 'cookie не выдан');

  // 2. Защищённый роут без сессии → 401.
  res = await fetch(`${base}/admin-only`);
  check('GET /admin-only (requires=[admin]) без сессии → 401', res.status === 401, `факт: ${res.status}`);

  // 3/4. Мутирующие POST без CSRF-пары → 403 (№125 double-submit).
  res = await fetch(`${base}/_auth/login`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ username: 'x', password: 'yyyyyyyy' }) });
  check('POST /_auth/login без CSRF-пары → 403', res.status === 403, `факт: ${res.status}`);
  await sleep(50);
  res = await fetch(`${base}/_auth/register`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ username: 'nope', password: 'yyyyyyyy' }) });
  check('POST /_auth/register без CSRF-пары → 403', res.status === 403, `факт: ${res.status}`);

  const authPost = async (path, body, extraCookie) => {
    await sleep(50);
    return fetch(`${base}${path}`, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        'x-csrf-token': token0,
        cookie: `_mlog_csrf=${token0}${extraCookie ? `; ${extraCookie}` : ''}`,
      },
      body: JSON.stringify(body),
    });
  };

  // 5. Регистрация с ролями → 201.
  res = await authPost('/_auth/register', { username: 'stapel.probe', password: 'probe-pass-123', roles: ['admin'] });
  check('POST /_auth/register (CSRF-пара, roles=[admin]) → 201', res.status === 201, `факт: ${res.status}`);

  // 6. Дубль имени → 409.
  res = await authPost('/_auth/register', { username: 'stapel.probe', password: 'probe-pass-123' });
  check('POST /_auth/register дубль → 409', res.status === 409, `факт: ${res.status}`);

  // 7. Неверный пароль и неизвестный пользователь — ОДИНАКОВЫЕ 401 (без перечисления пользователей).
  res = await authPost('/_auth/login', { username: 'stapel.probe', password: 'totally-wrong' });
  const wrongPw = { status: res.status, body: await res.text() };
  res = await authPost('/_auth/login', { username: 'no-such-user', password: 'probe-pass-123' });
  const unknownUser = { status: res.status, body: await res.text() };
  check('login: неверный пароль → 401', wrongPw.status === 401, `факт: ${wrongPw.status}`);
  check('login: неизвестный пользователь → 401, тело идентично (нет перечисления)', unknownUser.status === 401 && unknownUser.body === wrongPw.body, `тела ${unknownUser.body === wrongPw.body ? 'идентичны' : 'РАЗЛИЧАЮТСЯ'}`);

  // 8. Вход → 200 + _mlog_session (HttpOnly; Secure; SameSite=Strict).
  res = await authPost('/_auth/login', { username: 'stapel.probe', password: 'probe-pass-123' });
  const sessionCookie = sessionOf(res);
  check('POST /_auth/login верный пароль → 200', res.status === 200, `факт: ${res.status}`);
  check('login выдаёт _mlog_session c HttpOnly + SameSite=Strict + Secure',
    sessionCookie !== null && sessionCookie.includes('HttpOnly') && sessionCookie.includes('SameSite=Strict') && sessionCookie.includes('Secure'),
    sessionCookie ? sessionCookie.replace(/_mlog_session=[^;]+/, '_mlog_session=…') : 'cookie не выдан');

  const sessionPair = sessionCookie ? sessionCookie.split(';')[0] : '';

  // 9. Сессия несёт роль: /admin-only → 200.
  await sleep(50);
  res = await fetch(`${base}/admin-only`, { headers: { cookie: sessionPair } });
  check('GET /admin-only с сессией (roles=[admin]) → 200 "secret-area"', res.status === 200 && (await res.text()) === 'secret-area', `факт: ${res.status}`);

  // 10. CSRF-токен, связанный с сессией (№262): GET с сессией выдаёт новую пару.
  await sleep(50);
  res = await fetch(`${base}/public`, { headers: { cookie: sessionPair } });
  const boundToken = csrfOf(res);
  check('GET с сессией выдаёт session-bound _mlog_csrf', boundToken !== null && boundToken !== token0, boundToken ? `токен ${boundToken.slice(0, 8)}…` : 'cookie не выдан');

  // 11. Logout с НЕсвязанным токеном → 403 (binding mismatch №262).
  await sleep(50);
  res = await fetch(`${base}/_auth/logout`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'x-csrf-token': token0, cookie: `${sessionPair}; _mlog_csrf=${token0}` },
    body: '{}',
  });
  check('POST /_auth/logout с несвязанным CSRF-токеном → 403', res.status === 403, `факт: ${res.status}`);

  // 12. Logout со связанной парой → 200 + очистка cookie (Max-Age=0).
  await sleep(50);
  res = await fetch(`${base}/_auth/logout`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'x-csrf-token': boundToken, cookie: `${sessionPair}; _mlog_csrf=${boundToken}` },
    body: '{}',
  });
  const cleared = cookiesOf(res).some((c) => c.startsWith('_mlog_session=') && /Max-Age=0/i.test(c));
  check('POST /_auth/logout (session-bound пара) → 200 + Max-Age=0', res.status === 200 && cleared, `факт: ${res.status}, очистка cookie: ${cleared}`);

  // 13. Та же сессия мертва серверно: /admin-only → 401.
  await sleep(50);
  res = await fetch(`${base}/admin-only`, { headers: { cookie: sessionPair } });
  check('GET /admin-only тем же cookie после logout → 401 (сессия убита серверно)', res.status === 401, `факт: ${res.status}`);

  console.log(results.join('\n'));
  console.log(`== итог: ${results.length - failures}/${results.length} совпало с эталоном`);
  process.exit(failures === 0 ? 0 : 1);
};

main().catch((e) => { console.error('ПРОВАЛ скрипта-зонда:', e); process.exit(1); });
NODE
rc=$?
echo "== лог serve (хвост):"
tail -5 "$WORK/serve.log" || true
exit "$rc"
