#!/usr/bin/env python3
"""04_ai_review (BLOCKING, W13-001 + W19-002, паттерн fail-closed-review-verdict).
Fail-closed вердикт ревьювера: CLEAN только по явному сентинелу «No findings.»
(trim, case-insensitive); пустой ответ → FAILED; иной текст → FINDINGS (хвост
≤64 KiB). Классификация НЕ меняется с W13-001; W19-002 добавил источники выхода
и персистентность базы:
- статический выход: env STAPEL_AI_REVIEW_OUTPUT или --output-file=PATH;
- живой ревьювер: STAPEL_AI_REVIEWER=router → вызов LLM через ModelRouter
  (роль reviewer, orchestrator/src/gate-runner/llm-reviewer.ts), диф от
  review-базы до HEAD; авария транспорта/роутера → FAILED exit 1;
- персистентная база: STAPEL_REVIEW_BASE=PATH → на CLEAN база двигается на HEAD
  (JSON, атомарная запись, review-base.ts); битая база → FAILED (fail-closed).
Ревьювер не настроен → явный SKIP exit 0 (контракт гейта 09 без MLOG_BIN).
Путь задан, файла нет → FAILED exit 1. Аргументы манифеста --role/--check
терпятся (совместимость). Clean-room: правила описаны в паттерне, код свой."""
import json
import os
import pathlib
import subprocess
import sys
import tempfile

CLEAN_SENTINEL = 'no findings.'
LIMIT_BYTES = 64 * 1024
REVIEW_BASE_CLI = 'orchestrator/src/gate-runner/review-base.ts'
LLM_REVIEWER_CLI = 'orchestrator/src/gate-runner/llm-reviewer.ts'


def classify(text):
    stripped = text.strip()
    if not stripped:
        return 'FAILED', 'EMPTY_REVIEW_OUTPUT: пустой ответ ревьювера'
    if stripped.casefold() == CLEAN_SENTINEL:
        return 'CLEAN', ''
    tail = stripped.encode('utf-8')[-LIMIT_BYTES:].decode('utf-8', errors='replace')
    return 'FINDINGS', tail


def run_cli(script, args):
    """Запуск TS-CLI гейт-раннера; возвращает (CompletedProcess|None, ошибка|None)."""
    tsx = pathlib.Path('orchestrator') / 'node_modules' / '.bin' / 'tsx'
    if not tsx.is_file():
        return None, 'tsx не найден: %s (npm ci в orchestrator)' % tsx
    r = subprocess.run([str(tsx), script] + args, capture_output=True, text=True)
    if r.returncode != 0:
        return r, (r.stderr or r.stdout or '').strip()[:400]
    return r, None


def main():
    path = os.environ.get('STAPEL_AI_REVIEW_OUTPUT')
    for arg in sys.argv[1:]:
        if arg.startswith('--output-file='):
            path = arg.split('=', 1)[1]
        # --role=reviewer --check=charters и прочие аргументы манифеста терпим
    base_file = os.environ.get('STAPEL_REVIEW_BASE')
    reviewer_mode = (os.environ.get('STAPEL_AI_REVIEWER') or '').strip()

    base = None
    if base_file:
        r, err = run_cli(REVIEW_BASE_CLI, ['show', '--file=' + base_file])
        if err:
            print('FAILED: 04_ai_review — review-база не загружена (fail-closed): ' + err)
            return 1
        base = json.loads(r.stdout).get('base')

    if not path and reviewer_mode == 'router':
        fd, tmp = tempfile.mkstemp(prefix='stapel-review-', suffix='.txt')
        os.close(fd)
        args = ['--output=' + tmp]
        if base:
            args.append('--base=' + base)
        r, err = run_cli(LLM_REVIEWER_CLI, args)
        if err:
            print('FAILED: 04_ai_review — ревьювер через ModelRouter недоступен: ' + err)
            return 1
        path = tmp

    if not path:
        print('SKIP: 04_ai_review — ревьювер не настроен '
              '(STAPEL_AI_REVIEW_OUTPUT / --output-file / STAPEL_AI_REVIEWER=router); '
              'см. docs/limitations.md')
        return 0
    p = pathlib.Path(path)
    if not p.is_file():
        print('FAILED: 04_ai_review — файл выхода ревьювера не найден: ' + path)
        return 1
    kind, detail = classify(p.read_text(encoding='utf-8'))
    if kind == 'CLEAN':
        print('CLEAN: 04_ai_review — сентинел «No findings.»')
        code = 0
    elif kind == 'FAILED':
        print('FAILED: 04_ai_review — ' + detail)
        code = 1
    else:
        print('FINDINGS: 04_ai_review — ревью не чистое (fail-closed), хвост ≤%d байт:' % LIMIT_BYTES)
        print(detail)
        code = 1

    if code == 0 and base_file:
        commit = subprocess.run(['git', 'rev-parse', 'HEAD'], capture_output=True, text=True)
        if commit.returncode != 0:
            print('FAILED: 04_ai_review — git rev-parse HEAD недоступен, базу не сохранить (fail-closed)')
            return 1
        r, err = run_cli(REVIEW_BASE_CLI, [
            'advance', '--file=' + base_file,
            '--commit=' + commit.stdout.strip(), '--verdict=CLEAN'])
        if err:
            print('FAILED: 04_ai_review — review-база не сохранена (fail-closed): ' + err)
            return 1
        print('BASE: 04_ai_review — review-база двигана на ' + commit.stdout.strip()[:12])
    return code


if __name__ == '__main__':
    raise SystemExit(main())
