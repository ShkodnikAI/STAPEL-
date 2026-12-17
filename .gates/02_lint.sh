#!/usr/bin/env bash
# Гейт 02: lint — реальная проверка типов tsc --noEmit (W18-001) по всем
# проектам репозитория с tsconfig.json (orchestrator, client, local-companion,
# workers/*). Компилятор — ЛОКАЛЬНЫЙ node_modules/.bin/tsc проекта (пин версии
# уважается: TS 7 у orchestrator/client, TS 5.x у компаньона/воркеров); без
# установленных зависимостей проект получает ЯВНЫЙ SKIP с причиной (конвенция
# W16: SKIP только явный, не молчаливый exit 0). Ошибка типов — FAILED (exit 1),
# вывод компилятора — в stderr (evidence агенту, ТЗ §8).
# Без аргументов — корень репозитория; первый аргумент — целевой корень
# (используется тестами gate-runner на фикстурах).
set -uo pipefail
HERE="$(cd "$(dirname "$0")" && pwd)"
GATE_REPO="$(cd "$HERE/.." && pwd)"
TARGET_ROOT="${1:-$GATE_REPO}"

checked=0
failed=0
skipped=0
while IFS= read -r tsconfig; do
  proj="$(dirname "$tsconfig")"
  rel="${proj#"$TARGET_ROOT"/}"
  [ "$rel" = "$proj" ] && rel="."
  tsc="$proj/node_modules/.bin/tsc"
  if [ ! -x "$tsc" ]; then
    echo "02_lint: SKIP $rel — typescript не установлен (npm ci в проекте); явный пропуск, не молчаливый pass"
    skipped=$((skipped + 1))
    continue
  fi
  out="$("$tsc" --noEmit -p "$proj" 2>&1)"
  rc=$?
  if [ "$rc" -ne 0 ]; then
    echo "02_lint: FAILED $rel — tsc --noEmit exit=$rc"
    printf '%s\n' "$out" >&2
    failed=$((failed + 1))
  else
    echo "02_lint: OK $rel"
    checked=$((checked + 1))
  fi
done < <(find "$TARGET_ROOT" -name node_modules -prune -o -name tsconfig.json -print | sort)

echo "02_lint: projects_checked=$checked failed=$failed skipped=$skipped"
if [ "$failed" -gt 0 ]; then
  exit 1
fi
if [ "$checked" -eq 0 ]; then
  echo "02_lint: SKIP — ни один проект не проверен (нет tsconfig или зависимости не установлены); явный пропуск"
fi
exit 0
