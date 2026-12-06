/**
 * Превью сгенерированного проекта (L2, M6): статический сервер 0.0.0.0 с guard
 * путей (traversal → 403), index.html для каталогов, content-type по расширению.
 */
import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { join, normalize, extname } from 'node:path';
import type { AddressInfo } from 'node:net';

export interface PreviewHandle {
  port: number;
  close(): Promise<void>;
}

const TYPES: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.json': 'application/json',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.md': 'text/plain; charset=utf-8',
};

export async function startPreview(root: string, port = 0): Promise<PreviewHandle> {
  const rootNorm = normalize(root);
  const server = createServer(async (req, res) => {
    try {
      // сырой путь без WHATWG-нормализации: dot-сегменты должен видеть guard, а не URL
      const rawPath = (req.url ?? '/').split('?')[0];
      let rel = decodeURIComponent(rawPath);
      if (rel.endsWith('/')) rel += 'index.html';
      const file = normalize(join(rootNorm, rel));
      if (file !== rootNorm && !file.startsWith(rootNorm + '/')) {
        res.writeHead(403);
        res.end('FORBIDDEN_PATH');
        return;
      }
      const st = await stat(file).catch(() => null);
      const target = st?.isDirectory() ? join(file, 'index.html') : file;
      const data = await readFile(target).catch(() => null);
      if (!data) {
        res.writeHead(404);
        res.end('NOT_FOUND');
        return;
      }
      res.writeHead(200, { 'content-type': TYPES[extname(target)] ?? 'application/octet-stream' });
      res.end(data);
    } catch {
      res.writeHead(500);
      res.end('ERROR');
    }
  });
  await new Promise<void>((r) => server.listen(port, '0.0.0.0', r));
  const actual = (server.address() as AddressInfo).port;
  return {
    port: actual,
    close: () => new Promise<void>((r) => server.close(() => r())),
  };
}
