/**
 * find-skills механизм (L2): keyword-поиск по реестру с ранжированием.
 * Quality-сигналы (installs/stars) — только если известны; иначе 'unknown'
 * (не выдумывать popularity; ранжирование директорий ≠ ревью безопасности).
 */
import type { SkillMeta } from './registry.ts';

export interface FindHit {
  skill: SkillMeta;
  score: number;
  quality: { installs: number | 'unknown'; stars: number | 'unknown' };
}

export function findSkills(query: string, skills: SkillMeta[]): FindHit[] {
  const tokens = query.toLowerCase().split(/\s+/).filter((t) => t.length > 1);
  const hits: FindHit[] = [];
  for (const s of skills) {
    const name = s.name.toLowerCase();
    const desc = s.description.toLowerCase();
    const trig = s.triggers.map((t) => t.toLowerCase());
    let score = 0;
    for (const t of tokens) {
      if (name.includes(t)) score += 2;
      if (desc.includes(t)) score += 1;
      if (trig.some((x) => x.includes(t))) score += 2;
    }
    if (score > 0) {
      hits.push({
        skill: s,
        score,
        quality: { installs: s.installs ?? 'unknown', stars: s.stars ?? 'unknown' },
      });
    }
  }
  return hits.sort((a, b) => b.score - a.score);
}
