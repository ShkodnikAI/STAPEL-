/** Circuit Breaker на провайдера (ТЗ §9): провайдер помечается недоступным, задача продолжается на резерве. */
export interface BreakerOpts {
  failureThreshold?: number;
  cooldownMs?: number;
  now?: () => number;
}

export class CircuitBreaker {
  private failures = 0;
  private openedAt = 0;
  private state: 'closed' | 'open' | 'half-open' = 'closed';
  private threshold: number;
  private cooldown: number;
  private now: () => number;

  constructor(opts: BreakerOpts = {}) {
    this.threshold = opts.failureThreshold ?? 3;
    this.cooldown = opts.cooldownMs ?? 30_000;
    this.now = opts.now ?? Date.now;
  }

  allow(): boolean {
    if (this.state === 'closed') return true;
    if (this.state === 'open') {
      if (this.now() - this.openedAt >= this.cooldown) {
        this.state = 'half-open';
        return true;
      }
      return false;
    }
    return true; // half-open: одна пробная попытка
  }

  recordSuccess(): boolean {
    const recovered = this.state !== 'closed';
    this.state = 'closed';
    this.failures = 0;
    return recovered;
  }

  /** Возвращает true, если провайдер только что открыт (событие provider_unavailable). */
  recordFailure(): boolean {
    if (this.state === 'half-open') {
      this.state = 'open';
      this.openedAt = this.now();
      return true;
    }
    this.failures += 1;
    if (this.failures >= this.threshold) {
      this.state = 'open';
      this.openedAt = this.now();
      return true;
    }
    return false;
  }

  get currentState(): 'closed' | 'open' | 'half-open' {
    return this.state;
  }
}

export class CircuitRegistry {
  private breakers = new Map<string, CircuitBreaker>();
  constructor(private opts: BreakerOpts = {}) {}
  get(provider: string): CircuitBreaker {
    let b = this.breakers.get(provider);
    if (!b) {
      b = new CircuitBreaker(this.opts);
      this.breakers.set(provider, b);
    }
    return b;
  }
}
