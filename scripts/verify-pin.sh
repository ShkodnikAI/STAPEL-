#!/usr/bin/env bash
# Вспомогательный прогон перехода на релизный пин Metalogos (runbook шаг 5).
# Запуск: bash scripts/verify-pin.sh [MLOG_BIN]
set -uo pipefail
cd "$(dirname "$0")/.."
export MLOG_BIN="${1:-$(cd .. && pwd)/mlog-dist/mlog-linux-x86_64}"
echo "MLOG_BIN=$MLOG_BIN"
"$MLOG_BIN" --version 2>/dev/null | head -1

for p in orchestrator client workers/design-worker workers/gtm-worker workers/autopsy-worker workers/docs-worker local-companion; do
  echo "### npm ci $p"
  (cd "$p" && npm ci --silent --no-audit --no-fund >/dev/null 2>&1 && echo "install OK" || echo "install FAILED")
done

run() { echo "### $*"; "$@" 2>&1 | tail -6; echo "   rc=${PIPESTATUS[0]}"; }

run npm --prefix orchestrator test
run npm --prefix client test
run npm --prefix workers/design-worker test
run npm --prefix workers/gtm-worker test
run npm --prefix workers/autopsy-worker test
run npm --prefix workers/docs-worker test
run npm --prefix local-companion test
run env -C orchestrator node_modules/.bin/tsc --noEmit
run env -C client node_modules/.bin/tsc --noEmit
run npm --prefix client run build
run orchestrator/node_modules/.bin/tsx orchestrator/src/gate-runner/runner.ts
echo "### done"
