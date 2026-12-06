#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
python3 - <<'PY'
import json, sys, pathlib
bad = []
n = 0
for p in pathlib.Path('.').rglob('*.json'):
    if any(s in p.parts for s in ('.git', 'node_modules')):
        continue
    n += 1
    try:
        json.loads(p.read_text(encoding='utf-8'))
    except Exception as e:
        bad.append(f'{p}: {e}')
print(f'01_syntax_check: JSON checked={n} broken={len(bad)}')
for b in bad:
    print(b)
sys.exit(1 if bad else 0)
PY
for f in .gates/*.sh; do bash -n "$f"; done
echo "01_syntax_check: OK"
