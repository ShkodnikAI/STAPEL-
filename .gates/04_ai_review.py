#!/usr/bin/env python3
"""04_ai_review (BLOCKING, W13-001, паттерн fail-closed-review-verdict).
Fail-closed вердикт ревьювера: CLEAN только по явному сентинелу «No findings.»
(trim, case-insensitive); пустой ответ → FAILED; иной текст → FINDINGS (хвост
≤64 KiB). Выход ревьювера: env STAPEL_AI_REVIEW_OUTPUT или --output-file=PATH.
Ревьювер не настроен → явный SKIP exit 0 (контракт гейта 09 без MLOG_BIN).
Путь задан, файла нет → FAILED exit 1. Аргументы манифеста --role/--check
терпятся (совместимость). Clean-room: правила описаны в паттерне, код свой."""
import os
import pathlib
import sys

CLEAN_SENTINEL = 'no findings.'
LIMIT_BYTES = 64 * 1024


def classify(text):
    stripped = text.strip()
    if not stripped:
        return 'FAILED', 'EMPTY_REVIEW_OUTPUT: пустой ответ ревьювера'
    if stripped.casefold() == CLEAN_SENTINEL:
        return 'CLEAN', ''
    tail = stripped.encode('utf-8')[-LIMIT_BYTES:].decode('utf-8', errors='replace')
    return 'FINDINGS', tail


def main():
    path = os.environ.get('STAPEL_AI_REVIEW_OUTPUT')
    for arg in sys.argv[1:]:
        if arg.startswith('--output-file='):
            path = arg.split('=', 1)[1]
        # --role=reviewer --check=charters и прочие аргументы манифеста терпим
    if not path:
        print('SKIP: 04_ai_review — ревьювер не настроен '
              '(STAPEL_AI_REVIEW_OUTPUT / --output-file); см. docs/limitations.md')
        return 0
    p = pathlib.Path(path)
    if not p.is_file():
        print('FAILED: 04_ai_review — файл выхода ревьювера не найден: ' + path)
        return 1
    kind, detail = classify(p.read_text(encoding='utf-8'))
    if kind == 'CLEAN':
        print('CLEAN: 04_ai_review — сентинел «No findings.»')
        return 0
    if kind == 'FAILED':
        print('FAILED: 04_ai_review — ' + detail)
        return 1
    print('FINDINGS: 04_ai_review — ревью не чистое (fail-closed), хвост ≤%d байт:' % LIMIT_BYTES)
    print(detail)
    return 1


if __name__ == '__main__':
    raise SystemExit(main())
