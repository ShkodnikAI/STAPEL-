#!/usr/bin/env python3
"""11_gtm_honesty (BLOCKING, M10): маркетинг не обгоняет инженерию.
marketing/landing.md и release_*.md: каждое утверждение «- …» цитирует evidence
из docs/claims.json (файл существует); hype без метрики запрещён (лексикон 08).
marketing/seo.json: evidence ⊆ claims.json. Формат цитаты совпадает с
workers/gtm-worker/src/gtm.ts (checkHonesty). Нет маркетинговых файлов → SKIP."""
import json
import pathlib
import re
import sys

root = pathlib.Path(__file__).resolve().parent.parent
marketing = root / 'marketing'
claims_path = root / 'docs' / 'claims.json'

WORDS = ['просто', 'легко', 'очевидно', 'мгновенно', 'надёжно', 'масштабируемо',
         'скоро будет', 'высокая производительность', 'прорыв', 'уникальный', 'революционный']
METRIC = re.compile(r'[0-9]+[.,][0-9]+|[0-9]+\s*(%|мс|ms|с|сек|мин|час|дн|раз|токен|tok|uptime|p95|p99|rps|req)', re.I)
CLAIM_LINE = re.compile(r'^- (.+) — evidence: `([^`]+)` \(verified: ([^)]+)\)$')

md_files = sorted(marketing.glob('landing.md')) + sorted(marketing.glob('release_*.md'))
seo_path = marketing / 'seo.json'
if not md_files and not seo_path.exists():
    print('11_gtm_honesty: SKIP (маркетинговых файлов нет)')
    sys.exit(0)

if not claims_path.exists():
    print('11_gtm_honesty: docs/claims.json отсутствует', file=sys.stderr)
    sys.exit(1)
claims = json.loads(claims_path.read_text(encoding='utf-8'))['claims']
evidence_set = {c['evidence'] for c in claims}

violations = []
checked = 0
for f in md_files:
    for i, line in enumerate(f.read_text(encoding='utf-8').split('\n'), 1):
        checked += 1
        lower = line.lower()
        hit = next((w for w in WORDS if w in lower), None)
        if hit and not METRIC.search(line):
            violations.append(f'{f.relative_to(root)}:{i}: hype «{hit}» без метрики')
        if not line.startswith('- '):
            continue
        m = CLAIM_LINE.match(line)
        if not m:
            violations.append(f'{f.relative_to(root)}:{i}: утверждение без evidence-цитаты')
            continue
        evidence = m.group(2)
        if evidence not in evidence_set:
            violations.append(f'{f.relative_to(root)}:{i}: evidence {evidence} отсутствует в claims.json')
        elif not (root / evidence).exists():
            violations.append(f'{f.relative_to(root)}:{i}: evidence {evidence} не существует на диске')

if seo_path.exists():
    try:
        seo = json.loads(seo_path.read_text(encoding='utf-8'))
        for e in seo.get('evidence', []):
            if e not in evidence_set:
                violations.append(f'marketing/seo.json: evidence {e} отсутствует в claims.json')
            elif not (root / e).exists():
                violations.append(f'marketing/seo.json: evidence {e} не существует на диске')
    except Exception as ex:
        violations.append(f'marketing/seo.json: {ex}')

print(f'11_gtm_honesty: checked={checked} violations={len(violations)}')
for v in violations:
    print('  GTM', v, file=sys.stderr)
if not violations:
    print('11_gtm_honesty: OK')
sys.exit(1 if violations else 0)
