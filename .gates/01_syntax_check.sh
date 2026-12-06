#!/usr/bin/env bash
# Гейт 01: синтаксис. Без аргументов — все JSON репозитория; с аргументами —
# только переданные файлы (target_files наряда). Ошибки — в stderr (возврат агенту).
set -euo pipefail
cd "$(dirname "$0")/.."
python3 - "$@" <<'PY'
import json, sys, pathlib
args = sys.argv[1:]
if args:
    paths = [pathlib.Path(a) for a in args]
else:
    paths = [p for p in pathlib.Path('.').rglob('*.json')
             if not any(s in p.parts for s in ('.git', 'node_modules'))]
bad = []
for p in paths:
    try:
        json.loads(p.read_text(encoding='utf-8'))
    except Exception as e:
        bad.append(f'{p}: {e}')
print(f'01_syntax_check: JSON checked={len(paths)} broken={len(bad)}')
for b in bad:
    print(b, file=sys.stderr)
sys.exit(1 if bad else 0)
PY
for f in .gates/*.sh; do bash -n "$f"; done
echo "01_syntax_check: OK"
