/**
 * Сжатие контекста (L2, ТЗ строка 207): перед сжатием — flush на диск;
 * последние N токенов нетронуты; pinned-секции целиком; старая часть —
 * extractive-выжимка или summarizer-провайдер (опционально).
 */
import type { Provider } from '../router/types.ts';
import { MarkdownMemory } from './markdown.ts';

export const estimateTokens = (text: string): number => Math.ceil(text.length / 4);

export interface CompactOpts {
  maxTokens: number;
  keepLastTokens: number;
  pinned?: string[];
  summarizer?: Provider;
}

export interface CompactResult {
  compacted: boolean;
  beforeTokens: number;
  afterTokens: number;
  flushed: boolean;
}

export async function compactContext(memory: MarkdownMemory, opts: CompactOpts): Promise<CompactResult> {
  const md = memory.readContext();
  const before = estimateTokens(md);
  if (before <= opts.maxTokens) {
    return { compacted: false, beforeTokens: before, afterTokens: before, flushed: false };
  }
  memory.flush(); // ТЗ: перед сжатием — flush на диск

  const tail = md.slice(-opts.keepLastTokens * 4); // последние N токенов нетронуты
  const head = md.slice(0, md.length - tail.length);
  const secs = memory.sections(head);
  const pinnedNames = opts.pinned ?? [];
  const pinnedMd = pinnedNames.filter((n) => secs.has(n)).map((n) => `## ${n}\n\n${secs.get(n)}\n`).join('\n');
  const rest = [...secs.entries()].filter(([n]) => !pinnedNames.includes(n));

  let middle: string;
  if (opts.summarizer) {
    const res = await opts.summarizer.chat(
      { role: 'documenter', messages: [{ role: 'user', content: rest.map(([n, b]) => `## ${n}\n${b}`).join('\n') }] },
      'summarizer',
    );
    middle = `## Сжатая история\n\n${res.text}\n`;
  } else {
    middle = rest
      .map(([n, b]) => `## ${n}\n\n${b.split('\n').filter((l) => /^[-*] /.test(l) || /^#{1,3} /.test(l)).join('\n')}\n`)
      .join('\n');
  }

  const out = `${pinnedMd}\n${middle}\n${tail}`;
  const after = estimateTokens(out);
  if (after >= before) {
    memory.writeContext(md); // сжатие не помогло — исходник цел
    return { compacted: false, beforeTokens: before, afterTokens: before, flushed: true };
  }
  memory.writeContext(out);
  return { compacted: true, beforeTokens: before, afterTokens: after, flushed: true };
}
