/**
 * Локальный компаньон (ТЗ §3): shell + локальные модели (Ollama), строгий allowlist
 * путей, подтверждение критичных действий человеком, журнал всех исходов.
 * Exec и fetch инъектируются для тестов; default exec — spawn без shell.
 */
import { spawn } from 'node:child_process';
import type { CommandRequest, CommandResult, JournalEntry } from './protocol.ts';

export interface CompanionOpts {
  allowPaths: string[];
  approve: (req: CommandRequest) => Promise<boolean>;
  journal: (e: JournalEntry) => void;
  exec?: (req: CommandRequest) => Promise<string>;
  ollamaFetch?: typeof fetch;
  ollamaUrl?: string;
}

const defaultExec = (req: CommandRequest): Promise<string> =>
  new Promise((resolve, reject) => {
    const argv = req.argv ?? [];
    if (argv.length === 0) return reject(new Error('EMPTY_ARGV'));
    const p = spawn(argv[0], argv.slice(1), { cwd: req.paths?.[0], shell: false });
    let out = '';
    let err = '';
    p.stdout.on('data', (d) => (out += d));
    p.stderr.on('data', (d) => (err += d));
    p.on('error', reject);
    p.on('close', (code) => (code === 0 ? resolve(out) : reject(new Error(`EXIT_${code}: ${err}`))));
  });

export class Companion {
  constructor(private opts: CompanionOpts) {}

  private log(req: CommandRequest, outcome: JournalEntry['outcome'], reason?: string): void {
    this.opts.journal({ id: req.id, kind: req.kind, outcome, reason, at: new Date().toISOString() });
  }

  async handle(req: CommandRequest): Promise<CommandResult> {
    const outside = (req.paths ?? []).filter((p) => !this.opts.allowPaths.some((a) => p === a || p.startsWith(a + '/')));
    if (outside.length > 0) {
      const reason = 'REFUSE_PATH: ' + outside.join(',');
      this.log(req, 'refused', reason);
      return { ok: false, reason };
    }
    if (req.critical) {
      const approved = await this.opts.approve(req);
      if (!approved) {
        const reason = 'REFUSE_APPROVAL: critical action not approved by human';
        this.log(req, 'refused', reason);
        return { ok: false, reason };
      }
    }
    try {
      const output = req.kind === 'ollama' ? await this.ollama(req) : await (this.opts.exec ?? defaultExec)(req);
      this.log(req, 'executed');
      return { ok: true, output };
    } catch (e) {
      const reason = String(e);
      this.log(req, 'failed', reason);
      return { ok: false, reason };
    }
  }

  private async ollama(req: CommandRequest): Promise<string> {
    const f = this.opts.ollamaFetch ?? fetch;
    const r = await f(this.opts.ollamaUrl ?? 'http://127.0.0.1:11434/api/generate', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ model: req.model ?? 'qwen2.5-coder:7b', prompt: req.prompt ?? '', stream: false }),
    });
    if (!r.ok) throw new Error('OLLAMA_HTTP_' + r.status);
    const j = (await r.json()) as { response?: string };
    return j.response ?? '';
  }
}
