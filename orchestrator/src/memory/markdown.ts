/**
 * Провайдер памяти Markdown (L2, ТЗ §память): CONTEXT.md — сжатое состояние для
 * модели, MEMORY.md — append-only журнал. Атомарная запись tmp+rename+fsync;
 * flush() вызывается перед сжатием контекста (ТЗ: перед сжатием — flush на диск).
 */
import { readFileSync, writeFileSync, appendFileSync, renameSync, fsyncSync, openSync, closeSync, existsSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';

export class MarkdownMemory {
  constructor(public rootDir: string) {
    mkdirSync(rootDir, { recursive: true });
  }

  private get contextPath(): string {
    return join(this.rootDir, 'CONTEXT.md');
  }
  private get journalPath(): string {
    return join(this.rootDir, 'MEMORY.md');
  }

  readContext(): string {
    return existsSync(this.contextPath) ? readFileSync(this.contextPath, 'utf-8') : '';
  }

  writeContext(md: string): void {
    const tmp = this.contextPath + '.tmp';
    writeFileSync(tmp, md, 'utf-8');
    const fd = openSync(tmp, 'r');
    fsyncSync(fd);
    closeSync(fd);
    renameSync(tmp, this.contextPath);
  }

  readJournal(): string {
    return existsSync(this.journalPath) ? readFileSync(this.journalPath, 'utf-8') : '';
  }

  appendJournal(entry: string): void {
    appendFileSync(this.journalPath, entry.endsWith('\n') ? entry : entry + '\n', 'utf-8');
    const fd = openSync(this.journalPath, 'r');
    fsyncSync(fd);
    closeSync(fd);
  }

  /**
   * Атомарная перезапись журнала (W14-002, prune гигиены): tmp+fsync+rename.
   * НЕ append — использовать только для авторизованных мутаций (prune);
   * после перезаписи требуется новый чекпоинт (frontier пересчитывается).
   */
  rewriteJournal(md: string): void {
    const tmp = this.journalPath + '.tmp';
    writeFileSync(tmp, md, 'utf-8');
    const fd = openSync(tmp, 'r');
    fsyncSync(fd);
    closeSync(fd);
    renameSync(tmp, this.journalPath);
  }

  /** Секции ## заголовка; возвращает Map имя → тело (без заголовка). */
  sections(md: string = this.readContext()): Map<string, string> {
    const out = new Map<string, string>();
    let name: string | null = null;
    const buf: string[] = [];
    const flushSection = () => {
      if (name !== null) out.set(name, buf.join('\n').trim());
      buf.length = 0;
    };
    for (const line of md.split('\n')) {
      const m = /^## (.+)$/.exec(line);
      if (m) {
        flushSection();
        name = m[1].trim();
      } else if (name !== null) {
        buf.push(line);
      }
    }
    flushSection();
    return out;
  }

  updateSection(name: string, body: string): void {
    const secs = this.sections();
    secs.set(name, body.trim());
    const md = [...secs.entries()].map(([n, b]) => `## ${n}\n\n${b}\n`).join('\n');
    this.writeContext(md);
  }

  /** fsync обоих файлов — обязательный шаг перед сжатием. */
  flush(): void {
    for (const p of [this.contextPath, this.journalPath]) {
      if (!existsSync(p)) continue;
      const fd = openSync(p, 'r');
      fsyncSync(fd);
      closeSync(fd);
    }
  }
}
