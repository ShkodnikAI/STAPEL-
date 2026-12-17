#!/usr/bin/env bash
# Гейт 07: formatting — детерминированная проверка стиля БЕЗ зависимостей
# (W18-001; severity WARNING в манифесте сохранена — находки видны агенту,
# но вердикт волны не блокируют, ТЗ §8). Проверяются исходники .ts/.tsx/.sh/.py:
# хвостовые пробелы, символы табуляции, CRLF-переводы строк, отсутствие
# финального перевода строки. Автоформаттер не подключается осознанно:
# новых runtime-зависимостей наряд не добавляет (amendment не требуется).
# Нарушение — exit 1 со списком находок (evidence). Markdown не проверяется:
# двойной пробел в .md — легальный перевод строки.
# Без аргументов — корень репозитория; первый аргумент — целевой корень
# (используется тестами gate-runner на фикстурах).
set -uo pipefail
HERE="$(cd "$(dirname "$0")" && pwd)"
GATE_REPO="$(cd "$HERE/.." && pwd)"
TARGET_ROOT="${1:-$GATE_REPO}"
python3 - "$TARGET_ROOT" <<'PY'
import os
import pathlib
import sys

root = pathlib.Path(sys.argv[1])
EXTS = ('.ts', '.tsx', '.sh', '.py')
EXCLUDE_DIRS = {'.git', 'node_modules', 'dist'}
findings = []
checked = 0
for dirpath, dirnames, filenames in os.walk(root):
    dirnames[:] = sorted(d for d in dirnames if d not in EXCLUDE_DIRS)
    for name in sorted(filenames):
        if not name.endswith(EXTS):
            continue
        p = pathlib.Path(dirpath) / name
        checked += 1
        try:
            rel = p.relative_to(root)
        except ValueError:
            rel = p
        raw = p.read_bytes()
        if b'\r\n' in raw:
            findings.append(f'{rel}: CRLF-перевод строки (ожидается LF)')
        if b'\t' in raw:
            findings.append(f'{rel}: символ табуляции (ожидается отступ пробелами)')
        if raw and not raw.endswith(b'\n'):
            findings.append(f'{rel}: нет финального перевода строки')
        for i, line in enumerate(raw.decode('utf-8', 'replace').splitlines(), 1):
            if line != line.rstrip():
                findings.append(f'{rel}:{i}: хвостовой пробел')
print(f'07_formatting: files_checked={checked} findings={len(findings)}')
for f in findings:
    print(f'  STYLE {f}')
sys.exit(1 if findings else 0)
PY
