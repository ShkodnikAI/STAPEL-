#!/usr/bin/env bash
# Intake runtime Metalogos: pin tag + SHA256, сверка, бинарь вне git.
# Использование: bash scripts/fetch-mlog.sh [MLOG_DIR]   (по умолчанию ../mlog-dist)
set -euo pipefail
# v0.43.0 (source commit 0acc0c04f753, published 2026-12-23T10:20:59Z) — первый релиз с
# MX-007: №1106 (canvas-диалект machine-graph-v1 «1.0.0», ADR-0238) снимает блокировку
# W16-005 — наш docs/machine-graph.json компилируется и round-trip'ится без изменений
# холста. В этот же поезд вошли №1107 (MX-008, attempt evidence — STRING, docs-only) и
# №1108 (MX-009, cron_add dispatch-target guard); строка №1134 — TLS-периметр DAV (P0).
# Прежний пин v0.42.0 (source commit 4b1eadbde89b, 2026-12-11) держал MX-001…MX-006
# (№1061/№1065 — ещё в 0.41.0, №1062/№1063/№1064/№1067 — в 0.42.0), но MX-007 в нём
# отсутствовал: на том бинаре наш холст отвергался как [GRAPH_VERSION].
# Переход исполнен по docs/research/mlog-release-intake-runbook.md (шаги 0–5).
TAG="v0.43.0"
SHA256="365d6d9de2b7daab04cf301d26a5cb0e1f9cd843c32e99d6933af901bf30bfad"
DIR="${1:-${MLOG_DIR:-$(cd "$(dirname "$0")/.." && pwd)/../mlog-dist}}"
mkdir -p "$DIR"
BASE="https://github.com/ShkodnikAI/Metalogos-/releases/download/${TAG}"
node -e "
const fs = require('fs'); const crypto = require('crypto');
(async () => {
  const dir = process.argv[1], base = process.argv[2], expect = process.argv[3];
  for (const name of ['SHA256SUMS', 'BUILD-INFO.txt', 'mlog-linux-x86_64']) {
    const r = await fetch(base + '/' + name);
    if (!r.ok) throw new Error(name + ': HTTP ' + r.status);
    fs.writeFileSync(dir + '/' + name, Buffer.from(await r.arrayBuffer()));
  }
  const sums = fs.readFileSync(dir + '/SHA256SUMS', 'utf-8');
  const line = sums.split('\n').find((l) => l.includes('mlog-linux-x86_64') && !l.includes('.cdx'));
  const listed = line.trim().split(/\s+/)[0];
  const actual = crypto.createHash('sha256').update(fs.readFileSync(dir + '/mlog-linux-x86_64')).digest('hex');
  if (listed !== expect || actual !== expect) throw new Error('SHA256 MISMATCH: listed=' + listed + ' actual=' + actual);
  fs.chmodSync(dir + '/mlog-linux-x86_64', 0o755);
  console.log('mlog ' + process.argv[4] + ' intake OK: ' + dir + '/mlog-linux-x86_64');
  console.log('export MLOG_BIN=' + dir + '/mlog-linux-x86_64');
})();" "$DIR" "$BASE" "$SHA256" "$TAG"
