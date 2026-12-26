/**
 * Боевой дизайн-движок `mlog-internal` (L3, W21-001): внутренний генератор на
 * компонентах Metalogos — решение владельца 2026-12-26 (issue #9, ТЗ S5).
 *
 * Как работает: адаптер строит .mlog-программу из токенов палитры DESIGN_SPECS §1
 * и карты компонентов (каркас W18-005 + SectionPanel-1..N), прогоняет её через
 * РЕАЛЬНЫЙ релизный бинарь Metalogos (`mlog check` → `mlog run`, MLOG_BIN —
 * scripts/fetch-mlog.sh, пин intake v0.43.0) и разбирает строки вывода
 * `TOKEN <имя> <HEX>` / `COMPONENT <имя> <токены…>` в канонический
 * EngineDesignOutput (M10-001). Дальше — штатный normalizeDesign: brand guard
 * и семантика OK/REJECTED/NEEDS_INFO не меняются (design.ts/adapters.ts не тронуты).
 *
 * Fail-closed: без MLOG_BIN (или бинарь отсутствует) — AdapterInputError →
 * NEEDS_INFO с явным вопросом, НИКАКОЙ имитации вывода движка. Провал check/run
 * — MlogEngineError (fail-loud), не тихий fallback на локальную генерацию.
 * Изоляция L3: MlogClient оркестратора (L2) не импортируется — spawnSync бинаря
 * на месте, runtime-зависимостей нет. Детерминизм: ни Date.now, ни random —
 * одинаковый вход даёт одинаковый EngineDesignOutput (секции → панели 1..N).
 */
import { spawnSync } from 'node:child_process';
import { existsSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { PALETTE, type EngineComponent, type EngineDesignOutput, type TokenName } from './design.ts';
import { AdapterInputError, type DesignEngineAdapter } from './adapters.ts';

export const MLOG_ENGINE_ID = 'mlog-internal';

/** Предел секций — как у референсного адаптера (каркас W18-005). */
export const MLOG_MAX_SECTIONS = 8;

const SPAWN_TIMEOUT_MS = 30_000;

/** Ошибка исполнения движка: код MLOG_ENGINE_FAILED + причина (fail-loud). */
export class MlogEngineError extends Error {
  readonly code = 'MLOG_ENGINE_FAILED';
  constructor(message: string) {
    super(`MLOG_ENGINE_FAILED: ${message}`);
    this.name = 'MlogEngineError';
  }
}

function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === 'object' && v !== null && !Array.isArray(v);
}

/**
 * .mlog-программа движка: design-spec строкой (TOKEN/COMPONENT) → Validate → output.
 * Содержимое — палитра §1 и карта компонентов; секции определяют SectionPanel-1..N.
 */
export function buildDesignProgram(sections: number): string {
  const lines: string[] = [];
  for (const [name, hex] of Object.entries(PALETTE)) lines.push(`TOKEN ${name} ${hex}`);
  lines.push('COMPONENT AppShell graphite,paper');
  lines.push('COMPONENT BrandMark brass,brass-ink');
  lines.push('COMPONENT Wordmark steel');
  for (let i = 1; i <= sections; i += 1) lines.push(`COMPONENT SectionPanel-${i} graphite,paper`);
  const spec = lines.join('\\n');
  return [
    '// mlog-internal design engine (W21-001): design-spec DESIGN_SPECS §1 → EngineDesignOutput',
    `entity design_spec: String = "${spec}"`,
    '',
    'pattern Validate(s: String) -> String {',
    '  return s',
    '}',
    '',
    'flow Main { input: String = design_spec -> Validate -> output }',
    '',
  ].join('\n');
}

/** Разбор вывода `mlog run`: TOKEN/COMPONENT-строки → colors/components. */
export function parseEngineStdout(stdout: string): {
  colors: Record<string, string>;
  components: EngineComponent[];
} {
  const colors: Record<string, string> = {};
  const components: EngineComponent[] = [];
  for (const rawLine of stdout.split('\n')) {
    const line = rawLine.trim();
    if (line === '') continue;
    if (line.startsWith('TOKEN ')) {
      const parts = line.split(/\s+/);
      if (parts.length !== 3) throw new MlogEngineError(`строка вывода не TOKEN <имя> <HEX>: «${line}»`);
      colors[parts[1]] = parts[2];
      continue;
    }
    if (line.startsWith('COMPONENT ')) {
      const rest = line.slice('COMPONENT '.length);
      const sp = rest.indexOf(' ');
      if (sp < 0) throw new MlogEngineError(`строка вывода не COMPONENT <имя> <токены>: «${line}»`);
      const name = rest.slice(0, sp);
      const tokens = rest.slice(sp + 1).split(',').map((t) => t.trim()).filter((t) => t !== '');
      components.push({ name, tokens });
      continue;
    }
    throw new MlogEngineError(`неизвестная строка вывода движка: «${line}»`);
  }
  if (Object.keys(colors).length === 0) throw new MlogEngineError('вывод движка пуст: нет TOKEN-строк');
  if (components.length === 0) throw new MlogEngineError('вывод движка пуст: нет COMPONENT-строк');
  return { colors, components };
}

