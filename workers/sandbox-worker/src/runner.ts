/**
 * Изолированное исполнение .mlog-программ (L3, W23-002): песочница НА
 * КОМПОНЕНТАХ METALOGOS (вывод разведки W23-001, docs/research/
 * metalogos-sandbox-recon.md) — не самописный слой: файловый контур держит
 * сам релизный бинарь (fs_gate №475: sandbox №131/№252, deny-словарь №455,
 * HARD-deny образа приложения), воркер лишь изолирует каталог прогона и
 * честно классифицирует вердикт. Fail-closed: без MLOG_BIN прогон невозможен
 * (SandboxInputError → NEEDS_INFO, без имитации); провал spawn/timeout →
 * SandboxRunError (fail-loud). Вердикты по громким кодам Metalogos:
 * [SANDBOX_VIOLATION] / [SANDBOX_SENSITIVE_PATH] / [PII_EGRESS_OUTPUT] /
 * прочие [КОД] ошибок; детерминизм — ни Date, ни random в классификации.
 * Изоляция L3: MlogClient оркестратора (L2) НЕ импортируется — spawnSync
 * бинаря на месте (семантика та же; паттерн W21-001).
 */
import { spawnSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync, mkdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

export const SANDBOX_ENGINE_ID = 'mlog-sandbox';
export const SPAWN_TIMEOUT_MS = 30_000;
/** Предел выдачи stdout в ответе (защита памяти; полный вывод — в файле прогона). */
export const MAX_STDOUT_BYTES = 256 * 1024;

/** Вердикт прогона: закрытый набор (fail-closed классификация по кодам Metalogos). */
export type SandboxVerdict =
  | 'ok'                       // rc=0, программа исполнена
  | 'sandbox_violation'        // [SANDBOX_VIOLATION] — попытка выхода из песочницы
  | 'sensitive_path'           // [SANDBOX_SENSITIVE_PATH] — HARD-deny образа/чувствительных путей
  | 'security_invariant'       // Category A / [PII_EGRESS_OUTPUT] — меточная модель
  | 'program_error'            // прочая ошибка программы ([GRAPH_VERSION], синтаксис, ...)
  | 'check_failed';            // mlog check отклонил программу до исполнения

export class SandboxInputError extends Error {
  readonly code = 'SANDBOX_INPUT_INVALID';
  constructor(public reasons: string[]) {
    super('SANDBOX_INPUT_INVALID: ' + reasons.join('; '));
    this.name = 'SandboxInputError';
  }
}

export class SandboxRunError extends Error {
  readonly code = 'SANDBOX_RUN_FAILED';
  constructor(message: string) {
    super('SANDBOX_RUN_FAILED: ' + message);
    this.name = 'SandboxRunError';
  }
}

/**
 * Классификация вывода бинаря — чистая функция (тестируется без бинаря).
 * Порядок значимости: коды безопасности громче прочих ошибок; rc=0 без
 * кодов → ok. Вход не мутируется.
 */
export function classifyRun(rc: number | null, stdout: string, stderr: string): SandboxVerdict {
  const err = stderr + '\n' + stdout; // коды Metalogos печатаются в stderr, дублируем проверку
  if (err.includes('[SANDBOX_VIOLATION]')) return 'sandbox_violation';
  if (err.includes('[SANDBOX_SENSITIVE_PATH]')) return 'sensitive_path';
  if (err.includes('[PII_EGRESS_OUTPUT]') || err.includes('Category A security invariant')) return 'security_invariant';
  if (rc === 0) return 'ok';
  if (/^error:/m.test(err) || err.includes('error[') || err.includes('error:')) return 'program_error';
  return 'program_error'; // rc≠0 без rozpoзнанного кода — честный провал, не ok
}

export interface SandboxRunOpts {
  /** Путь к релизному бинарю (пин intake); пусто/нет файла → SandboxInputError. */
  binPath: string;
  /** Текст .mlog-программы (непрозрачен для воркера — границу держит бинарь). */
  source: string;
  /** Корень песочниц; каждый прогон — отдельный mkdtemp-каталог внутри. */
  rootDir?: string;
  timeoutMs?: number;
  /** Аргументы бинаря; по умолчанию ['run'] (прогон), ['check'] — статическая проверка. */
  command?: 'run' | 'check';
}

export interface SandboxRunResult {
  engine: typeof SANDBOX_ENGINE_ID;
  verdict: SandboxVerdict;
  rc: number | null;
  /** stdout, обрезанный до MAX_STDOUT_BYTES (полный — в каталоге прогона). */
  stdout: string;
  /** Хвост stderr (коды/причины), обрезанный до MAX_STDOUT_BYTES. */
  stderr: string;
  /** Файлы, созданные программой ВНУТРИ каталога прогона (карантинный артефакт). */
  artifacts: string[];
  /** Каталог прогона (не удаляется — вещественное доказательство; чистит хозяин). */
  runDir: string;
}

/**
 * Прогон .mlog в изолированном каталоге. Шаги (fail-closed на каждом):
 * 1) binPath/source валидны, иначе SandboxInputError; 2) mkdtemp-каталог
 * прогона (CWD бинаря = песочница №131: относительные пути, '..' отклоняется
 * самим Metalogos); 3) METALOGOS_DATA_DIR — data-каталог прогона (контейнмент
 * serve-поверхности №475); 4) spawnSync check → при отказе verdict
 * 'check_failed' БЕЗ исполнения; 5) run; 6) классификация + артефакты.
 */
export function runMlogSandbox(opts: SandboxRunOpts): SandboxRunResult {
  const reasons: string[] = [];
  if (typeof opts.binPath !== 'string' || opts.binPath.trim() === '') {
    reasons.push('mlog-sandbox: MLOG_BIN не задан — песочницу не исполнить (fail-closed, без имитации). Intake: bash scripts/fetch-mlog.sh && export MLOG_BIN=<путь>/mlog-linux-x86_64');
  } else if (!existsSync(opts.binPath)) {
    reasons.push(`mlog-sandbox: бинарь не найден: ${opts.binPath}`);
  }
  if (typeof opts.source !== 'string' || opts.source.trim() === '') {
    reasons.push('source: непустая строка (.mlog-программа)');
  }
  if (reasons.length > 0) throw new SandboxInputError(reasons);

  const root = opts.rootDir ?? join(tmpdir(), 'stapel-sandbox');
  mkdirSync(root, { recursive: true });
  const runDir = mkdtempSync(join(root, 'run-'));
  const prog = join(runDir, 'program.mlog');
  writeFileSync(prog, opts.source, 'utf-8');
  const env = { ...process.env, METALOGOS_DATA_DIR: join(runDir, 'data') };
  const timeout = opts.timeoutMs ?? SPAWN_TIMEOUT_MS;

  const spawn = (args: string[]) => {
    const r = spawnSync(opts.binPath, args, { cwd: runDir, encoding: 'utf-8', timeout, env });
    if (r.error) throw new SandboxRunError(`spawn mlog ${args[0]}: ${r.error.message}`);
    return r;
  };

  const check = spawn(['check', 'program.mlog']);
  if (check.status !== 0) {
    return finish(runDir, 'check_failed', check.status, check.stdout ?? '', check.stderr ?? '');
  }
  if (opts.command === 'check') {
    return finish(runDir, 'ok', 0, check.stdout ?? '', check.stderr ?? '');
  }
  const run = spawn(['run', 'program.mlog']);
  const verdict = classifyRun(run.status, run.stdout ?? '', run.stderr ?? '');
  return finish(runDir, verdict, run.status, run.stdout ?? '', run.stderr ?? '');
}

/** Финализация: обрезка вывода, список артефактов каталога прогона. */
function finish(runDir: string, verdict: SandboxVerdict, rc: number | null, stdout: string, stderr: string): SandboxRunResult {
  const artifacts = readdirSync(runDir, { recursive: true })
    .map((p) => String(p))
    .filter((p) => p !== 'program.mlog' && !p.startsWith('program.mlog'))
    .sort();
  return {
    engine: SANDBOX_ENGINE_ID,
    verdict,
    rc,
    stdout: stdout.slice(0, MAX_STDOUT_BYTES),
    stderr: stderr.slice(0, MAX_STDOUT_BYTES),
    artifacts,
    runDir,
  };
}

/** Прочитать артефакт прогона (карантинное чтение принятого кода). */
export function readArtifact(result: SandboxRunResult, name: string): string {
  if (name.includes('..') || name.startsWith('/')) {
    throw new SandboxInputError(['artifact: имя без ".." и не абсолютное']);
  }
  const full = join(result.runDir, name);
  if (!existsSync(full)) throw new SandboxInputError([`artifact: файл прогона не найден: ${name}`]);
  return readFileSync(full, 'utf-8');
}
