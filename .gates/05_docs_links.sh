#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
python3 - <<'PY'
import re, sys, pathlib
bad = []
n = 0
for p in pathlib.Path('.').rglob('*.md'):
    if any(s in p.parts for s in ('.git', 'node_modules')):
        continue
    text = p.read_text(encoding='utf-8')
    for m in re.finditer(r'\[[^\]]*\]\(([^)]+)\)', text):
        link = m.group(1).split('#')[0].strip()
        if not link or link.startswith(('http://', 'https://', 'mailto:')):
            continue
        n += 1
        if not (p.parent / link).exists():
            bad.append(f'{p}: {link}')
print(f'05_docs_links: links checked={n} broken={len(bad)}')
for b in bad:
    print(b)
sys.exit(1 if bad else 0)
PY
