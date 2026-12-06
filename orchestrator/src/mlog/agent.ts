/**
 * Агентный шаг Стапеля на Metalogos (L2): .mlog с НАТИВНЫМ llm-блоком
 * (providers/failover/circuit_breaker — SmartRouter, наряд №4), learnable pattern
 * с context_strategy: compress (ADR-0055). Секреты — только env() mlog (нативная
 * секрет-опакость). Markdown-срез передаётся context-литералом до доработки MX-001.
 */
import { MlogClient, type MlogResult } from './client.ts';

export interface ProviderSpec {
  alias: string;
  provider: string;
  keyEnv?: string;
  url?: string;
  model?: string;
}

export interface AgentSpec {
  role: string;
  task: string;
  contextMarkdown?: string;
  prompt?: string;
  modelAlias?: string;
  providers?: ProviderSpec[];
  defaultModel?: string;
  circuitThreshold?: number;
  timeoutSecs?: number;
  maxContextTokens?: number;
  contextStrategy?: 'none' | 'auto' | 'compress';
}

const esc = (s: string): string => s.replace(/\\/g, '\\\\').replace(/"/g, '\\"').replace(/\n/g, '\\n');

export function buildAgentSource(spec: AgentSpec): string {
  const lines: string[] = [];
  if (spec.providers && spec.providers.length > 0) {
    const entries = spec.providers
      .map((p) => {
        let e = `{ alias: ${p.alias}, provider: ${p.provider}`;
        if (p.keyEnv) e += `, key: env("${esc(p.keyEnv)}")`;
        if (p.url) e += `, url: "${esc(p.url)}"`;
        if (p.model) e += `, model: "${esc(p.model)}"`;
        return e + ' }';
      })
      .join(', ');
    const def = spec.defaultModel ?? spec.providers[0].model ?? spec.providers[0].alias;
    lines.push(
      `llm { providers: [${entries}], default_model: "${esc(def)}", failover: auto, circuit_breaker: ${spec.circuitThreshold ?? 3}, timeout: ${spec.timeoutSecs ?? 30} }`,
    );
  }
  lines.push('learnable pattern Agent(task: String) -> String {');
  lines.push(`  prompt: "${esc(spec.prompt ?? `Выполни задачу роли ${spec.role}: ${spec.task}`)}"`);
  if (spec.contextMarkdown) lines.push(`  context: "${esc(spec.contextMarkdown)}"`);
  lines.push(`  context_strategy: ${spec.contextStrategy ?? 'compress'}`);
  lines.push(`  max_context_tokens: ${spec.maxContextTokens ?? 2000}`);
  if (spec.modelAlias) lines.push(`  model: "${esc(spec.modelAlias)}"`);
  lines.push('}');
  lines.push(`flow Main { input: String = "${esc(spec.task)}" -> Agent -> output }`);
  return lines.join('\n') + '\n';
}

/** Детерминированный шаг без LLM: склейка Markdown-среза и задачи (для тестов и дебага). */
export function buildPrepareSource(contextMarkdown: string, task: string): string {
  return [
    `entity ctx: String = "${esc(contextMarkdown)}"`,
    '',
    'pattern Prepare(t: String) -> String { return ctx + "\\n" + t }',
    '',
    `flow Main { input: String = "${esc(task)}" -> Prepare -> output }`,
    '',
  ].join('\n');
}

export class AgentRunner {
  constructor(private client: MlogClient) {}
  run(spec: AgentSpec): Promise<MlogResult> {
    return this.client.runSource(buildAgentSource(spec));
  }
  check(spec: AgentSpec): Promise<MlogResult> {
    return this.client.checkSource(buildAgentSource(spec));
  }
  runPrepare(contextMarkdown: string, task: string): Promise<MlogResult> {
    return this.client.runSource(buildPrepareSource(contextMarkdown, task));
  }
}
