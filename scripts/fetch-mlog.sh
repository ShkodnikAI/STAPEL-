#!/usr/bin/env bash
# Intake runtime Metalogos: pin tag + SHA256, сверка, бинарь вне git.
# Использование: bash scripts/fetch-mlog.sh [MLOG_DIR]   (по умолчанию ../mlog-dist)
set -euo pipefail
# v0.42.0 (source commit 4b1eadbde89b, 2026-12-11) — первый пин, в который вошли все
# строки MX-001…MX-006 из docs/METALOGOS_EXTENSIONS.md: №1061 (MX-001) и №1065 (MX-005)
# вышли ещё в 0.41.0, №1062 (MX-002), №1063 (MX-003), №1064 (MX-004), №1067 (MX-006) —
# в 0.42.0. Прежний пин v0.40.2 (2026-11-29) не содержал ни одной из этих строк.
TAG="v0.42.0"
SHA256="9fba6295e7c12aae3c8c8c5dac2d3f68131c6af0e301f8c9718954d4245e9806"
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
