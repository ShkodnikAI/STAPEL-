#!/usr/bin/env bash
# 08_docs_no_hype (BLOCKING, ТЗ 2.1): лексический скан оценочных слов без метрики.
# Метрика = десятичное число или число с единицей/процентом; номера нарядов не метрика.
set -uo pipefail
cd "$(dirname "$0")/.."
WORDS='просто|легко|очевидно|мгновенно|надёжно|масштабируемо|скоро будет|высокая производительность|прорыв|уникальный|революционный'
METRIC='[0-9]+[.,][0-9]+|[0-9]+[[:space:]]*(%|мс|ms|с|сек|мин|час|дн|раз|токен|tok|uptime|p95|p99|rps|req)'
fail=0
checked=0
while IFS= read -r hit; do
  [ -z "$hit" ] && continue
  checked=$((checked + 1))
  line="${hit#*:*:}"
  if ! printf '%s' "$line" | grep -q -i -E "$METRIC"; then
    echo "  HYPE $hit"
    fail=1
  fi
done < <(grep -n -i -E "$WORDS" docs/*.md README.md CHANGELOG.md 2>/dev/null)
echo "08_docs_no_hype: checked=$checked hype_without_metric=$fail"
if [ "$fail" -eq 0 ]; then echo '08_docs_no_hype: OK'; fi
exit "$fail"
