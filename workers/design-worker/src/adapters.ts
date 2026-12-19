/**
 * Контракт адаптеров дизайн-движков (L3, W18-005): сырой вывод движка →
 * канонический EngineDesignOutput (M10-001) → normalizeDesign (design.ts НЕ
 * меняется: нормализатор и brand guard работают как раньше). Ошибки типизированы:
 * мусорный вход адаптера → AdapterInputError (на сервере — NEEDS_INFO 400);
 * неизвестный движок → NEEDS_INFO (вопрос владельцу, ТЗ S5); off-palette цвета
 * проходят сквозь адаптер и отклоняются brand guard'ом нормализатора (REJECTED).
 * Реестр + первый референсный адаптер — детерминированный локальный генератор
 * на токенах DESIGN_SPECS §1, БЕЗ внешних зависимостей (runtime-зависимостей нет;
 * ни Date.now, ни random — одинаковый вход даёт одинаковый EngineDesignOutput).
 * Внешние движки не реализуются до выбора владельца (NEEDS_INFO в наряде).
 */
import {
  PALETTE, normalizeDesign,
  type EngineDesignOutput, type EngineComponent, type NormalizeResult, type TokenName,
} from './design.ts';

export interface DesignEngineAdapter {
  /** Идентификатор движка для реестра и POST /adapt (непустая строка). */
  readonly id: string;
  /** Человекочитаемое описание (что за движок и какой сырой формат ждёт). */
  readonly description: string;
  /**
   * Сырой вывод движка → канонический EngineDesignOutput.
   * Мусорный/неполный вход → AdapterInputError со списком вопросов (fail-closed).
   */
  toEngineOutput(raw: unknown): EngineDesignOutput;
}

/** Ошибка входа адаптера: код ADAPTER_NEEDS_INFO + вопросы (детерминированные). */
export class AdapterInputError extends Error {
  readonly code = 'ADAPTER_NEEDS_INFO';
  constructor(public questions: string[]) {
    super('ADAPTER_NEEDS_INFO: ' + questions.join('; '));
    this.name = 'AdapterInputError';
  }
}

export interface AdapterRegistry {
  get(engineId: string): DesignEngineAdapter | undefined;
  ids(): string[];
}

/**
 * Реестр адаптеров. Дубликат id отклоняется при создании (fail-fast):
 * идентификатор движка обязан быть однозначным для POST /adapt.
 */
export function createAdapterRegistry(
  adapters: readonly DesignEngineAdapter[] = [REFERENCE_ADAPTER],
): AdapterRegistry {
  const byId = new Map<string, DesignEngineAdapter>();
  for (const a of adapters) {
    if (byId.has(a.id)) throw new Error(`ADAPTER_DUPLICATE_ID: ${a.id}`);
    byId.set(a.id, a);
  }
  return {
    get: (engineId: string) => byId.get(engineId),
    ids: () => [...byId.keys()],
  };
}

function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === 'object' && v !== null && !Array.isArray(v);
}

/** Компоненты референсного генератора: базовый каркас на токенах DESIGN_SPECS §1. */
const REFERENCE_FIXED_COMPONENTS: ReadonlyArray<{ name: string; tokens: TokenName[] }> = [
  { name: 'AppShell', tokens: ['graphite', 'paper'] },
  { name: 'BrandMark', tokens: ['brass', 'brass-ink'] },
  { name: 'Wordmark', tokens: ['steel'] },
];

const REFERENCE_MAX_SECTIONS = 8;

/**
 * Референсный адаптер (id 'reference-local'): детерминированный локальный
 * генератор на токенах палитры DESIGN_SPECS §1. Сырой формат:
 * { sections?: integer 1..8 (по умолчанию 3), colors?: объект имя → HEX }.
 * Палитра §1 выдаётся полностью; raw.colors проходит СКВОЗЬ без фильтрации —
 * off-palette HEX отклоняет brand guard нормализатора (REJECTED), адаптер
 * палитру не подменяет. Секции — SectionPanel-1..N (paper/graphite).
 */
export const REFERENCE_ADAPTER: DesignEngineAdapter = {
  id: 'reference-local',
  description: 'Детерминированный локальный генератор на токенах DESIGN_SPECS §1 (без внешних зависимостей)',
  toEngineOutput(raw: unknown): EngineDesignOutput {
    if (raw === undefined) raw = {};
    if (!isRecord(raw)) {
      throw new AdapterInputError(['raw: ожидается объект { sections?, colors? } (референсный локальный генератор)']);
    }
    let sections = 3;
    if (raw.sections !== undefined) {
      if (typeof raw.sections !== 'number' || !Number.isInteger(raw.sections) ||
          raw.sections < 1 || raw.sections > REFERENCE_MAX_SECTIONS) {
        throw new AdapterInputError([`sections: целое число 1..${REFERENCE_MAX_SECTIONS} (получено «${String(raw.sections)}»)`]);
      }
      sections = raw.sections;
    }
    let colors: Record<string, string> = { ...PALETTE };
    if (raw.colors !== undefined) {
      if (!isRecord(raw.colors)) {
        throw new AdapterInputError(['colors: ожидается объект имя → HEX']);
      }
      for (const [name, value] of Object.entries(raw.colors)) {
        if (typeof value !== 'string') {
          throw new AdapterInputError([`colors.${name}: значение не строка`]);
        }
        colors[name] = value; // сквозная передача: палитру проверяет brand guard нормализатора
      }
    }
    const components: EngineComponent[] = REFERENCE_FIXED_COMPONENTS.map((c) => ({
      name: c.name,
      tokens: [...c.tokens],
    }));
    for (let i = 1; i <= sections; i += 1) {
      components.push({ name: `SectionPanel-${i}`, props: { index: i }, tokens: ['graphite', 'paper'] });
    }
    return { engine: 'reference-local', colors, components };
  },
};

/**
 * Полный цикл адаптации: реестр → адаптер → нормализатор. Возвращает
 * NormalizeResult (OK/REJECTED/NEEDS_INFO) — семантика design.ts не меняется;
 * адаптерные вопросы становятся NEEDS_INFO, в т.ч. неизвестный движок
 * (подключение внешних — только после выбора владельца, ТЗ S5).
 */
export function adaptDesign(registry: AdapterRegistry, engineId: unknown, raw: unknown): NormalizeResult {
  if (typeof engineId !== 'string' || engineId.trim() === '') {
    return { status: 'NEEDS_INFO', questions: ['engine: непустая идентификатор-строка — какой движок прислал вывод?'] };
  }
  const adapter = registry.get(engineId);
  if (!adapter) {
    return {
      status: 'NEEDS_INFO',
      questions: [`Неизвестный движок «${engineId}». Реестр: ${registry.ids().join(', ')}. Внешние движки подключаются после выбора владельца (ТЗ S5).`],
    };
  }
  let output: EngineDesignOutput;
  try {
    output = adapter.toEngineOutput(raw);
  } catch (e) {
    if (e instanceof AdapterInputError) return { status: 'NEEDS_INFO', questions: e.questions };
    throw e;
  }
  return normalizeDesign(output);
}
