/**
 * Планировщик параллельной волны (L2, ТЗ §7): DAG → Intersection Check →
 * изолированные worktree параллельно → все гейты зелёные → атомарный мерж.
 * Любой провал/конфликт → волна FAILED + эскалация; частично готовой не бывает.
 */
import { planWave, type WaveTicket } from './planner.ts';
import { LockMatrix, validateTargets } from './locks.ts';
import { createWorktree, commitWorktree, integrateWave, type IntegrateResult } from './worktree.ts';

export interface ParallelTicket extends WaveTicket {
  target_files: string[];
  forbidden_files?: string[];
}

export interface ExecResult {
  gatesPass: boolean;
  detail?: string;
}

export interface ParallelDeps {
  create?: (repo: string, id: string, base: string) => { dir: string; cleanup: () => void };
  commit?: (dir: string, message: string) => string;
  integrate?: (repo: string, shas: string[], message: string) => IntegrateResult;
}

export interface ParallelOpts {
  repo: string;
  base: string;
  waveId: string;
  tickets: ParallelTicket[];
  exec: (ticket: ParallelTicket, dir: string) => Promise<ExecResult>;
  locks?: LockMatrix;
  deps?: ParallelDeps;
}

export interface ParallelResult {
  status: 'DONE' | 'FAILED';
  batches: string[][];
  order: string[];
  merged?: string;
  escalation?: { reason: string; ticket?: string; detail?: unknown };
}

export async function runWaveParallel(opts: ParallelOpts): Promise<ParallelResult> {
  const locks = opts.locks ?? new LockMatrix();
  const create = opts.deps?.create ?? ((r, id, b) => createWorktree(r, id, b));
  const commit = opts.deps?.commit ?? commitWorktree;
  const integrate = opts.deps?.integrate ?? integrateWave;
  const fail = (reason: string, ticket?: string, detail?: unknown): ParallelResult => ({
    status: 'FAILED',
    batches,
    order,
    escalation: { reason, ticket, detail },
  });
  const batches: string[][] = [];
  const order: string[] = [];

  for (const t of opts.tickets) {
    const v = validateTargets(t.target_files, t.forbidden_files ?? []);
    if (v.length) return fail('PERMISSION', t.id, v);
  }
  const plan = planWave(opts.tickets, opts.waveId);
  if (plan.blocked.length) return fail('PLAN_BLOCKED', undefined, plan.blocked);

  const done = new Set<string>();
  const shas: string[] = [];
  const byId = new Map(opts.tickets.map((t) => [t.id, t]));
  let remaining: ParallelTicket[] = plan.order.map((t) => byId.get(t.id)!);
  while (remaining.length) {
    const ready = remaining.filter((t) => t.requires.every((r) => done.has(r)));
    if (!ready.length) return fail('DEADLOCK');
    const batch: ParallelTicket[] = [];
    for (const t of ready) {
      if (locks.acquire(t.id, t.target_files).ok) batch.push(t);
    }
    batches.push(batch.map((t) => t.id));
    const results = await Promise.all(
      batch.map(async (t) => {
        const wt = create(opts.repo, t.id, opts.base);
        try {
          const res = await opts.exec(t, wt.dir);
          const sha = commit(wt.dir, `ticket ${t.id} (wave ${opts.waveId})`);
          return { t, res, sha };
        } finally {
          wt.cleanup();
          locks.release(t.id);
        }
      }),
    );
    for (const r of results) {
      order.push(r.t.id);
      if (!r.res.gatesPass) return fail('GATES_FAILED', r.t.id, r.res.detail);
      shas.push(r.sha);
      done.add(r.t.id);
    }
    remaining = remaining.filter((t) => !done.has(t.id));
  }
  const merged = integrate(opts.repo, shas, `wave ${opts.waveId}: атомарный мерж ${shas.length} нарядов`);
  if (!merged.ok) return fail('CONFLICT', merged.conflict);
  return { status: 'DONE', batches, order, merged: merged.commit };
}
