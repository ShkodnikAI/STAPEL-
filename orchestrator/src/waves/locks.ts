/**
 * Матрица блокировок файлов (L2, B9 / ТЗ §7.2): пересечение target_files →
 * строго последовательно. Права агента: targets не пересекаются с forbidden.
 */

export interface LockConflict {
  ticket: string;
  paths: string[];
}

const norm = (p: string): string => p.replace(/^\.\//, '').replace(/\/+$/, '');

/** glob 'dir/**' → префикс 'dir'; '**' → ''; иначе null (точный путь). */
function globPrefix(p: string): string | null {
  if (p === '**') return '';
  if (p.endsWith('/**')) return p.slice(0, -3);
  return null;
}

function covers(prefix: string, path: string): boolean {
  return prefix === '' || path === prefix || path.startsWith(prefix + '/');
}

function prefixesOverlap(a: string, b: string): boolean {
  return covers(a, b) || covers(b, a);
}

export function pathsIntersect(a: string, b: string): boolean {
  const x = norm(a);
  const y = norm(b);
  const gx = globPrefix(x);
  const gy = globPrefix(y);
  if (gx !== null && gy !== null) return prefixesOverlap(gx, gy);
  if (gx !== null) return covers(gx, y);
  if (gy !== null) return covers(gy, x);
  return x === y || x.startsWith(y + '/') || y.startsWith(x + '/');
}

export function targetsIntersect(a: string[], b: string[]): string[] {
  const hits: string[] = [];
  for (const x of a) {
    for (const y of b) {
      if (pathsIntersect(x, y)) hits.push(x + ' <-> ' + y);
    }
  }
  return hits;
}

/** Права агента: попытка выйти за targets / пересечение с forbidden — отклонение до мержа. */
export function validateTargets(targets: string[], forbidden: string[]): string[] {
  return targetsIntersect(targets, forbidden);
}

export class LockMatrix {
  private holders = new Map<string, string[]>();

  acquire(ticketId: string, targets: string[]): { ok: true } | { ok: false; conflicts: LockConflict[] } {
    const conflicts: LockConflict[] = [];
    for (const [holder, paths] of this.holders) {
      if (holder === ticketId) continue;
      const hits = targetsIntersect(targets, paths);
      if (hits.length) conflicts.push({ ticket: holder, paths: hits });
    }
    if (conflicts.length) return { ok: false, conflicts };
    this.holders.set(ticketId, targets.map(norm));
    return { ok: true };
  }

  release(ticketId: string): void {
    if (!this.holders.has(ticketId)) throw new Error('LOCK_NOT_HELD: ' + ticketId);
    this.holders.delete(ticketId);
  }

  heldBy(ticketId: string): string[] | null {
    return this.holders.get(ticketId) ?? null;
  }

  snapshot(): { ticket: string; targets: string[] }[] {
    return [...this.holders].map(([ticket, targets]) => ({ ticket, targets }));
  }
}
