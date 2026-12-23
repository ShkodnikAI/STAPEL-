/**
 * Каталог машинных кодов gate-runner (W20-003; рекомендация R3
 * openspec-recon, решение владельца в issue #20). Код исхода — стабильная
 * строка `<gate_id>_<outcome>` для agent_report/CI/LLM-ревью; вывод самих
 * гейтов и семантика вердикта (ТЗ §8) не меняются — поле GateResult.code
 * добавлено аддитивно. Полный каталог с честными null-гарантиями —
 * docs/GATE_CODES.md.
 */

/** Исход одного гейта. */
export type GateOutcome = 'ok' | 'fail' | 'timeout' | 'spawn_error' | 'skip';

/** Закрытый каталог исходов (порядок = порядок docs/GATE_CODES.md). */
export const GATE_OUTCOMES: readonly GateOutcome[] = [
  'ok',
  'fail',
  'timeout',
  'spawn_error',
  'skip',
];

/** Вердикт прогона (семантика ТЗ §8, runner.verdict). */
export type GateVerdict = 'PASS' | 'FAILED';

/** Коды вердикта прогона (стабильный контракт для CI/agent_report). */
export const VERDICT_CODES: Readonly<{
  PASS: 'gates_verdict_pass';
  FAILED: 'gates_verdict_failed';
}> = {
  PASS: 'gates_verdict_pass',
  FAILED: 'gates_verdict_failed',
};

export function verdictCode(v: GateVerdict): 'gates_verdict_pass' | 'gates_verdict_failed' {
  return VERDICT_CODES[v];
}

/**
 * Исход из полей результата. Инварианты: timeout — runner убил процесс по
 * таймауту (приоритет над exit-кодом); spawn_error — exit-кода нет и таймаута
 * не было (запуск не состоялся/сигнал: различие spawn vs сигнал runner не
 * фиксирует — честная null-гарантия); fail — exit ≠ 0; skip — ТОЛЬКО exit 0
 * и явный маркер SKIP в stdout (конвенция W16: SKIP обязан быть с причиной);
 * иначе ok.
 */
export function deriveGateOutcome(r: {
  exitCode: number | null;
  timedOut: boolean;
  stdout: string;
}): GateOutcome {
  if (r.timedOut) return 'timeout';
  if (r.exitCode === null) return 'spawn_error';
  if (r.exitCode !== 0) return 'fail';
  return /\bSKIP\b/.test(r.stdout) ? 'skip' : 'ok';
}

/** Код исхода гейта: `<gate_id>_<outcome>`; gate_id — из .gates/manifest.yaml. */
export function gateCode(gateId: string, outcome: GateOutcome): string {
  return `${gateId}_${outcome}`;
}
