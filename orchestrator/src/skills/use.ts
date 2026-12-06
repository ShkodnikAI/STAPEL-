/**
 * use-мост скиллов (L2): контекст для learnable-паттерна mlog (contextMarkdown).
 * Только approved-by-human; pending/unknown — loud. Тело SKILL.md без изменений.
 */
import { loadIndex, readSkillBody } from './registry.ts';

export function useSkills(root: string, ids: string[]): string {
  const idx = loadIndex(root);
  const parts: string[] = [];
  for (const id of ids) {
    const meta = idx.skills.find((s) => s.id === id);
    if (!meta) throw new Error('SKILL_UNKNOWN: ' + id);
    if (meta.status !== 'approved-by-human') throw new Error('SKILL_NOT_APPROVED: ' + id + ' (pending-human-approval)');
    const body = readSkillBody(root, id);
    parts.push(`## Skill: ${id} (${meta.origin.repo}@${meta.origin.commit.slice(0, 7)})\n\n${body}`);
  }
  return parts.join('\n');
}

/** Строка для contextMarkdown learnable-паттерна (W05-002); пустой список → ''. */
export function skillContextForAgent(root: string, ids: string[]): string {
  if (ids.length === 0) return '';
  return '# Утверждённые скиллы (инструкции владельца экосистемы)\n\n' + useSkills(root, ids);
}
