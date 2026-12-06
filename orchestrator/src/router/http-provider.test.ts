import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { createServer, type Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { HttpProvider } from './http-provider.ts';
import { ProviderError, type ChatRequest } from './types.ts';

const KEY = 'test-secret-key-123';
const req: ChatRequest = { role: 'coder', messages: [{ role: 'user', content: 'hi' }], maxTokens: 128 };
let server: Server;
let base: string;
let lastAuth: string | undefined;
let lastBody: any;

before(async () => {
  server = createServer((rq, rs) => {
    lastAuth = rq.headers.authorization;
    let body = '';
    rq.on('data', (d) => (body += d));
    rq.on('end', () => {
      lastBody = JSON.parse(body || '{}');
      const seg = (rq.url ?? '').split('/')[1];
      if (seg === 'ok') {
        rs.setHeader('content-type', 'application/json');
        rs.end(JSON.stringify({ choices: [{ message: { content: 'hello' } }], usage: { prompt_tokens: 10, completion_tokens: 5 } }));
      } else if (seg === 'slow') {
        setTimeout(() => rs.end('{}'), 300);
      } else {
        rs.writeHead(Number(seg) || 500);
        rs.end();
      }
    });
  });
  await new Promise<void>((r) => server.listen(0, '127.0.0.1', r));
  base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
});

after(async () => {
  await new Promise<void>((r) => server.close(() => r()));
});

const provider = (path: string, opts: Partial<ConstructorParameters<typeof HttpProvider>[1]> = {}) =>
  new HttpProvider('stub', { baseUrl: base + path, apiKeyEnv: 'STUB_KEY', env: { STUB_KEY: KEY }, ...opts });

test('успех: Bearer из env, max_tokens в теле, usage → токены', async () => {
  const res = await provider('/ok').chat(req, 'm1');
  assert.equal(res.text, 'hello');
  assert.equal(res.inputTokens, 10);
  assert.equal(res.outputTokens, 5);
  assert.equal(lastAuth, `Bearer ${KEY}`);
  assert.equal(lastBody.max_tokens, 128);
  assert.equal(lastBody.model, 'm1');
});

test('429 и 503 retryable; 400 не-retryable', async () => {
  for (const [status, retryable] of [[429, true], [503, true], [400, false]] as const) {
    await assert.rejects(
      () => provider('/' + status).chat(req, 'm1'),
      (e: unknown) => e instanceof ProviderError && e.status === status && e.retryable === retryable,
    );
  }
});

test('таймаут → status timeout, retryable', async () => {
  await assert.rejects(
    () => provider('/slow', { timeoutMs: 50 }).chat(req, 'm1'),
    (e: unknown) => e instanceof ProviderError && e.status === 'timeout' && e.retryable === true,
  );
});

test('отсутствие env → SECRET_MISSING (401, не-retryable), без утечки ключа', async () => {
  await assert.rejects(
    () => provider('/ok', { env: {} }).chat(req, 'm1'),
    (e: unknown) => e instanceof ProviderError && e.status === 401 && e.retryable === false && /SECRET_MISSING/.test(e.message) && !e.message.includes(KEY),
  );
});

test('сообщение ошибки HTTP не содержит секрет', async () => {
  await assert.rejects(
    () => provider('/500').chat(req, 'm1'),
    (e: unknown) => e instanceof ProviderError && !e.message.includes(KEY),
  );
});
