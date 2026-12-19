/**
 * Hot-Swap (L2, ТЗ строка 197): пауза → смена модели/памяти/песочницы →
 * продолжение с того же места. Сессия фабрики связывает router + ledger + память.
 */
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { MarkdownMemory } from './markdown.ts';
import { BudgetLedger } from '../budget/ledger.ts';
import { ModelRouter, type RouterResult } from '../router/router.ts';
import type { ChatRequest } from '../router/types.ts';
import { createCheckpoint, verifyCheckpoint, type CheckpointManifest, type VerifyResult } from './checkpoint.ts';
import { MemoryHygiene } from './hygiene.ts';

export interface SessionCursor {
  step: number;
  ticketId: string;
  waveId: string;
  project: string;
}

/**
 * Типизированный провал verify чекпоинта (W14-001 → W19-005): вызывающий видит
 * ошибку типом, а не разбором строки; сообщение сохраняет префикс
 * CHECKPOINT_VERIFY_FAILED для совместимости с проверками W14-001.
 */
export class CheckpointVerifyFailedError extends Error {
  readonly code = 'CHECKPOINT_VERIFY_FAILED';
  constructor(public readonly failures: string[]) {
    super('CHECKPOINT_VERIFY_FAILED: ' + failures.join(', '));
    this.name = 'CheckpointVerifyFailedError';
  }
}

export class FactorySession {
  constructor(
    public memory: MarkdownMemory,
    public ledger: BudgetLedger,
    private router: ModelRouter,
    public cursor: SessionCursor,
  ) {}

  private get snapshotPath(): string {
    return join(this.memory.rootDir, 'state.json');
  }

  async step(req: ChatRequest): Promise<RouterResult> {
    const res = await this.router.execute(req);
    for (const at of res.attempts) {
      if (!at.ok) continue;
      this.ledger.record({
        ticketId: this.cursor.ticketId,
        waveId: this.cursor.waveId,
        project: this.cursor.project,
        model: at.model,
        role: req.role,
        inputTokens: at.inputTokens ?? 0,
        outputTokens: at.outputTokens ?? 0,
      });
    }
    const used = `${res.modelUsed.provider}/${res.modelUsed.model}`;
    this.memory.appendJournal(`step ${this.cursor.step}: ${used}`);
    this.memory.updateSection('Текущее состояние', `шаг ${this.cursor.step} завершён на ${used}`);
    this.cursor.step += 1;
    return res;
  }

  pause(): string {
    writeFileSync(
      this.snapshotPath,
      JSON.stringify(
        { cursor: this.cursor, context: this.memory.readContext(), totals: this.ledger.totals({ ticketId: this.cursor.ticketId }) },
        null,
        2,
      ),
      'utf-8',
    );
    return this.snapshotPath;
  }

  swap(router: ModelRouter): void {
    this.router = router;
  }

  /** Текущий роутер сессии (W19-005): вызывающий сравнивает провайдеры без замены. */
  currentRouter(): ModelRouter {
    return this.router;
  }

  /**
   * Verified swap (W14-001, паттерн verified-checkpoint-move): pause →
   * checkpoint → verify → swap ТОЛЬКО после ok. Провал verify →
   * CheckpointVerifyFailedError (CHECKPOINT_VERIFY_FAILED), старый роутер
   * нетронут (teardown после verify). Семантика W14-001 не менялась; W19-005
   * сделал ошибку типизированной для вызывающего.
   */
  verifiedSwap(
    router: ModelRouter,
    verify: (rootDir: string, manifest: CheckpointManifest) => VerifyResult = verifyCheckpoint,
  ): void {
    this.pause();
    const manifest = createCheckpoint(this.memory.rootDir, this.cursor);
    const res = verify(this.memory.rootDir, manifest);
    if (!res.ok) {
      throw new CheckpointVerifyFailedError(res.failures);
    }
    this.router = router;
  }

  /**
   * Prune журнала гигиены (W14-002) + НОВЫЙ чекпоинт сразу после перезаписи:
   * frontier пересчитывается, прежний манифест больше не описывает журнал.
   * checkpoint.ts и hygiene.ts используются как есть (не меняются).
   * Нечего удалять → журнал не переписывается, чекпоинт не пересоздаётся.
   */
  pruneAndRecheckpoint(hygiene: MemoryHygiene): { removed: string[]; manifest: CheckpointManifest | null } {
    const { removed } = hygiene.prune();
    if (removed.length === 0) return { removed, manifest: null };
    return { removed, manifest: createCheckpoint(this.memory.rootDir, this.cursor) };
  }

  resume(): void {
    if (!existsSync(this.snapshotPath)) throw new Error('NO_SNAPSHOT: pause() before resume()');
    const snap = JSON.parse(readFileSync(this.snapshotPath, 'utf-8')) as { cursor: SessionCursor };
    this.cursor = snap.cursor; // контекст и журнал остаются на диске нетронутыми
  }
}
