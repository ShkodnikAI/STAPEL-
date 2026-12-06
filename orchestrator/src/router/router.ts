/**
 * Model Router (L2, ТЗ §9): manual | priority.
 * Fallback на 429/403/5xx/timeout, circuit breaker, события для UI-уведомлений.
 * Smart Router (классификация задач) — отдельным нарядом после M3.
 */
import {
  type ChatRequest, type ChatResponse, type ModelRef, type ModelRole, type Provider,
  type RouterEvent, type Attempt, ProviderError, RouterExhaustedError, ManualMappingMissingError,
} from './types.ts';
import { CircuitRegistry, type BreakerOpts } from './circuit.ts';

export interface RouterConfig {
  mode: 'manual' | 'priority';
  manual?: Partial<Record<ModelRole, ModelRef>>;
  chain?: ModelRef[];
  breaker?: BreakerOpts;
}

export interface RouterResult {
  response: ChatResponse;
  modelUsed: ModelRef;
  attempts: Attempt[];
}

export class ModelRouter {
  private registry: CircuitRegistry;
  private onEvent: (e: RouterEvent) => void;

  constructor(
    private providers: Map<string, Provider>,
    private config: RouterConfig,
    opts: { onEvent?: (e: RouterEvent) => void } = {},
  ) {
    this.registry = new CircuitRegistry(config.breaker);
    this.onEvent = opts.onEvent ?? (() => {});
  }

  candidates(role: ModelRole): ModelRef[] {
    if (this.config.mode === 'manual') {
      const ref = this.config.manual?.[role];
      if (!ref) throw new ManualMappingMissingError(role);
      return [ref];
    }
    return this.config.chain ?? [];
  }

  async execute(req: ChatRequest): Promise<RouterResult> {
    const chain = this.candidates(req.role);
    const attempts: Attempt[] = [];
    for (let i = 0; i < chain.length; i++) {
      const ref = chain[i];
      const breaker = this.registry.get(ref.provider);
      if (!breaker.allow()) {
        attempts.push({ model: ref, ok: false, skipped: true, error: 'circuit_open' });
        this.onEvent({ type: 'attempt_skipped', provider: ref.provider, reason: 'circuit_open' });
        continue;
      }
      const provider = this.providers.get(ref.provider);
      if (!provider) {
        attempts.push({ model: ref, ok: false, error: 'provider_not_registered' });
        continue;
      }
      try {
        const response = await provider.chat(req, ref.model);
        const recovered = breaker.recordSuccess();
        if (recovered) this.onEvent({ type: 'provider_recovered', provider: ref.provider });
        attempts.push({ model: ref, ok: true, inputTokens: response.inputTokens, outputTokens: response.outputTokens });
        return { response, modelUsed: ref, attempts };
      } catch (e) {
        const pe = e instanceof ProviderError ? e : new ProviderError(String(e), 'network', ref.provider);
        const opened = breaker.recordFailure();
        if (opened) this.onEvent({ type: 'provider_unavailable', provider: ref.provider, reason: String(pe.status) });
        attempts.push({ model: ref, ok: false, status: pe.status, error: pe.message });
        if (!pe.retryable) throw pe; // 400/401 и прочие не-retryable: стоп, эскалация
        const next = chain[i + 1];
        if (next) this.onEvent({ type: 'fallback_used', from: ref, to: next, reason: String(pe.status) });
      }
    }
    throw new RouterExhaustedError(attempts);
  }
}
