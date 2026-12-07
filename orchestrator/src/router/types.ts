/** Контракты Model Router (L2). Модель — сменный ресурс (ТЗ §0, §9). */
export type ModelRole =
  | 'planner' | 'coder' | 'reviewer' | 'documenter' | 'researcher' | 'billing-coder' | 'router';

export interface ModelRef {
  provider: string;
  model: string;
}

export interface ChatRequest {
  role: ModelRole;
  messages: { role: 'system' | 'user' | 'assistant'; content: string }[];
  maxTokens?: number;
}

export interface ChatResponse {
  text: string;
  inputTokens: number;
  outputTokens: number;
}

/** status: HTTP-код или 'timeout'/'network'. retryable по ТЗ §9: 429/403/5xx/timeout. */
export class ProviderError extends Error {
  constructor(message: string, public status: number | 'timeout' | 'network', public provider: string) {
    super(message);
    this.name = 'ProviderError';
  }
  get retryable(): boolean {
    return this.status === 'timeout' || this.status === 'network' || this.status === 429 || this.status === 403 || (typeof this.status === 'number' && this.status >= 500);
  }
}

export interface Provider {
  name: string;
  chat(req: ChatRequest, model: string): Promise<ChatResponse>;
}

export type RouterEvent =
  | { type: 'fallback_used'; from: ModelRef; to: ModelRef; reason: string }
  | { type: 'provider_unavailable'; provider: string; reason: string }
  | { type: 'provider_recovered'; provider: string }
  | { type: 'attempt_skipped'; provider: string; reason: 'circuit_open' }
  | { type: 'quota_deferred'; provider: string; resumeAt?: number };

export interface Attempt {
  model: ModelRef;
  ok: boolean;
  skipped?: boolean;
  status?: number | 'timeout' | 'network';
  inputTokens?: number;
  outputTokens?: number;
  error?: string;
}

export class RouterExhaustedError extends Error {
  readonly code = 'ROUTER_EXHAUSTED';
  constructor(public attempts: Attempt[]) {
    super('ROUTER_EXHAUSTED: all providers failed or unavailable');
    this.name = 'RouterExhaustedError';
  }
}

export class ManualMappingMissingError extends Error {
  readonly code = 'MANUAL_MAPPING_MISSING';
  constructor(role: string) {
    super(`MANUAL_MAPPING_MISSING: no manual model mapping for role ${role}`);
    this.name = 'ManualMappingMissingError';
  }
}
