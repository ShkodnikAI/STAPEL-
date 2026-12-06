import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, writeFileSync, mkdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { request } from 'node:http';
import { startPreview } from './preview.ts';

const fresh = () => {
  const root = mkdtempSync(join(tmpdir(), 'stapel-prev-'));
  writeFileSync(join(root, 'index.html'), '<h1>проект</h1>');
  mkdirSync(join(root, 'assets'));
  writeFileSync(join(root, 'assets', 'app.js'), 'console.log(1)');
  return root;
};

const get = (port: number, path: string): Promise<{ code: number; type?: string; body: string }> =>
  new Promise((resolve, reject) => {
    const rq = request({ host: '127.0.0.1', port, path }, (res) => {
      let body = '';
      res.on('data', (d) => (body += d));
      res.on('end', () => resolve({ code: res.statusCode ?? 0, type: res.headers['content-type'], body }));
    });
    rq.on('error', reject);
    rq.end();
  });

test('index и вложенный ассет отдаются с content-type', async () => {
  const h = await startPreview(fresh());
  try {
    const a = await get(h.port, '/');
    assert.equal(a.code, 200);
    assert.ok(a.type!.startsWith('text/html'));
    assert.ok(a.body.includes('проект'));
    const b = await get(h.port, '/assets/app.js');
    assert.equal(b.code, 200);
    assert.equal(b.type, 'text/javascript');
  } finally {
    await h.close();
  }
});

test('traversal (в т.ч. encoded) → 403 FORBIDDEN_PATH', async () => {
  const h = await startPreview(fresh());
  try {
    for (const p of ['/%2e%2e/%2e%2e/etc/passwd', '/assets/../../etc/passwd']) {
      const r = await get(h.port, p);
      assert.equal(r.code, 403, p);
      assert.equal(r.body, 'FORBIDDEN_PATH');
    }
  } finally {
    await h.close();
  }
});

test('отсутствующий файл → 404; каталог → index.html', async () => {
  const root = fresh();
  mkdirSync(join(root, 'sub'));
  writeFileSync(join(root, 'sub', 'index.html'), '<p>sub</p>');
  const h = await startPreview(root);
  try {
    assert.equal((await get(h.port, '/nope.txt')).code, 404);
    const s = await get(h.port, '/sub/');
    assert.equal(s.code, 200);
    assert.ok(s.body.includes('sub'));
  } finally {
    await h.close();
  }
});

test('close освобождает порт', async () => {
  const h = await startPreview(fresh());
  const port = h.port;
  await h.close();
  await assert.rejects(() => get(port, '/'));
});
