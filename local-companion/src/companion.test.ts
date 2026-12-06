import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Companion } from './companion.ts';
import type { CommandRequest, JournalEntry } from './protocol.ts';

const setup = (approve: (req: CommandRequest) => Promise<boolean> = async () => true) => {
  const journal: JournalEntry[] = [];
  const calls: CommandRequest[] = [];
  const c = new Companion({
    allowPaths: ['/home/user/project'],
    approve: async (req) => {
      calls.push(req);
      return approve(req);
    },
    journal: (e) => journal.push(e),
    exec: async (req) => `executed:${req.argv?.join(' ')}`,
  });
  return { c, journal, calls };
};
const R = (over: Partial<CommandRequest> = {}): CommandRequest => ({
  id: 'r1', kind: 'shell', argv: ['echo', 'hi'], paths: ['/home/user/project'], critical: false, ...over,
});

test('путь вне allowlist → REFUSE_PATH + журнал refused', async () => {
  const { c, journal } = setup();
  const r = await c.handle(R({ paths: ['/etc'] }));
  assert.equal(r.ok, false);
  assert.ok(r.reason!.startsWith('REFUSE_PATH'));
  assert.equal(journal[0].outcome, 'refused');
});

test('критичное без подтверждения → REFUSE_APPROVAL + журнал; confirm вызван', async () => {
  const { c, journal, calls } = setup(async () => false);
  const r = await c.handle(R({ critical: true }));
  assert.equal(r.ok, false);
  assert.ok(r.reason!.startsWith('REFUSE_APPROVAL'));
  assert.equal(calls.length, 1);
  assert.equal(journal[0].outcome, 'refused');
});

test('подтверждённое критичное исполняется + журнал executed', async () => {
  const { c, journal } = setup(async () => true);
  const r = await c.handle(R({ critical: true }));
  assert.equal(r.ok, true);
  assert.equal(r.output, 'executed:echo hi');
  assert.equal(journal[0].outcome, 'executed');
});

test('некритичное исполняется без confirm + журнал', async () => {
  const { c, journal, calls } = setup();
  const r = await c.handle(R());
  assert.equal(r.ok, true);
  assert.equal(calls.length, 0);
  assert.equal(journal[0].outcome, 'executed');
});

test('ollama: локальный endpoint через инъектируемый fetch + журнал', async () => {
  const journal: JournalEntry[] = [];
  let seenUrl = '';
  let seenBody: any;
  const c = new Companion({
    allowPaths: [],
    approve: async () => true,
    journal: (e) => journal.push(e),
    ollamaFetch: (async (url: any, init: any) => {
      seenUrl = String(url);
      seenBody = JSON.parse(init.body);
      return { ok: true, json: async () => ({ response: 'локальный ответ' }) } as any;
    }) as typeof fetch,
  });
  const r = await c.handle(R({ kind: 'ollama', prompt: 'привет', paths: undefined }));
  assert.equal(r.ok, true);
  assert.equal(r.output, 'локальный ответ');
  assert.equal(seenUrl, 'http://127.0.0.1:11434/api/generate');
  assert.equal(seenBody.stream, false);
  assert.equal(journal[0].outcome, 'executed');
});

test('отказ исполнения → failed + журнал (не тихо)', async () => {
  const journal: JournalEntry[] = [];
  const c = new Companion({
    allowPaths: ['/home/user/project'],
    approve: async () => true,
    journal: (e) => journal.push(e),
    exec: async () => { throw new Error('EXIT_1: boom'); },
  });
  const r = await c.handle(R());
  assert.equal(r.ok, false);
  assert.ok(r.reason!.includes('EXIT_1'));
  assert.equal(journal[0].outcome, 'failed');
});
