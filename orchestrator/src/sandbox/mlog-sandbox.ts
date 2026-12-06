/**
 * Песочница на нативных гейтах Metalogos (L2, M6): static check до run,
 * capability-профиль allow_carrier для необратимых carriers (fail-closed до действия),
 * исполнение в cwd проекта. Docker не используется (limitations #11).
 */
import { MlogClient, type MlogResult } from '../mlog/client.ts';

export interface SandboxSpec {
  cwd: string;
  allowCarriers?: string[];
}

export function withCapabilityProfile(source: string, allowCarriers: string[]): string {
  if (allowCarriers.length === 0) return source;
  const profiles = allowCarriers.map((c) => `profile capability { allow_carrier: "${c}" }`).join('\n');
  return profiles + '\n' + source;
}

export class MlogSandbox {
  constructor(private client: MlogClient) {}

  async run(spec: SandboxSpec, source: string): Promise<MlogResult> {
    const prepared = withCapabilityProfile(source, spec.allowCarriers ?? []);
    const checked = await this.client.checkSource(prepared);
    if (checked.code !== 0) return checked; // статический отказ до исполнения
    return new MlogClient(this.client.binPath, { cwd: spec.cwd }).runSource(prepared);
  }
}