export interface MlogAdapterOpts {
  /** Путь к бинарю mlog; по умолчанию — process.env.MLOG_BIN. */
  binPath?: string;
}

/**
 * Фабрика адаптера (binPath инжектируется — тестируем отказ без бинаря).
 * MLOG_BIN не задан/отсутствует → AdapterInputError (NEEDS_INFO), имитации нет.
 */
export function createMlogInternalAdapter(opts: MlogAdapterOpts = {}): DesignEngineAdapter {
  const bin = opts.binPath ?? process.env.MLOG_BIN ?? '';
  return {
    id: MLOG_ENGINE_ID,
    description:
      'Внутренний дизайн-движок на компонентах Metalogos: .mlog-программа из токенов DESIGN_SPECS §1 исполняется релизным бинарём (MLOG_BIN, пин intake v0.43.0), вывод TOKEN/COMPONENT → EngineDesignOutput',
    toEngineOutput(raw: unknown): EngineDesignOutput {
      if (bin === '' || !existsSync(bin)) {
        throw new AdapterInputError([
          'mlog-internal: MLOG_BIN не задан или бинарь отсутствует — движок не исполнить (fail-closed, без имитации). Intake: bash scripts/fetch-mlog.sh && export MLOG_BIN=<путь>/mlog-linux-x86_64',
        ]);
      }
      if (raw === undefined) raw = {};
      if (!isRecord(raw)) {
        throw new AdapterInputError(['raw: ожидается объект { sections?, colors? } (движок mlog-internal)']);
      }
      let sections = 3;
      if (raw.sections !== undefined) {
        if (typeof raw.sections !== 'number' || !Number.isInteger(raw.sections) ||
            raw.sections < 1 || raw.sections > MLOG_MAX_SECTIONS) {
          throw new AdapterInputError([`sections: целое число 1..${MLOG_MAX_SECTIONS} (получено «${String(raw.sections)}»)`]);
        }
        sections = raw.sections;
      }
      let extraColors: Record<string, string> | undefined;
      if (raw.colors !== undefined) {
        if (!isRecord(raw.colors)) {
          throw new AdapterInputError(['colors: ожидается объект имя → HEX']);
        }
        extraColors = {};
        for (const [name, value] of Object.entries(raw.colors)) {
          if (typeof value !== 'string') {
            throw new AdapterInputError([`colors.${name}: значение не строка`]);
          }
          extraColors[name] = value; // сквозная передача: палитру проверяет brand guard нормализатора
        }
      }

      const dir = mkdtempSync(join(tmpdir(), 'stapel-mlog-design-'));
      try {
        const prog = join(dir, 'design-engine.mlog');
        writeFileSync(prog, buildDesignProgram(sections), 'utf-8');
        const check = spawnSync(bin, ['check', prog], { encoding: 'utf-8', timeout: SPAWN_TIMEOUT_MS });
        if (check.error) throw new MlogEngineError(`spawn mlog check: ${check.error.message}`);
        if (check.status !== 0) {
          throw new MlogEngineError(`mlog check отклонил программу движка (rc=${check.status}): ${(check.stdout + check.stderr).trim().slice(0, 500)}`);
        }
        const run = spawnSync(bin, ['run', prog], { encoding: 'utf-8', timeout: SPAWN_TIMEOUT_MS });
        if (run.error) throw new MlogEngineError(`spawn mlog run: ${run.error.message}`);
        if (run.status !== 0) {
          throw new MlogEngineError(`mlog run завершился отказом (rc=${run.status}): ${(run.stdout + run.stderr).trim().slice(0, 500)}`);
        }
        const out = parseEngineStdout(run.stdout);
        const colors = { ...out.colors, ...(extraColors ?? {}) };
        return { engine: MLOG_ENGINE_ID, colors, components: out.components };
      } finally {
        rmSync(dir, { recursive: true, force: true });
      }
    },
  };
}

/** Адаптер по умолчанию (MLOG_BIN из окружения) — для реестра сервера. */
export const MLOG_INTERNAL_ADAPTER: DesignEngineAdapter = createMlogInternalAdapter();

/** Тип-страховка: имена токенов программы — только палитра §1. */
export const MLOG_TOKEN_NAMES: readonly TokenName[] = Object.keys(PALETTE) as TokenName[];
