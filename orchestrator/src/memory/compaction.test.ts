import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { MarkdownMemory } from './markdown.ts';
import { compactContext, estimateTokens } from './compaction.ts';
import type { ChatRequest, ChatResponse, Provider } from '../router/types.ts';

class SpyMemory extends MarkdownMemory {
  flushCount = 0;
  flush(): void {
    this.flushCount += 1;
    super.flush();
  }
}
const fresh = () => new SpyMemory(mkdtempSync(join(tmpdir(), 'stapel-comp-')));

const prose = (n: number) => 'обычная проза без маркеров '.repeat(n);

test('в пределах бюджета: не трогается, flush не вызывается', async () => {
  const m = fresh();
  m.writeContext('## A\n\nкоротко\n');
  const r = await compactContext(m, { maxTokens: 1000, keepLastTokens: 10 });
  assert.equal(r.compacted, false);
  assert.equal(r.flushed, false);
  assert.equal(m.flushCount, 0);
});

test('переполнение: flush до сжатия, хвост нетронут, pinned цел, объём уменьшен', async () => {
  const m = fresh();
  const tail = '## Хвост\n\n- последний факт\n';
  m.writeContext(`## Устав\n\n- запрет один\n- запрет два\n\n## История\n\n${prose(200)}\n\n${tail}`);
  const r = await compactContext(m, { maxTokens: 100, keepLastTokens: 8, pinned: ['Устав'] });
  assert.equal(r.flushed, true);
  assert.equal(m.flushCount, 1);
  assert.equal(r.compacted, true);
  assert.ok(r.afterTokens < r.beforeTokens);
  const out = m.readContext();
  assert.ok(out.endsWith(tail), 'хвост должен остаться нетронутым');
  assert.ok(out.includes('- запрет один') && out.includes('- запрет два'));
});

test('extractive: буллеты старой части сохраняются, проза отбрасывается', async () => {
  const m = fresh();
  m.writeContext(`## История\n\n- важный факт\n${prose(200)}\n\n## Хвост\n\n- конец\n`);
  await compactContext(m, { maxTokens: 50, keepLastTokens: 5 });
  const out = m.readContext();
  assert.ok(out.includes('- важный факт'));
  assert.ok(!out.includes('обычная проза'));
});

test('хук summarizer: текст провайдера попадает в сжатую историю', async () => {
  const summarizer: Provider = {
    name: 'sum',
    async chat(req: ChatRequest): Promise<ChatResponse> {
      return { text: 'выжимка: ' + req.messages[0].content.length, inputTokens: 1, outputTokens: 1 };
    },
  };
  const m = fresh();
  m.writeContext(`## История\n\n${prose(200)}\n\n## Хвост\n\n- конец\n`);
  const r = await compactContext(m, { maxTokens: 50, keepLastTokens: 5, summarizer });
  assert.equal(r.compacted, true);
  assert.ok(m.readContext().includes('## Сжатая история'));
  assert.ok(m.readContext().includes('выжимка:'));
});

test('безопасность: если сжатие не уменьшило объём — исходник восстановлен', async () => {
  const m = fresh();
  const md = `## История\n\n- только буллеты\n- ещё буллет\n${'- строка\n'.repeat(60)}\n`;
  m.writeContext(md);
  const r = await compactContext(m, { maxTokens: 10, keepLastTokens: 2 });
  assert.equal(r.compacted, false);
  assert.equal(r.flushed, true);
  assert.equal(m.readContext(), md);
  assert.equal(estimateTokens(md), r.beforeTokens);
});
