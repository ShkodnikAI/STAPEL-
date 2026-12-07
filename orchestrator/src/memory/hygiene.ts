/**
 * Гигиена памяти агента (L2, паттерн agent-memory-hygiene, W14-002).
 * Clean-room адаптация mjolnir@41e4a970 (GPL-3.0-only): собственная реализация
 * по описанию паттерна, чужой код не копируется.
 *
 * Правило приёма: в память попадает только то, что меняет поведение будущих
 * сессий — постоянные предпочтения, факты окружения, действующие ограничения.
 * Записи о завершённой работе (фикс/коммит/отчёт) без руководства запрещены:
 * их место в git/трекере. Delete-on-completion: prune удаляет work-log без
 * руководства; операционные события журнала (step N:) frontier-protected и
 * не удаляются. После prune нужен новый чекпоинт (frontier пересчитывается).
 */
import { MarkdownMemory } from './markdown.ts';

export type EntryKind = 'behavioral' | 'worklog' | 'operational' | 'unknown';

export interface AdmissionResult {
  admitted: boolean;
  kind: EntryKind;
  reason: string;
}

export interface PruneResult {
  kept: string;
  removed: string[];
}

/** Маркеры руководства/предпочтений/ограничений — запись меняет поведение. */
const GUIDANCE =
  /(на будущее|правил[оа]|всегда|никогда|нельзя|запрещ|используй|предпочита|ограничени|требуется|обязан|избегай|guidance|rule:|always|never|prefer|must|avoid|require)/i;

/** Маркеры завершённой работы — место в git/трекере, не в памяти.
 * Разделитель (:|пробел|конец) вместо \b: \b в JS не работает после кириллицы. */
const WORKLOG =
  /^(фикс|fix|коммит|commit|отчёт|отчет|report|сделано|done|завершено|завершён|закрыт[ао]?|реализовано|исправлено|починено|выполнено|смержено|merged|волна|wave)(:|\s|$)/i;

/** Операционные события журнала фабрики: frontier-protected, не удаляются. */
const OPERATIONAL = /^(step\s+\d+:|journal:)/i;

/** Классификация записи памяти; руководство важнее work-log маркеров. */
export function classifyMemoryEntry(text: string): EntryKind {
  const t = text.trim();
  if (!t) return 'unknown';
  if (OPERATIONAL.test(t)) return 'operational';
  if (GUIDANCE.test(t)) return 'behavioral';
  if (WORKLOG.test(t)) return 'worklog';
  return 'unknown';
}

/**
 * Admission rule: behavioral → принять; worklog без руководства → отклонить
 * (место в git/трекере); operational → журнал фабрики, не память агента;
 * unknown → отклонить (fail-closed: не доказано, что меняет поведение).
 */
export function admitEntry(text: string): AdmissionResult {
  const kind = classifyMemoryEntry(text);
  switch (kind) {
    case 'behavioral':
      return { admitted: true, kind, reason: 'меняет поведение будущих сессий' };
    case 'worklog':
      return { admitted: false, kind, reason: 'WORKLOG_NO_GUIDANCE: завершённая работа — в git/трекер' };
    case 'operational':
      return { admitted: false, kind, reason: 'OPERATIONAL_EVENT: событие журнала фабрики, не запись памяти' };
    default:
      return { admitted: false, kind, reason: 'UNKNOWN_NOT_BEHAVIORAL: не доказано влияние на поведение' };
  }
}

/**
 * Delete-on-completion: построчно удаляет work-log без руководства.
 * Operational (step N:) и behavioral сохраняются; unknown сохраняется
 * (консервативно: prune удаляет только доказанно завершённую работу).
 * Пустые строки сохраняют структуру. Порядок оставшихся строк не меняется.
 */
export function pruneCompleted(journal: string): PruneResult {
  const removed: string[] = [];
  const keptLines = journal.split('\n').filter((line) => {
    if (classifyMemoryEntry(line) === 'worklog') {
      removed.push(line);
      return false;
    }
    return true;
  });
  return { kept: keptLines.join('\n'), removed };
}

/** Обёртка над MarkdownMemory: remember с admission + prune с атомарной перезаписью. */
export class MemoryHygiene {
  constructor(private memory: MarkdownMemory) {}

  /** Пишет в журнал только принятые записи; отклонённые не попадают в память. */
  remember(entry: string): AdmissionResult {
    const res = admitEntry(entry);
    if (res.admitted) this.memory.appendJournal(entry);
    return res;
  }

  /** Удаляет work-log без руководства; перезапись только если что-то удалено. */
  prune(): { removed: string[] } {
    const { kept, removed } = pruneCompleted(this.memory.readJournal());
    if (removed.length > 0) this.memory.rewriteJournal(kept);
    return { removed };
  }
}
