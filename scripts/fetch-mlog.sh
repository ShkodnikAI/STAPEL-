#!/usr/bin/env bash
# Intake runtime Metalogos: pin tag + SHA256, сверка, бинарь вне git.
# Использование: bash scripts/fetch-mlog.sh [MLOG_DIR]   (по умолчанию ../mlog-dist)
set -euo pipefail
TAG="v0.40.2"
SHA256="f828a286589b9db525b470478e9a1d42a0f4411b588a09277161d6147c45a688"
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
