#!/usr/bin/env python3
"""06_docs_claims (BLOCKING, ТЗ 2.1): каждое claims[].evidence существует в дереве.
Источник заявлений: docs/claims.json (артефакт Tech Writer). Без заглушек."""
import json
import pathlib
import sys

root = pathlib.Path(__file__).resolve().parent.parent
claims_file = root / 'docs' / 'claims.json'
missing = []
checked = 0
if claims_file.exists():
    data = json.loads(claims_file.read_text(encoding='utf-8'))
    for c in data.get('claims', []):
        ev = c.get('evidence', '')
        checked += 1
        target = root / ev.split('#')[0]
        if not ev or not target.exists():
            missing.append(f"claims.json: {c.get('claim', '?')} -> {ev}")
else:
    print('06_docs_claims: docs/claims.json отсутствует — заявлений нет (checked=0)')
    sys.exit(0)
print(f'06_docs_claims: checked={checked} missing={len(missing)}')
for m in missing:
    print('  MISSING', m)
sys.exit(1 if missing else 0)
