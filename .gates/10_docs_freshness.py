#!/usr/bin/env python3
"""10_docs_freshness (ТЗ 2.1: WARNING -> BLOCKING в профиле Продакшн):
каждый публичный export из кода упомянут в docs/API.md. Missing -> exit 1."""
import pathlib
import re
import sys

root = pathlib.Path(__file__).resolve().parent.parent
api = root / 'docs' / 'API.md'
if not api.exists():
    print('10_docs_freshness: docs/API.md отсутствует')
    sys.exit(1)
api_text = api.read_text(encoding='utf-8')
src_roots = [root / 'orchestrator' / 'src', root / 'client' / 'src', root / 'local-companion' / 'src']
src_roots += sorted((root / 'workers').glob('*/src'))
pat = re.compile(r'^export\s+(?:async\s+)?(?:function|class|const|interface|type|enum)\s+([A-Za-z0-9_]+)', re.M)
missing = []
checked = 0
for sr in src_roots:
    if not sr.exists():
        continue
    for f in sorted(sr.rglob('*.ts')):
        if f.name.endswith('.test.ts'):
            continue
        for m in pat.finditer(f.read_text(encoding='utf-8')):
            checked += 1
            if m.group(1) not in api_text:
                missing.append(f'{f.relative_to(root)}: {m.group(1)}')
print(f'10_docs_freshness: checked={checked} missing={len(missing)}')
for m in missing:
    print('  MISSING', m)
sys.exit(1 if missing else 0)
