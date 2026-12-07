/**
 * Verified checkpoint (L2, паттерн verified-checkpoint-move, W14-001).
 * Clean-room адаптация mjolnir@41e4a970 (GPL-3.0-only): собственная реализация
 * по описанию паттерна, чужой код не копируется.
 *
 * Смена провайдера/перенос только после проверенного чекпоинта:
 * - манифест checkpoint.json: SHA-256 + размер каждой полезной нагрузки;
 * - allowlist нагрузок (CONTEXT.md/MEMORY.md/state.json) — учётные данные
 *   (.env, секреты, конфиг провайдеров) в архив не попадают by design;
 * - потоковая верификация чанками 64 KiB без материализации файла целиком;
 * - журнал append-only: его запись в манифесте хеширует ПРИНЯТЫЙ ПРЕФИКС
 *   (frontier), а не файл целиком — append после чекпоинта допустим,
 *   изменение принятого префикса → frontier-fail;
 * - verify после передачи (copyCheckpoint); teardown только после ok.
 */
import { createHash } from 'node:crypto';
import {
  readFileSync, writeFileSync, openSync, readSync, closeSync,
  existsSync, copyFileSync, mkdirSync,
} from 'node:fs';
import { join } from 'node:path';

/** Единственные файлы, попадающие в чекпоинт. Секреты/конфиги — никогда. */
export const CHECKPOINT_PAYLOADS = ['CONTEXT.md', 'MEMORY.md', 'state.json'] as const;
export const CHUNK_BYTES = 64 * 1024;

export interface CheckpointEntry {
  file: string;
  sha256: string;
  bytes: number;
}

export interface JournalFrontier {
  lines: number;
  sha256: string;
}

export interface CheckpointManifest {
  version: 1;
  createdAt: string;
  cursor: unknown;
  entries: CheckpointEntry[];
  journalFrontier: JournalFrontier;
}

export interface VerifyResult {
  ok: boolean;
  failures: string[];
}

/** SHA-256 файла потоково, чанками CHUNK_BYTES; файл целиком не материализуется. */
export function sha256Stream(path: string): { sha256: string; bytes: number } {
  const fd = openSync(path, 'r');
  const hash = createHash('sha256');
  const buf = Buffer.alloc(CHUNK_BYTES);
  let bytes = 0;
  try {
    for (;;) {
      const n = readSync(fd, buf, 0, buf.length, null);
      if (n === 0) break;
      hash.update(buf.subarray(0, n));
      bytes += n;
    }
  } finally {
    closeSync(fd);
  }
  return { sha256: hash.digest('hex'), bytes };
}

/** Канонический текст первых lines строк журнала (каждая с '\n'); 0 строк → ''. */
function journalPrefixCanonical(rootDir: string, lines: number): string {
  const p = join(rootDir, 'MEMORY.md');
  const text = existsSync(p) ? readFileSync(p, 'utf-8') : '';
  const all = text.split('\n');
  if (all[all.length - 1] === '') all.pop();
  const prefix = all.slice(0, lines);
  return prefix.length ? prefix.join('\n') + '\n' : '';
}

/** Канонический хеш принятых первых lines строк журнала. */
export function journalPrefixSha256(rootDir: string, lines: number): string {
  return createHash('sha256').update(journalPrefixCanonical(rootDir, lines)).digest('hex');
}

/** Frontier = все текущие строки журнала (принятый префикс событий). */
export function journalFrontier(rootDir: string): JournalFrontier {
  const p = join(rootDir, 'MEMORY.md');
  const text = existsSync(p) ? readFileSync(p, 'utf-8') : '';
  const all = text.split('\n');
  if (all[all.length - 1] === '') all.pop();
  const lines = all.length;
  return { lines, sha256: journalPrefixSha256(rootDir, lines) };
}

/** Создаёт checkpoint.json в rootDir; нагрузки остаются на месте (манифест+хеши). */
export function createCheckpoint(rootDir: string, cursor?: unknown): CheckpointManifest {
  const frontier = journalFrontier(rootDir);
  const entries: CheckpointEntry[] = [];
  for (const file of CHECKPOINT_PAYLOADS) {
    const p = join(rootDir, file);
    if (!existsSync(p)) continue;
    if (file === 'MEMORY.md') {
      // Append-only журнал: фиксируем принятый префикс, не файл целиком.
      const canonical = journalPrefixCanonical(rootDir, frontier.lines);
      entries.push({ file, sha256: frontier.sha256, bytes: Buffer.byteLength(canonical, 'utf8') });
    } else {
      const { sha256, bytes } = sha256Stream(p);
      entries.push({ file, sha256, bytes });
    }
  }
  const manifest: CheckpointManifest = {
    version: 1,
    createdAt: new Date().toISOString(),
    cursor: cursor ?? null,
    entries,
    journalFrontier: frontier,
  };
  writeFileSync(join(rootDir, 'checkpoint.json'), JSON.stringify(manifest, null, 2) + '\n', 'utf-8');
  return manifest;
}

/** Сверяет хеши/размеры нагрузок и frontier журнала; failures именуют записи. */
export function verifyCheckpoint(rootDir: string, manifest?: CheckpointManifest): VerifyResult {
  const m = manifest ?? (JSON.parse(readFileSync(join(rootDir, 'checkpoint.json'), 'utf-8')) as CheckpointManifest);
  const failures: string[] = [];
  const prefixHash = journalPrefixSha256(rootDir, m.journalFrontier.lines);
  const prefixBytes = Buffer.byteLength(journalPrefixCanonical(rootDir, m.journalFrontier.lines), 'utf8');
  for (const e of m.entries) {
    const p = join(rootDir, e.file);
    if (!existsSync(p)) {
      failures.push(e.file + ':missing');
      continue;
    }
    if (e.file === 'MEMORY.md') {
      if (prefixHash !== e.sha256) failures.push(e.file + ':sha256');
      if (prefixBytes !== e.bytes) failures.push(e.file + ':bytes');
    } else {
      const { sha256, bytes } = sha256Stream(p);
      if (sha256 !== e.sha256) failures.push(e.file + ':sha256');
      if (bytes !== e.bytes) failures.push(e.file + ':bytes');
    }
  }
  if (prefixHash !== m.journalFrontier.sha256) {
    failures.push('MEMORY.md:frontier');
  }
  return { ok: failures.length === 0, failures };
}

/** Перенос чекпоинта: копирует нагрузки+манифест, verify ПОСЛЕ передачи. */
export function copyCheckpoint(srcDir: string, destDir: string): VerifyResult {
  mkdirSync(destDir, { recursive: true });
  const manifest = JSON.parse(readFileSync(join(srcDir, 'checkpoint.json'), 'utf-8')) as CheckpointManifest;
  for (const e of manifest.entries) {
    copyFileSync(join(srcDir, e.file), join(destDir, e.file));
  }
  copyFileSync(join(srcDir, 'checkpoint.json'), join(destDir, 'checkpoint.json'));
  return verifyCheckpoint(destDir, manifest);
}
