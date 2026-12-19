#!/usr/bin/env bash
# E2E «логин → свой фид» через vite dev-proxy (W19-008, limitations #28).
# Поднимает auth-сервис (8783), сервис фида (8784) с ОБЩИМ STAPEL_AUTH_DIR и
# vite dev (5193) с proxy /auth и /api; затем node-зонд идёт путём браузера:
# register на origin приложения → cookie stapel_sid → GET /api/sessions → 200
# свой фид; без cookie → 401. Все данные — во временном каталоге, вне git.
# Воспроизведение: bash scripts/e2e-login-feed.sh
set -euo pipefail
cd "$(dirname "$0")/.."

WORK=$(mktemp -d /tmp/stapel-e2e-login-feed.XXXXXX)
trap 'kill ${PID_AUTH:-} ${PID_FEED:-} ${PID_VITE:-} 2>/dev/null || true; rm -rf "$WORK"' EXIT

export STAPEL_AUTH_DIR="$WORK/auth"
export STAPEL_FEED_DIR="$WORK/feeds"
mkdir -p "$STAPEL_AUTH_DIR" "$STAPEL_FEED_DIR"

PORT=8783 HOST=127.0.0.1 orchestrator/node_modules/.bin/tsx orchestrator/src/auth/main.ts >"$WORK/auth.log" 2>&1 &
PID_AUTH=$!
PORT=8784 HOST=127.0.0.1 orchestrator/node_modules/.bin/tsx orchestrator/src/sessions/main.ts >"$WORK/feed.log" 2>&1 &
PID_FEED=$!
cd client
ORCH_SESSIONS_URL=http://127.0.0.1:8784 ORCH_AUTH_URL=http://127.0.0.1:8783 \
  node_modules/.bin/vite --port 5193 --host 127.0.0.1 --bypass-lock >"$WORK/vite.log" 2>&1 &
PID_VITE=$!
cd ..

node - <<'JS'
const base = 'http://127.0.0.1:5193';
const wait = async (url, ms = 30000) => {
  const t0 = Date.now();
  for (;;) {
    try { const r = await fetch(url); if (r.ok) return; } catch {}
    if (Date.now() - t0 > ms) throw new Error('timeout waiting ' + url);
    await new Promise((r) => setTimeout(r, 300));
  }
};
const main = async () => {
  await wait('http://127.0.0.1:8783/health');
  await wait('http://127.0.0.1:8784/health');
  await wait(base + '/');
  const results = [];
  const check = (name, actual, expected) => {
    const ok = actual === expected;
    results.push(`${ok ? 'PASS' : 'FAIL'} ${name}: ${actual} (ожидалось ${expected})`);
    if (!ok) process.exitCode = 1;
  };
  // 1. без cookie фид закрыт
  check('GET /api/sessions без cookie', (await fetch(base + '/api/sessions')).status, 401);
  // 2. register на origin приложения (proxy /auth) → cookie
  const reg = await fetch(base + '/auth/register', {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: 'e2e@stapel.local', password: 'password-e2e-001' }),
  });
  check('POST /auth/register через proxy', reg.status, 201);
  const cookie = (reg.headers.getSetCookie()[0] ?? '').split(';')[0];
  if (!cookie.startsWith('stapel_sid=')) { console.log('FAIL cookie stapel_sid не получен'); process.exitCode = 1; }
  // 3. свой фид открыт и пуст
  const f1 = await fetch(base + '/api/sessions', { headers: { Cookie: cookie } });
  check('GET /api/sessions с cookie', f1.status, 200);
  const snap1 = await f1.json();
  check('свой фид пуст после register', snap1.sessions.length, 0);
  // 4. своя сессия попадает в свой фид
  const post = await fetch(base + '/api/sessions', {
    method: 'POST', headers: { 'Content-Type': 'application/json', Cookie: cookie },
    body: JSON.stringify({ id: 'e2e-s1', title: 'E2E сессия', state: 'running' }),
  });
  check('POST /api/sessions с cookie', post.status, 200);
  const f2 = await fetch(base + '/api/sessions', { headers: { Cookie: cookie } });
  const snap2 = await f2.json();
  check('своя сессия в своём фиде', snap2.sessions.map((s) => s.id).join(','), 'e2e-s1');
  // 5. logout через proxy убивает сессию — фид снова 401
  const out = await fetch(base + '/auth/logout', { method: 'POST', headers: { Cookie: cookie } });
  check('POST /auth/logout через proxy', out.status, 200);
  check('GET /api/sessions после logout', (await fetch(base + '/api/sessions', { headers: { Cookie: cookie } })).status, 401);
  console.log(results.join('\n'));
  console.log(process.exitCode ? 'E2E LOGIN-FEED: FAIL' : 'E2E LOGIN-FEED: PASS');
};
main().catch((e) => { console.log('E2E LOGIN-FEED: ERROR ' + String(e)); process.exit(1); });
JS
