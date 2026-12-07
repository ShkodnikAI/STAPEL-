/**
 * Model Router (L2, ТЗ §9): manual | priority.
 * Fallback на 429/403/5xx/timeout, circuit breaker, события для UI-уведомлений.
 * Quota-advisor (W13-002): проактивный выбор по квотным окнам в priority-режиме.
 * Smart Router (классификация задач) — отдельным нарядом после M3.
 */
import {
  type ChatRequest, type ChatResponse, type ModelRef, type ModelRole, type Provider,
  type RouterEvent, type Attempt, ProviderError, RouterExhaustedError, ManualMappingMissingError,
} from './types.ts';
import { CircuitRegistry, type BreakerOpts } from './circuit.ts';
import { rankCandidates, type QuotaTracker } from './quota.ts';

export interface RouterConfig {
  mode: 'manual' | 'priority';
  manual?: Partial<Record<ModelRole, ModelRef>>;
  chain?: ModelRef[];
  breaker?: BreakerOpts;
  /** Quota-advisor (W13-002): только priority-режим; manual не затрагивает. */
  quota?: {
    tracker: QuotaTracker;
    /** Оценка задачи в % окна для runway-проверки. */
    estimatedUsagePercent?: number;
    now?: () => number;
  };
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
    const chain = this.config.chain ?? [];
    const q = this.config.quota;
    if (!q || chain.length === 0) return chain;
    const now = (q.now ?? Date.now)();
    // Отчёт на провайдера (первый ref); нет данных → unknown-тир, не исключение.
    const seen = new Set<string>();
    const reports = [];
    for (const ref of chain) {
      if (seen.has(ref.provider)) continue;
      seen.add(ref.provider);
      reports.push(q.tracker.get(ref.provider) ?? { provider: ref.provider, billing: 'usage' as const, windows: [] });
    }
    const ranked = rankCandidates(reports, now, { estimatedUsagePercent: q.estimatedUsagePercent });
    const deferred = new Set(ranked.deferred.map((d) => d.provider));
    for (const d of ranked.deferred) {
      this.onEvent({ type: 'quota_deferred', provider: d.provider, resumeAt: d.resumeAt });
    }
    const order = new Map(ranked.order.map((r, i) => [r.provider, i]));
    return chain
      .filter((ref) => !deferred.has(ref.provider))
      .sort((a, b) => (order.get(a.provider) ?? 0) - (order.get(b.provider) ?? 0));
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
        this.config.quota?.tracker.recordProviderError(ref.provider); // no-op: ошибка ≠ исчерпание квоты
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
