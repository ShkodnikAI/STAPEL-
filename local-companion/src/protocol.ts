/** Протокол компаньона (ТЗ §3): запросы shell/Ollama, журнал всех исходов. */
export interface CommandRequest {
  id: string;
  kind: 'shell' | 'ollama';
  argv?: string[];
  prompt?: string;
  model?: string;
  paths?: string[];
  critical: boolean;
}

export interface JournalEntry {
  id: string;
  kind: string;
  outcome: 'executed' | 'refused' | 'failed';
  reason?: string;
  at: string;
}

export interface CommandResult {
  ok: boolean;
  output?: string;
  reason?: string;
}
