#!/usr/bin/env bash
# Гейт 03: unit-тесты — реальные прогоны тестовых suite (W18-001): npm test
# во всех пакетах репозитория, объявивших scripts.test (orchestrator, client,
# local-companion, workers/*). Любой упавший тест — FAILED (exit 1), хвост
# вывода suite — в stderr (evidence агенту, ТЗ §8). Пакет с объявленными
# зависимостями, но без node_modules — ЯВНЫЙ SKIP с причиной (конвенция W16:
# SKIP только явный, не молчаливый exit 0); suite, требующие MLOG_BIN,
# пропускаются внутри тестов оркестратора (конвенция W16), гейт их не подменяет.
# Без аргументов — корень репозитория; первый аргумент — целевой корень
# (используется тестами gate-runner на фикстурах).
set -uo pipefail
HERE="$(cd "$(dirname "$0")" && pwd)"
GATE_REPO="$(cd "$HERE/.." && pwd)"
TARGET_ROOT="${1:-$GATE_REPO}"

passed=0
failed=0
skipped=0
notest=0
while IFS= read -r pkg; do
  dir="$(dirname "$pkg")"
  rel="${dir#"$TARGET_ROOT"/}"
  [ "$rel" = "$dir" ] && rel="."
  verdictLine="$(python3 - "$pkg" <<'PY'
import json, sys
try:
    d = json.load(open(sys.argv[1], encoding='utf-8'))
except Exception:
    print('notest'); sys.exit(0)
has_test = bool((d.get('scripts') or {}).get('test'))
has_deps = bool(d.get('dependencies')) or bool(d.get('devDependencies'))
print('test' if has_test else 'notest', 'deps' if has_deps else 'nodeps')
PY
)"
  set -- $verdictLine
  if [ "${1:-notest}" = "notest" ]; then
    notest=$((notest + 1))
    continue
  fi
  if [ "${2:-nodeps}" = "deps" ] && [ ! -d "$dir/node_modules" ]; then
    echo "03_unit_tests: SKIP $rel — зависимости объявлены, но node_modules нет (npm ci в проекте); явный пропуск, не молчаливый pass"
    skipped=$((skipped + 1))
    continue
  fi
  # NODE_TEST_CONTEXT снимаем: если гейт вызван из-под node --test (нарядные
  # тесты gate-runner, будущий CI), вложенный node --test иначе считает себя
  # дочерним раннером и МОЛЧА выходит 0, не прогоняя тесты (fail-closed, ТЗ §8).
  out="$(cd "$dir" && env -u NODE_TEST_CONTEXT npm test --silent 2>&1)"
  rc=$?
  if [ "$rc" -ne 0 ]; then
    echo "03_unit_tests: FAILED $rel — npm test exit=$rc"
    printf '%s\n' "$out" | tail -40 >&2
    failed=$((failed + 1))
  else
    summary="$(printf '%s\n' "$out" | grep -E '^# (tests|pass|fail|skipped)' | tr '\n' ' ')"
    echo "03_unit_tests: OK $rel ${summary:-(без TAP-сводки)}"
    passed=$((passed + 1))
  fi
done < <(find "$TARGET_ROOT" -name node_modules -prune -o -name package.json -print | sort)

echo "03_unit_tests: suites_passed=$passed failed=$failed skipped=$skipped without_test_script=$notest"
if [ "$failed" -gt 0 ]; then
  exit 1
fi
if [ "$passed" -eq 0 ] && [ "$skipped" -gt 0 ]; then
  echo "03_unit_tests: SKIP — ни один suite не прогнан (зависимости не установлены); явный пропуск"
fi
exit 0
