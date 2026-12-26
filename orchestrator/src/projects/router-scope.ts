/**
 * Скоуп моделей на проект (L2, W22-002): «проект → RouterConfig». Отвечает на
 * вопрос владельца 2026-12-26: несколько проектов ОДНОВРЕМЕННО на разных
 * моделях — после наряда да. Контракт ModelRouter (types.ts) не ломается:
 * скоуп — фабрика конфигов и маршрутизаторов поверх существующего класса;
 * провайдеры и circuit breaker не меняются. Без конфигурации проекта действует
 * дефолт инстанса (обратная совместимость). Смена конфига не требует
 * перезапуска: кэш маршрутизаторов сбрасывается на setConfig/clearConfig
 * (паттерн hot-swap W14/W19-005). Расход учитывается в разрезе projectId:
 * BudgetLedger.record({project}) + опциональный UsageJournal (поле project
 * контракта W15-004 уже несёт идентификатор — схема журнала не меняется).
 * Конфиг проекта — сериализуемое подмножество RouterConfig (manual/priority,
 * manual-маппинг роль→ModelRef, chain fallback); quota-трекер — состояние
 * инстанса, в проектную конфигурацию не входит (раскрытие в docs).
 */
import {
  ModelRouter, type RouterConfig, type RouterResult,
} from '../router/router.ts';
import {
  type ChatRequest, type ModelRef, type ModelRole, type Provider, type RouterEvent,
} from '../router/types.ts';
import { BudgetLedger, type UsageRecord } from '../budget/ledger.ts';
import { UsageJournal } from '../budget/journal.ts';

const ROLES: readonly ModelRole[] = [
  'planner', 'coder', 'reviewer', 'documenter', 'researcher', 'billing-coder', 'router',
];

/** Сериализуемая конфигурация моделей проекта (хранится реестром W22-001). */
export interface ProjectRouterConfig {
  mode: 'manual' | 'priority';
  manual?: Partial<Record<ModelRole, ModelRef>>;
  chain?: ModelRef[];
}

export class RouterScopeError extends Error {
  readonly code = 'ROUTER_SCOPE_INVALID';
  constructor(public reasons: string[]) {
    super('ROUTER_SCOPE_INVALID: ' + reasons.join('; '));
    this.name = 'RouterScopeError';
  }
}

function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === 'object' && v !== null && !Array.isArray(v);
}

function isModelRef(v: unknown): v is ModelRef {
  return isRecord(v) &&
    typeof v.provider === 'string' && v.provider.trim() !== '' &&
    typeof v.model === 'string' && v.model.trim() !== '';
}

/** Fail-closed валидация конфигурации: список причин; пусто = валидна. */
export function validateProjectRouterConfig(raw: unknown): string[] {
  if (!isRecord(raw)) return ['конфиг: объект { mode, manual?, chain? }'];
  const errors: string[] = [];
  if (raw.mode !== 'manual' && raw.mode !== 'priority') {
    errors.push(`mode: ожидается 'manual' или 'priority', получено «${String(raw.mode)}»`);
  }
  if (raw.manual !== undefined) {
    if (!isRecord(raw.manual)) {
      errors.push('manual: объект роль → { provider, model }');
    } else {
      for (const [role, ref] of Object.entries(raw.manual)) {
        if (!(ROLES as readonly string[]).includes(role)) {
          errors.push(`manual: неизвестная роль «${role}»`);
        } else if (!isModelRef(ref)) {
          errors.push(`manual.${role}: ожидается { provider, model } — непустые строки`);
        }
      }
    }
  }
  if (raw.chain !== undefined) {
    if (!Array.isArray(raw.chain)) {
      errors.push('chain: массив { provider, model }');
    } else {
      raw.chain.forEach((ref, i) => {
        if (!isModelRef(ref)) errors.push(`chain[${i}]: ожидается { provider, model } — непустые строки`);
      });
    }
  }
  if (raw.mode === 'manual' && raw.manual === undefined) errors.push('manual-режим: требуется маппинг manual');
  if (raw.mode === 'priority' && raw.chain === undefined) errors.push('priority-режим: требуется цепочка chain');
  return errors;
}

