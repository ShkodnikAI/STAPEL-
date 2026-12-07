import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, writeFileSync, readFileSync, appendFileSync, existsSync, readdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createHash } from 'node:crypto';
import {
  sha256Stream, journalFrontier, journalPrefixSha256, createCheckpoint,
  verifyCheckpoint, copyCheckpoint, CHECKPOINT_PAYLOADS, CHUNK_BYTES,
} from './checkpoint.ts';

const fresh = () => mkdtempSync(join(tmpdir(), 'stapel-ckpt-'));

function seed(dir: string) {
  writeFileSync(join(dir, 'CONTEXT.md'), '## Состояние\n\nзелёное\n');
  writeFileSync(join(dir, 'MEMORY.md'), 'step 0: a/m1\nstep 1: a/m1\n');
  writeFileSync(join(dir, 'state.json'), JSON.stringify({ cursor: { step: 2 } }));
}

test('sha256Stream: потоковый хеш совпадает с эталонным, размер точный (файл > чанка)', () => {
  const dir = fresh();
  const big = Buffer.alloc(CHUNK_BYTES * 2 + 123, 7);
  const p = join(dir, 'big.bin');
  writeFileSync(p, big);
  const { sha256, bytes } = sha256Stream(p);
  assert.equal(sha256, createHash('sha256').update(big).digest('hex'));
  assert.equal(bytes, big.length);
});

test('createCheckpoint: манифест с хешами allowlist-нагрузок; секреты в архив не попадают', () => {
  const dir = fresh();
  seed(dir);
  writeFileSync(join(dir, '.env'), 'SECRET_KEY=super-secret-value');
  writeFileSync(join(dir, 'providers.json'), JSON.stringify({ apiKey: 'sk-***' }));
  const m = createCheckpoint(dir, { step: 2 });
  assert.equal(m.version, 1);
  assert.deepEqual(m.entries.map((e) => e.file).sort(), [...CHECKPOINT_PAYLOADS].sort());
  assert.deepEqual(m.cursor, { step: 2 });
  const onDisk = JSON.parse(readFileSync(join(dir, 'checkpoint.json'), 'utf-8'));
  assert.deepEqual(onDisk, m);
  const raw = readFileSync(join(dir, 'checkpoint.json'), 'utf-8');
  assert.ok(!raw.includes('super-secret-value'));
  assert.ok(!raw.includes('sk-***'));
  for (const e of m.entries) {
    const data = readFileSync(join(dir, e.file));
    assert.equal(e.sha256, createHash('sha256').update(data).digest('hex'));
    assert.equal(e.bytes, data.length);
  }
});

test('verifyCheckpoint: чистый чекпоинт ok; повреждение нагрузки → failures с именем', () => {
  const dir = fresh();
  seed(dir);
  const m = createCheckpoint(dir);
  assert.deepEqual(verifyCheckpoint(dir, m), { ok: true, failures: [] });
  writeFileSync(join(dir, 'CONTEXT.md'), '## Состояние\n\nПОВРЕЖДЕНО\n');
  const res = verifyCheckpoint(dir, m);
  assert.equal(res.ok, false);
  assert.ok(res.failures.some((f) => f.startsWith('CONTEXT.md:')));
});

test('verifyCheckpoint: пропавшая нагрузка → missing; чтение манифеста с диска работает', () => {
  const dir = fresh();
  seed(dir);
  createCheckpoint(dir);
  rmSync(join(dir, 'state.json'));
  const res = verifyCheckpoint(dir); // без manifest — читает checkpoint.json
  assert.equal(res.ok, false);
  assert.ok(res.failures.includes('state.json:missing'));
});

test('frontier журнала: append после чекпоинта допустим, изменение префикса → frontier-fail', () => {
  const dir = fresh();
  seed(dir);
  const m = createCheckpoint(dir);
  assert.equal(m.journalFrontier.lines, 2);
  appendFileSync(join(dir, 'MEMORY.md'), 'step 2: b/m2\n');
  assert.equal(verifyCheckpoint(dir, m).ok, true); // префикс принятых событий цел
  // порча принятого префикса
  writeFileSync(join(dir, 'MEMORY.md'), 'step 0: ПОДМЕНА\nstep 1: a/m1\nstep 2: b/m2\n');
  const res = verifyCheckpoint(dir, m);
  assert.equal(res.ok, false);
  assert.ok(res.failures.includes('MEMORY.md:frontier'));
});

test('journalFrontier/journalPrefixSha256: пустой журнал и канонический хеш префикса', () => {
  const dir = fresh();
  const f0 = journalFrontier(dir);
  assert.equal(f0.lines, 0);
  assert.equal(f0.sha256, createHash('sha256').update('').digest('hex'));
  writeFileSync(join(dir, 'MEMORY.md'), 'a\nb\nc\n');
  const f = journalFrontier(dir);
  assert.equal(f.lines, 3);
  assert.equal(journalPrefixSha256(dir, 2), createHash('sha256').update('a\nb\n').digest('hex'));
  assert.equal(journalPrefixSha256(dir, 3), f.sha256);
});

test('copyCheckpoint: перенос + verify после передачи ok; повреждение при переносе → ok=false', () => {
  const src = fresh();
  seed(src);
  createCheckpoint(src, { step: 2 });
  const dest = fresh();
  const ok = copyCheckpoint(src, dest);
  assert.deepEqual(ok, { ok: true, failures: [] });
  assert.ok(existsSync(join(dest, 'checkpoint.json')));
  assert.ok(!readdirSync(dest).some((f) => f === '.env')); // секреты не переносились
  // имитация порчи при передаче
  const dest2 = fresh();
  copyCheckpoint(src, dest2);
  writeFileSync(join(dest2, 'MEMORY.md'), 'step 0: ИСКАЖЕНО\nstep 1: a/m1\n');
  const bad = verifyCheckpoint(dest2);
  assert.equal(bad.ok, false);
  assert.ok(bad.failures.length >= 1);
});
