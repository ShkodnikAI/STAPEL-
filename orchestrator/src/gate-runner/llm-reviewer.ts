/**
 * LLM-ревьювер гейта 04 через ModelRouter (W19-002, роль reviewer).
 * Гейт 04 (python) вызывает этот CLI, когда STAPEL_AI_REVIEWER=router:
 * диф от персистентной review-базы до HEAD подаётся ревьюверу, сырой ответ
 * пишется в --output=PATH; классификация ответа (fail-closed W13-001) остаётся
 * в гейте 04 и НЕ меняется этим модулем.
 *
 * Конфигурация — только окружение (секреты не коммитятся):
 * - STAPEL_REVIEW_PROVIDER_BASE_URL — base URL OpenAI-совместимого API;
 * - STAPEL_REVIEW_PROVIDER_KEY_ENV — ИМЯ переменной с ключом (дефолт STAPEL_REVIEW_API_KEY);
 * - STAPEL_REVIEW_MODEL — модель роли reviewer (дефолт stapel-review-1);
 * - STAPEL_REVIEW_TIMEOUT_MS / STAPEL_REVIEW_MAX_TOKENS — таймаут и лимит ответа.
 * Роутер (orchestrator/src/router) используется как есть: manual-режим с одной
 * моделью reviewer, fallback/circuit breaker — семантика W13-00x роутера.
 * Ошибка роутера (ROUTER_EXHAUSTED и т.п.) → непустой exit code: гейт трактует
 * это как FAILED (молчание и авария транспорта ≠ чистое ревью).
 */
import { spawnSync } from 'node:child_process';
import { writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { ModelRouter, type RouterResult } from '../router/router.ts';
import { HttpProvider } from '../router/http-provider.ts';
import type { ChatResponse, ModelRole, Provider } from '../router/types.ts';

export const REVIEWER_ROLE: ModelRole = 'reviewer';

export interface ReviewerEnv {
  baseUrl?: string;
  apiKeyEnv?: string;
  model?: string;
  timeoutMs?: number;
  maxTokens?: number;
}

export function readReviewerEnv(env: NodeJS.ProcessEnv = process.env): ReviewerEnv | null {
  const baseUrl = env.STAPEL_REVIEW_PROVIDER_BASE_URL;
  if (!baseUrl) return null;
  return {
    baseUrl,
    apiKeyEnv: env.STAPEL_REVIEW_PROVIDER_KEY_ENV || 'STAPEL_REVIEW_API_KEY',
    model: env.STAPEL_REVIEW_MODEL || 'stapel-review-1',
    timeoutMs: env.STAPEL_REVIEW_TIMEOUT_MS ? Number(env.STAPEL_REVIEW_TIMEOUT_MS) : 60_000,
    maxTokens: env.STAPEL_REVIEW_MAX_TOKENS ? Number(env.STAPEL_REVIEW_MAX_TOKENS) : 4096,
  };
}

/** Manual-роутер роли reviewer поверх OpenAI-совместимого HTTP-провайдера. */
export function buildReviewerRouter(cfg: ReviewerEnv, env: NodeJS.ProcessEnv = process.env): ModelRouter {
  const provider: Provider = new HttpProvider('review-http', {
    baseUrl: cfg.baseUrl ?? '',
    apiKeyEnv: cfg.apiKeyEnv ?? 'STAPEL_REVIEW_API_KEY',
    timeoutMs: cfg.timeoutMs,
    env: env as Record<string, string | undefined>,
  });
  return new ModelRouter(new Map([['review-http', provider]]), {
    mode: 'manual',
    manual: { reviewer: { provider: 'review-http', model: cfg.model ?? 'stapel-review-1' } },
  });
}

export const REVIEWER_SYSTEM_PROMPT =
  'Ты — ревьювер кода Stapel (гейт 04, fail-closed). Проанализируй диф ниже. ' +
  'Если есть находки — перечисли их списком, каждая с одной строкой обоснования. ' +
  'Если находок нет — ответь ровно одной фразой: No findings. ' +
  'Молчание или пустой ответ недопустимы и трактуются как провал гейта.';

/** Вызов ревьювера через роутер; возвращает сырой текст ответа. */
export async function runLlmReview(router: ModelRouter, diffText: string, maxTokens?: number): Promise<string> {
  const result: RouterResult = await router.execute({
    role: REVIEWER_ROLE,
    messages: [
      { role: 'system', content: REVIEWER_SYSTEM_PROMPT },
      { role: 'user', content: 'Диф для ревью:\n' + diffText },
    ],
    maxTokens,
  });
  const text: ChatResponse['text'] = result.response.text;
  return text;
}

/** Потолок текста дифа для промпта ревьювера (512 KiB): больше — усечение с нотой. */
export const DIFF_CAP_BYTES = 512 * 1024;

/**
 * Диф от базы до HEAD; base=null → патч HEAD-коммита (первичное ревью).
 * В shallow-клонах (CI fetch-depth=1) HEAD выглядит корневым: патч = всё дерево,
 * поэтому maxBuffer поднят, а превышение потолка усекается с явной нотой
 * (ревьювер видит усечение, молча находки не теряются).
 */
export function collectDiff(base: string | null, cwd: string): string {
  const args = base ? ['diff', `${base}..HEAD`] : ['show', '--format=', 'HEAD'];
  const r = spawnSync('git', args, { cwd, encoding: 'utf-8', maxBuffer: 64 * 1024 * 1024 });
  if (r.status !== 0) {
    throw new Error(`git ${args[0]} failed: ${(r.stderr || '').slice(0, 500) || String(r.error ?? 'unknown')}`);
  }
  const out = r.stdout ?? '';
  if (out.length <= DIFF_CAP_BYTES) return out;
  return out.slice(0, DIFF_CAP_BYTES) +
    `\n…[diff truncated: ${String(out.length)} chars > ${String(DIFF_CAP_BYTES)}; остаток доматривать вручную]…\n`;
}

async function cliMain(argv: string[]): Promise<number> {
  const opts: Record<string, string> = {};
  for (const a of argv) {
    const m = a.match(/^--([^=]+)=(.*)$/s);
    if (m) opts[m[1]] = m[2];
  }
  const output = opts.output;
  if (!output) {
    console.error('llm-reviewer: --output=PATH обязателен');
    return 2;
  }
  const cfg = readReviewerEnv();
  if (!cfg) {
    console.error('llm-reviewer: STAPEL_REVIEW_PROVIDER_BASE_URL не задан');
    return 2;
  }
  const cwd = opts.cwd ? resolve(opts.cwd) : process.cwd();
  try {
    const diff = collectDiff(opts.base ? opts.base : null, cwd);
    const router = buildReviewerRouter(cfg);
    const text = await runLlmReview(router, diff, cfg.maxTokens);
    writeFileSync(resolve(output), text, 'utf8');
    console.error(`llm-reviewer: ответ ${text.length} символов записан в ${output}`);
    return 0;
  } catch (e) {
    console.error(`llm-reviewer: ${String(e && (e as Error).message ? (e as Error).message : e)}`);
    return 1;
  }
}

const invokedDirectly = process.argv[1] && resolve(process.argv[1]) === resolve(new URL(import.meta.url).pathname);
if (invokedDirectly) {
  cliMain(process.argv.slice(2)).then(
    (code) => process.exit(code),
    (e) => {
      console.error(`llm-reviewer: ${String(e)}`);
      process.exit(1);
    },
  );
}