export interface UsageAttribution {
  /** Куда писать расход (поле project = projectId). */
  ledger: BudgetLedger;
  /** Опциональный append-only журнал (тот же контракт W15-004). */
  journal?: UsageJournal;
  ticketId: string;
  waveId: string;
}

export interface ProjectRouterScopeOpts {
  onEvent?: (e: RouterEvent) => void;
}

export class ProjectRouterScope {
  private configs = new Map<string, ProjectRouterConfig>();
  private routers = new Map<string, ModelRouter>();
  private readonly defaultRouter: ModelRouter;

  constructor(
    private providers: Map<string, Provider>,
    private defaultConfig: RouterConfig,
    private opts: ProjectRouterScopeOpts = {},
  ) {
    this.defaultRouter = new ModelRouter(providers, defaultConfig, { onEvent: opts.onEvent });
  }

  /** Конфиг проекта; null — проект на дефолте инстанса. */
  getConfig(projectId: string): ProjectRouterConfig | null {
    return this.configs.get(projectId) ?? null;
  }

  /** Установка конфига проекта (hot-swap: кэш маршрутизатора сбрасывается). */
  setConfig(projectId: string, config: unknown): ProjectRouterConfig {
    if (typeof projectId !== 'string' || projectId.trim() === '') {
      throw new RouterScopeError(['projectId: непустая строка']);
    }
    const errors = validateProjectRouterConfig(config);
    if (errors.length > 0) throw new RouterScopeError(errors);
    const frozen = structuredClone(config as ProjectRouterConfig);
    this.configs.set(projectId, frozen);
    this.routers.delete(projectId);
    return frozen;
  }

  /** Сброс конфига: проект снова на дефолте инстанса. */
  clearConfig(projectId: string): void {
    this.configs.delete(projectId);
    this.routers.delete(projectId);
  }

  /** Маршрутизатор проекта: свой конфиг либо дефолт (ленивое создание, кэш). */
  routerFor(projectId: string): ModelRouter {
    const config = this.configs.get(projectId);
    if (!config) return this.defaultRouter;
    let router = this.routers.get(projectId);
    if (!router) {
      router = new ModelRouter(this.providers, {
        mode: config.mode,
        ...(config.manual ? { manual: config.manual } : {}),
        ...(config.chain ? { chain: config.chain } : {}),
        ...(this.defaultConfig.breaker ? { breaker: this.defaultConfig.breaker } : {}),
      }, { onEvent: this.opts.onEvent });
      this.routers.set(projectId, router);
    }
    return router;
  }

  /**
   * Прогон запроса в скоупе проекта + учёт расхода в разрезе projectId.
   * Успех → ledger.record (costUsd считается по prices.json — costFor) и,
   * при наличии, journal.append той же записью. Провал маршрутизатора
   * пробрасывается как есть (эскалация — семантика W13/W19-005).
   */
  async execute(
    projectId: string,
    req: ChatRequest,
    attribution?: UsageAttribution,
  ): Promise<RouterResult> {
    const result = await this.routerFor(projectId).execute(req);
    if (attribution) {
      const attempt = result.attempts.find((a) => a.ok);
      const record: Omit<UsageRecord, 'costUsd' | 'at'> = {
        ticketId: attribution.ticketId,
        waveId: attribution.waveId,
        project: projectId,
        model: result.modelUsed,
        role: req.role,
        inputTokens: attempt?.inputTokens ?? 0,
        outputTokens: attempt?.outputTokens ?? 0,
      };
      const full = attribution.ledger.record(record);
      attribution.journal?.append(full);
    }
    return result;
  }
}
