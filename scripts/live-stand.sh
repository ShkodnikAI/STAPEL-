#!/usr/bin/env bash
# Живой стенд для превью владельца (W21 recon): auth 8783 + фид 8784 +
# design-worker 8781 (с MLOG_BIN 0.43.0) + клиент vite 5173 (proxy /auth, /api).
# Данные — .data/ (вне git). Все хосты 0.0.0.0 для preview-прокси.
set -uo pipefail
cd "$(dirname "$0")/.."
R="$(pwd)"
export MLOG_BIN="${MLOG_BIN:-$R/../mlog-dist/mlog-linux-x86_64}"
export STAPEL_AUTH_DIR="$R/orchestrator/.data/auth"
export STAPEL_FEED_DIR="$R/orchestrator/.data/sessions"
export STAPEL_PROJECTS_DIR="$R/orchestrator/.data/projects"
mkdir -p "$STAPEL_AUTH_DIR" "$STAPEL_FEED_DIR" "$STAPEL_PROJECTS_DIR"

PORT=8783 HOST=0.0.0.0 orchestrator/node_modules/.bin/tsx orchestrator/src/auth/main.ts > /tmp/stand-auth.log 2>&1 &
PORT=8784 HOST=0.0.0.0 orchestrator/node_modules/.bin/tsx orchestrator/src/sessions/main.ts > /tmp/stand-feed.log 2>&1 &
PORT=8785 HOST=0.0.0.0 orchestrator/node_modules/.bin/tsx orchestrator/src/projects/main.ts > /tmp/stand-projects.log 2>&1 &
cd workers/design-worker && PORT=8781 HOST=0.0.0.0 node_modules/.bin/tsx src/main.ts > /tmp/stand-design.log 2>&1 &
cd "$R/workers/sandbox-worker" && PORT=8786 HOST=0.0.0.0 node_modules/.bin/tsx src/main.ts > /tmp/stand-sandbox.log 2>&1 &
cd "$R/client"
ORCH_SESSIONS_URL=http://127.0.0.1:8784 ORCH_AUTH_URL=http://127.0.0.1:8783 \
  node_modules/.bin/vite --port 5173 --host 0.0.0.0 > /tmp/stand-vite.log 2>&1 &
wait
