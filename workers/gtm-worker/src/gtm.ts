/**
 * GTM-воркер (L3, M10): копирайтинг только из verified claims с evidence.
 * Маркетинг не может обогнать инженерию: каждое утверждение лендинга цитирует
 * evidence из claims.json; hype без метрики отклоняется (лексикон гейта 08).
 * Права: запись только marketing/**, код и docs read-only. Чистые функции,
 * runtime-зависимостей нет; существование evidence проверяет вызывающая сторона
 * через колбэк exists (изоляция воркера от прямой ФС).
 */

export interface GtmClaim {
  claim: string;
  evidence: string;
  verified_by: string;
}

export interface GtmInput {
  product: string;
  claims: GtmClaim[];
}

export interface GtmFile {
  path: string;
  content: string;
}

export type GtmResult =
  | { status: 'OK'; files: GtmFile[] }
  | { status: 'REJECTED'; errors: string[] }
  | { status: 'NEEDS_INFO'; questions: string[] };

/** Лексикон гейта 08_docs_no_hype: оценочные слова без метрики запрещены. */
export const HYPE_WORDS = ['просто', 'легко', 'очевидно', 'мгновенно', 'надёжно', 'масштабируемо', 'скоро будет', 'высокая производительность', 'прорыв', 'уникальный', 'революционный'];

const METRIC = /[0-9]+[.,][0-9]+|[0-9]+\s*(%|мс|ms|с|сек|мин|час|дн|раз|токен|tok|uptime|p95|p99|rps|req)/i;

/** Hype без метрики в строке → причина; иначе null. */
export function hypeWithoutMetric(line: string): string | null {
  const lower = line.toLowerCase();
  const hit = HYPE_WORDS.find((w) => lower.includes(w));
  if (!hit) return null;
  return METRIC.test(line) ? null : `hype «${hit}» без метрики`;
}

/** Запись разрешена только в marketing/** (гейт прав воркера). */
export function isMarketingPath(path: string): boolean {
  return path.startsWith('marketing/') && !path.includes('..');
}

const CLAIM_LINE = /^- (.+) — evidence: `([^`]+)` \(verified: ([^)]+)\)$/;

/**
 * Генерация лендинга и SEO из verified claims. Пустой список → NEEDS_INFO
 * (маркетингу нечего сказать без инженерии). Каждый claim обязан иметь
 * непустые поля и существующий evidence (opts.exists), без hype без метрики.
 * Выход детерминирован; пути только marketing/landing.md и marketing/seo.json.
 */
export function buildGtm(input: GtmInput, opts: { exists: (path: string) => boolean }): GtmResult {
  if (typeof input.product !== 'string' || input.product.trim() === '') {
    return { status: 'NEEDS_INFO', questions: ['Не указан product: что продвигаем?'] };
  }
  if (!Array.isArray(input.claims) || input.claims.length === 0) {
    return { status: 'NEEDS_INFO', questions: ['Нет verified claims: маркетинг не может обогнать инженерию — сначала подтверждённые возможности'] };
  }
  const errors: string[] = [];
  for (const c of input.claims) {
    if (!c.claim?.trim() || !c.evidence?.trim() || !c.verified_by?.trim()) {
      errors.push(`claim «${c.claim ?? ''}»: пусты claim/evidence/verified_by`);
      continue;
    }
    if (!opts.exists(c.evidence)) errors.push(`claim «${c.claim}»: evidence ${c.evidence} не существует`);
    const hype = hypeWithoutMetric(c.claim);
    if (hype) errors.push(`claim «${c.claim}»: ${hype}`);
  }
  if (errors.length > 0) return { status: 'REJECTED', errors };

  const lines = [
    `# ${input.product}`,
    '',
    '> Черновик GTM (до релиза). Сгенерировано gtm-worker только из verified claims',
    '> (docs/claims.json); каждое утверждение несёт evidence. Маркетинг не обгоняет',
    '> инженерию — гейт 11_gtm_honesty.',
    '',
    '## Возможности (подтверждено)',
    '',
  ];
  for (const c of input.claims) {
    lines.push(`- ${c.claim} — evidence: \`${c.evidence}\` (verified: ${c.verified_by})`);
  }
  lines.push('');
  const landing = lines.join('\n');

  const seo = {
    title: `${input.product} — персональная фабрика софта`,
    description: `${input.product}: ${input.claims.length} подтверждённых возможностей, каждая с evidence в репозитории.`,
    evidence: input.claims.map((c) => c.evidence),
  };

  return {
    status: 'OK',
    files: [
      { path: 'marketing/landing.md', content: landing },
      { path: 'marketing/seo.json', content: JSON.stringify(seo, null, 2) + '\n' },
    ],
  };
}

/**
 * Honesty-проверка готового лендинга (ей же пользуется гейт 11):
 * каждая строка-утверждение «- …» цитирует evidence из claims (файл существует);
 * hype без метрики запрещён в любой строке. Возвращает список нарушений.
 */
export function checkHonesty(markdown: string, claims: GtmClaim[], opts: { exists: (path: string) => boolean }): string[] {
  const evidenceSet = new Set(claims.map((c) => c.evidence));
  const violations: string[] = [];
  const lines = markdown.split('\n');
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const hype = hypeWithoutMetric(line);
    if (hype) violations.push(`строка ${i + 1}: ${hype}`);
    if (!line.startsWith('- ')) continue;
    const m = CLAIM_LINE.exec(line);
    if (!m) {
      violations.push(`строка ${i + 1}: утверждение без evidence-цитаты`);
      continue;
    }
    const evidence = m[2];
    if (!evidenceSet.has(evidence)) violations.push(`строка ${i + 1}: evidence ${evidence} отсутствует в claims.json`);
    else if (!opts.exists(evidence)) violations.push(`строка ${i + 1}: evidence ${evidence} не существует на диске`);
  }
  return violations;
}
