/**
 * Дизайн-Оркестратор (L3, M10): нормализация вывода дизайн-движков в токены
 * палитры DESIGN_SPECS §1 и карту компонентов. Brand guard: off-palette цвета
 * отклоняются (знак и UI — только в утверждённой палитре). Чистые функции,
 * runtime-зависимостей нет; NEEDS_INFO вместо догадок о неизвестных форматах.
 * Адаптеры конкретных движков — отдельные наряды (см. README).
 */

/** Палитра DESIGN_SPECS §1 (утверждена владельцем). HEX — канонический верхний регистр. */
export const PALETTE = {
  brass: '#D3A444',
  'brass-ink': '#A87F2F',
  steel: '#8C8C8C',
  graphite: '#1A1A1A',
  paper: '#F7F5F0',
} as const;

export type TokenName = keyof typeof PALETTE;

/** Канонизация HEX: #RGB → #RRGGBB, регистр верхний; null если не HEX. */
export function canonicalHex(value: string): string | null {
  const m = /^#?([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/.exec(value.trim());
  if (!m) return null;
  let h = m[1].toUpperCase();
  if (h.length === 3) h = h.split('').map((c) => c + c).join('');
  return '#' + h;
}

const HEX_TO_TOKEN = new Map<string, TokenName>(
  (Object.entries(PALETTE) as [TokenName, string][]).map(([name, hex]) => [hex, name]),
);

export interface EngineComponent {
  name: string;
  props?: Record<string, string | number | boolean>;
  tokens?: string[];
}

/** Канонический входной контракт движка (адаптеры приводят вывод движков к нему). */
export interface EngineDesignOutput {
  engine: string;
  colors?: Record<string, string>;
  components?: EngineComponent[];
}

export interface NormalizedComponent {
  name: string;
  props: Record<string, string | number | boolean>;
  tokens: TokenName[];
}

export type NormalizeResult =
  | { status: 'OK'; tokens: Partial<Record<TokenName, string>>; components: NormalizedComponent[] }
  | { status: 'REJECTED'; errors: string[] }
  | { status: 'NEEDS_INFO'; questions: string[] };

const TOKEN_NAMES = Object.keys(PALETTE) as TokenName[];

/**
 * Нормализация: цвета резолвятся в канонические токены по HEX (имя цвета в
 * движке не важно), off-palette → REJECTED с причиной. Компоненты —
 * дедупликация по имени (первое вхождение), сортировка по имени, ссылки на
 * токены валидируются против палитры. Выход детерминирован, вход не мутируется.
 */
export function normalizeDesign(input: unknown): NormalizeResult {
  if (typeof input !== 'object' || input === null || Array.isArray(input)) {
    return { status: 'NEEDS_INFO', questions: ['Вход не объект: нужен контракт EngineDesignOutput { engine, colors?, components? }'] };
  }
  const obj = input as Record<string, unknown>;
  const questions: string[] = [];
  if (typeof obj.engine !== 'string' || obj.engine.trim() === '') {
    questions.push('Не указан engine: какой движок прислал вывод?');
  }
  if (obj.colors !== undefined && (typeof obj.colors !== 'object' || obj.colors === null || Array.isArray(obj.colors))) {
    questions.push('colors: ожидается объект имя → HEX');
  }
  if (obj.components !== undefined && !Array.isArray(obj.components)) {
    questions.push('components: ожидается массив компонентов');
  }
  if (questions.length > 0) return { status: 'NEEDS_INFO', questions };

  const errors: string[] = [];
  const tokens: Partial<Record<TokenName, string>> = {};
  const colors = (obj.colors ?? {}) as Record<string, unknown>;
  for (const name of Object.keys(colors).sort()) {
    const raw = colors[name];
    if (typeof raw !== 'string') {
      errors.push(`color ${name}: значение не строка`);
      continue;
    }
    const hex = canonicalHex(raw);
    if (!hex) {
      errors.push(`color ${name}: «${raw}» не HEX`);
      continue;
    }
    const token = HEX_TO_TOKEN.get(hex);
    if (!token) {
      errors.push(`color ${name}: ${hex} вне палитры DESIGN_SPECS §1 (brand guard)`);
      continue;
    }
    tokens[token] = hex;
  }

  const components: NormalizedComponent[] = [];
  const seen = new Set<string>();
  const rawComponents = (obj.components ?? []) as unknown[];
  for (const rc of rawComponents) {
    if (typeof rc !== 'object' || rc === null || Array.isArray(rc)) {
      errors.push('component: запись не объект');
      continue;
    }
    const c = rc as Record<string, unknown>;
    if (typeof c.name !== 'string' || c.name.trim() === '') {
      errors.push('component: пустое имя');
      continue;
    }
    if (seen.has(c.name)) continue; // дедупликация: первое вхождение
    seen.add(c.name);

    const props: Record<string, string | number | boolean> = {};
    if (c.props !== undefined) {
      if (typeof c.props !== 'object' || c.props === null || Array.isArray(c.props)) {
        errors.push(`component ${c.name}: props не объект`);
        continue;
      }
      const rawProps = c.props as Record<string, unknown>;
      for (const k of Object.keys(rawProps).sort()) {
        const v = rawProps[k];
        if (typeof v === 'string' || typeof v === 'number' || typeof v === 'boolean') props[k] = v;
        else errors.push(`component ${c.name}: prop ${k} не string|number|boolean`);
      }
    }

    const compTokens: TokenName[] = [];
    if (c.tokens !== undefined) {
      if (!Array.isArray(c.tokens)) {
        errors.push(`component ${c.name}: tokens не массив`);
        continue;
      }
      for (const t of c.tokens) {
        if (typeof t === 'string' && (TOKEN_NAMES as string[]).includes(t)) {
          if (!compTokens.includes(t as TokenName)) compTokens.push(t as TokenName);
        } else {
          errors.push(`component ${c.name}: токен «${String(t)}» вне палитры`);
        }
      }
    }
    compTokens.sort();
    components.push({ name: c.name, props, tokens: compTokens });
  }

  if (errors.length > 0) return { status: 'REJECTED', errors };
  components.sort((a, b) => (a.name < b.name ? -1 : a.name > b.name ? 1 : 0));
  const orderedTokens: Partial<Record<TokenName, string>> = {};
  for (const t of TOKEN_NAMES) if (tokens[t] !== undefined) orderedTokens[t] = tokens[t];
  return { status: 'OK', tokens: orderedTokens, components };
}
