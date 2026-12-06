#!/usr/bin/env python3
"""09_docs_examples (BLOCKING, ТЗ 2.1): fenced-блоки из docs/README парсятся по языку.
json -> json.tool; bash/sh -> bash -n; js -> node --check; ts -> typescript transpileModule;
mlog -> mlog check при MLOG_BIN, иначе явный SKIP с нотой. Без тихих пропусков."""
import json
import os
import pathlib
import re
import subprocess
import sys
import tempfile

root = pathlib.Path(__file__).resolve().parent.parent
files = sorted((root / 'docs').glob('*.md')) + [root / 'README.md']
blocks = []
for f in files:
    if not f.exists():
        continue
    text = f.read_text(encoding='utf-8')
    for m in re.finditer(r'```([a-zA-Z0-9_+-]*)\n(.*?)```', text, re.S):
        blocks.append((f.name, m.group(1).lower(), m.group(2)))

fails = []
skips = []
checked = 0
ts_helper = r'''
const ts = require(process.argv[1]);
const src = require('fs').readFileSync(process.argv[2], 'utf-8');
const out = ts.transpileModule(src, { reportDiagnostics: true, compilerOptions: { target: 99, module: 99 } });
const errs = (out.diagnostics || []).filter((d) => d.category === 1);
if (errs.length) { console.error(errs.map((d) => ts.flattenDiagnosticMessageText(d.messageText, ' ')).join('; ')); process.exit(1); }
'''
for name, lang, code in blocks:
    if lang in ('', 'text', 'txt', 'mermaid', 'yaml', 'yml', 'toml', 'md'):
        skips.append(f'{name}: {lang or "plain"} (не исполняемый пример)')
        continue
    checked += 1
    with tempfile.NamedTemporaryFile('w', suffix='.' + (lang or 'txt'), delete=False, encoding='utf-8') as tf:
        tf.write(code)
        path = tf.name
    try:
        if lang == 'json':
            r = subprocess.run([sys.executable, '-m', 'json.tool', path], capture_output=True)
        elif lang in ('bash', 'sh', 'shell', 'console'):
            r = subprocess.run(['bash', '-n', path], capture_output=True)
        elif lang in ('js', 'javascript'):
            r = subprocess.run(['node', '--check', path], capture_output=True)
        elif lang in ('ts', 'typescript'):
            ts_path = root / 'orchestrator' / 'node_modules' / 'typescript'
            if not ts_path.exists():
                skips.append(f'{name}: ts (typescript не установлен)')
                checked -= 1
                continue
            with tempfile.NamedTemporaryFile('w', suffix='.js', delete=False, encoding='utf-8') as hf:
                hf.write(ts_helper)
                helper = hf.name
            r = subprocess.run(['node', helper, str(ts_path), path], capture_output=True)
            os.unlink(helper)
        elif lang == 'mlog':
            mlog = os.environ.get('MLOG_BIN', '')
            if not mlog or not pathlib.Path(mlog).exists():
                skips.append(f'{name}: mlog (MLOG_BIN не задан — SKIP, см. limitations)')
                checked -= 1
                continue
            r = subprocess.run([mlog, 'check', path], capture_output=True)
        else:
            skips.append(f'{name}: {lang} (нет парсера — SKIP)')
            checked -= 1
            continue
        if r.returncode != 0:
            fails.append(f'{name} [{lang}]: ' + (r.stderr.decode() or r.stdout.decode()).strip()[:200])
    finally:
        os.unlink(path)
print(f'09_docs_examples: checked={checked} fails={len(fails)} skips={len(skips)}')
for s in skips:
    print('  SKIP', s)
for f in fails:
    print('  FAIL', f)
sys.exit(1 if fails else 0)
