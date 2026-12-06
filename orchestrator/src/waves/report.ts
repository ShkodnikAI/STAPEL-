/**
 * Отчёт волны (L2): Markdown для владельца и CONTEXT. Статусы и причины — как в
 * журнале волны, без приукрашивания; секция «Честность» перечисляет паузы/эскалации.
 */
import type { WaveReport } from './runner.ts';

export function renderWaveReport(report: WaveReport, projectName: string): string {
  const lines: string[] = [
    `# Отчёт волны ${report.waveId} — ${projectName}`,
    '',
    '| Наряд | Статус | Попытки | Evidence / причина |',
    '|---|---|---|---|',
  ];
  for (const e of report.entries) {
    lines.push(`| ${e.ticketId} | ${e.status} | ${e.attempts} | ${e.evidence ?? e.reason ?? '—'} |`);
  }
  lines.push(
    '',
    `Итого: input ${report.totals.inputTokens} токенов, output ${report.totals.outputTokens}, стоимость $${report.totals.costUsd.toFixed(6)}, попыток ${report.totals.attempts}.`,
    '',
    '## Честность',
  );
  const paused = report.entries.filter((e) => e.status === 'PAUSED_ESCALATION');
  if (paused.length === 0) {
    lines.push('Пауз и эскалаций не было.');
  } else {
    for (const p of paused) lines.push(`- ${p.ticketId}: ${p.reason} (попыток ${p.attempts})`);
  }
  lines.push('', 'Отчёт сгенерирован WaveRunner; статусы и причины — как в журнале волны, без приукрашивания.', '');
  return lines.join('\n');
}
