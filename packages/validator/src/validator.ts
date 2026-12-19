/**
 * Общий пакет валидации JSON-схем контрактов Stapel (подмножество draft-07,
 * достаточное для machine-graph-v1 и ticket-v1). Без внешних зависимостей.
 * Ошибка валидации наряда/графа = SCHEMA_VALIDATION_FAILED (ТЗ Раздел 1.2).
 *
 * Подключается как исходник тонкими обёртками уровней (W19-003, ТЗ Раздел 5):
 * L1 — client/src/schemas/validator.ts (UX-валидация; клиент не граница безопасности),
 * L2 — orchestrator/src/schemas/validator.ts (серверная перепроверка).
 * Уровни не смешиваются: пакет не знает о вызывающих и не имеет runtime-зависимостей.
 */
export interface ValidationIssue {
  path: string;
  message: string;
}

export class SchemaValidationError extends Error {
  readonly code = 'SCHEMA_VALIDATION_FAILED';
  constructor(public readonly issues: ValidationIssue[]) {
    super('SCHEMA_VALIDATION_FAILED: ' + issues.map((i) => `${i.path}: ${i.message}`).join('; '));
    this.name = 'SchemaValidationError';
  }
}

export type Schema = { [key: string]: any };

const TYPE_CHECKS: { [t: string]: (v: unknown) => boolean } = {
  object: (v) => typeof v === 'object' && v !== null && !Array.isArray(v),
  array: (v) => Array.isArray(v),
  string: (v) => typeof v === 'string',
  integer: (v) => typeof v === 'number' && Number.isInteger(v),
  number: (v) => typeof v === 'number' && Number.isFinite(v),
  boolean: (v) => typeof v === 'boolean',
  null: (v) => v === null,
};

export function validate(value: unknown, schema: Schema, path = '$'): ValidationIssue[] {
  const issues: ValidationIssue[] = [];
  const add = (message: string) => issues.push({ path, message });

  const t = schema.type;
  const types: string[] = Array.isArray(t) ? t : t ? [t] : [];
  if (types.length && !types.some((tt) => TYPE_CHECKS[tt]?.(value))) {
    add(`type ${value === null ? 'null' : Array.isArray(value) ? 'array' : typeof value} not in [${types.join(', ')}]`);
    return issues;
  }
  if ('const' in schema && value !== schema.const) add(`const mismatch: expected ${JSON.stringify(schema.const)}`);
  if ('enum' in schema && !schema.enum.includes(value)) add(`${JSON.stringify(value)} not in enum`);
  if (typeof value === 'string' && schema.pattern && !new RegExp(schema.pattern).test(value)) {
    add(`"${value}" fails pattern ${schema.pattern}`);
  }
  if (typeof value === 'number') {
    if ('minimum' in schema && value < schema.minimum) add(`${value} < minimum ${schema.minimum}`);
    if ('maximum' in schema && value > schema.maximum) add(`${value} > maximum ${schema.maximum}`);
  }
  if (TYPE_CHECKS.object(value)) {
    const obj = value as { [k: string]: unknown };
    for (const r of schema.required ?? []) if (!(r in obj)) add(`missing required property "${r}"`);
    const props: { [k: string]: Schema } = schema.properties ?? {};
    if (schema.additionalProperties === false) {
      for (const k of Object.keys(obj)) if (!(k in props)) add(`additional property "${k}" not allowed`);
    }
    for (const [k, v] of Object.entries(obj)) if (k in props) issues.push(...validate(v, props[k], `${path}.${k}`));
  }
  if (Array.isArray(value)) {
    if ('minItems' in schema && value.length < schema.minItems) add(`length ${value.length} < minItems ${schema.minItems}`);
    if (schema.items) value.forEach((v, i) => issues.push(...validate(v, schema.items, `${path}[${i}]`)));
  }
  return issues;
}

export function assertValid(value: unknown, schema: Schema, path = '$'): void {
  const issues = validate(value, schema, path);
  if (issues.length) throw new SchemaValidationError(issues);
}
