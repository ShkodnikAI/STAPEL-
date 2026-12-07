/**
 * Очередь внимания (L1, карточка №4 needs-attention-queue, approved-by-human).
 * Clean-room реализация по описанию паттерна (mjolnir GPL-3.0, код не копируется):
 * приоритет failed > unreachable > needs-input > unread; работающая сессия
 * внимания не требует; next-attention одной командой; прочтение снимает
 * только unread — не ошибки и не вопросы. Чистая логика, без runtime-зависимостей.
 */

export type SessionState =
  | 'running'      // работает — внимания не требует
  | 'failed'       // ошибка — высший приоритет
  | 'unreachable'  // недоступна
  | 'needs-input'  // вопрос агента
  | 'unread'       // непрочитанный результат
  | 'read'         // прочитано
  | 'done';        // завершена и прочитана

export interface SessionInfo {
  id: string;
  title: string;
  state: SessionState;
}

/** Порядок приоритета состояний; индекс = ранг (меньше — важнее). */
export const ATTENTION_PRIORITY: readonly SessionState[] = ['failed', 'unreachable', 'needs-input', 'unread'];

export function needsAttention(state: SessionState): boolean {
  return ATTENTION_PRIORITY.includes(state);
}

/**
 * Детерминированная очередь: ранг состояния, при равенстве — id по возрастанию.
 * Сессии без потребности во внимании (running/read/done) отбрасываются.
 * Вход не мутируется.
 */
export function attentionQueue(sessions: readonly SessionInfo[]): SessionInfo[] {
  return sessions
    .filter((s) => needsAttention(s.state))
    .sort((a, b) => {
      const ra = ATTENTION_PRIORITY.indexOf(a.state);
      const rb = ATTENTION_PRIORITY.indexOf(b.state);
      return ra - rb || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0);
    });
}

/**
 * Переход к следующему требующему внимания одной командой: первый элемент
 * очереди, отличный от currentId; если таких нет — null (очередь пуста или
 * осталась только текущая сессия).
 */
export function nextAttention(sessions: readonly SessionInfo[], currentId?: string): SessionInfo | null {
  const queue = attentionQueue(sessions);
  return queue.find((s) => s.id !== currentId) ?? null;
}

/**
 * Прочтение снимает только unread → read. Ошибки (failed), недоступность
 * (unreachable) и вопросы (needs-input) прочтением НЕ сбрасываются —
 * их закрывает только исправление/ответ/восстановление связи.
 * Возвращает новый объект; вход не мутируется.
 */
export function markRead(session: SessionInfo): SessionInfo {
  if (session.state !== 'unread') return { ...session };
  return { ...session, state: 'read' };
}
