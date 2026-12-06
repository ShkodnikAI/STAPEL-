/**
 * HTTP-провайдер OpenAI-совместимого API (L2). Секрет — только из env по имени
 * переменной; в сообщения ошибок и логи ключ не попадает. Таймаут → 'timeout' (retryable).
 */
import type { ChatRequest, ChatResponse, Provider } from './types.ts';
import { ProviderError } from './types.ts';

export interface HttpProviderOpts {
  baseUrl: string;
  apiKeyEnv: string;
  timeoutMs?: number;
  fetchImpl?: typeof fetch;
  env?: Record<string, string | undefined>;
}

export class HttpProvider implements Provider {
  constructor(public name: string, private opts: HttpProviderOpts) {}

  async chat(req: ChatRequest, model: string): Promise<ChatResponse> {
    const env = this.opts.env ?? process.env;
    const key = env[this.opts.apiKeyEnv];
    if (!key) {
      throw new ProviderError(`SECRET_MISSING: env ${this.opts.apiKeyEnv} not set`, 401, this.name);
    }
    const fetchFn = this.opts.fetchImpl ?? fetch;
    let res: Response;
    try {
      res = await fetchFn(this.opts.baseUrl + '/chat/completions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${key}` },
        body: JSON.stringify({ model, messages: req.messages, max_tokens: req.maxTokens }),
        signal: AbortSignal.timeout(this.opts.timeoutMs ?? 30_000),
      });
    } catch {
      throw new ProviderError(`provider ${this.name}: timeout or network error`, 'timeout', this.name);
    }
    if (!res.ok) {
      throw new ProviderError(`provider ${this.name}: HTTP ${res.status}`, res.status, this.name);
    }
    const data = (await res.json()) as {
      choices?: { message?: { content?: string } }[];
      usage?: { prompt_tokens?: number; completion_tokens?: number };
    };
    return {
      text: data.choices?.[0]?.message?.content ?? '',
      inputTokens: data.usage?.prompt_tokens ?? 0,
      outputTokens: data.usage?.completion_tokens ?? 0,
    };
  }
}
