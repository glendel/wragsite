import { createServer } from 'node:http';
import { lstat, readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import { guardedPath } from '../src/build/state.js';
import { isBasePath } from '../src/project/public-urls.js';

const types = {
  '.html': 'text/html; charset=utf-8', '.md': 'text/markdown; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8', '.xml': 'application/xml; charset=utf-8',
  '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg',
  '.svg': 'image/svg+xml', '.ico': 'image/x-icon', '.woff2': 'font/woff2',
};

export async function createPreviewServer(directory, { basePath = '/' } = {}) {
  if (!isBasePath(basePath)) throw new Error('Invalid preview basePath.');
  const root = path.resolve(directory);
  const info = await lstat(root);
  if (!info.isDirectory() || info.isSymbolicLink()) throw new Error('Preview root must be a real directory.');
  return createServer(async (request, response) => {
    const headers = { 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff', 'X-Robots-Tag': 'noindex, nofollow' };
    const send = (status, message) => { response.writeHead(status, { ...headers, 'Content-Type': 'text/plain; charset=utf-8' }); response.end(request.method === 'HEAD' ? undefined : message); };
    if (!['GET', 'HEAD'].includes(request.method)) { response.setHeader('Allow', 'GET, HEAD'); return send(405, 'Method not allowed.\n'); }
    try {
      if (!request.url.startsWith('/') || request.url.startsWith('//')) return send(400, 'Invalid request.\n');
      const url = new URL(request.url, 'http://127.0.0.1');
      if (!url.pathname.startsWith(basePath)) return send(404, 'Not found.\n');
      let file = decodeURIComponent(url.pathname.slice(basePath.length));
      if (url.pathname.endsWith('/')) file += 'index.html';
      const target = await guardedPath(root, file);
      if (!target.exists || !target.info.isFile()) return send(404, 'Not found.\n');
      const bytes = await readFile(target.path);
      response.writeHead(200, { ...headers, 'Content-Type': types[path.extname(file).toLowerCase()] ?? 'application/octet-stream', 'Content-Length': bytes.length });
      response.end(request.method === 'HEAD' ? undefined : bytes);
    } catch { send(404, 'Not found.\n'); }
  });
}

async function main() {
  const { values, positionals } = parseArgs({ options: { root: { type: 'string', default: 'dist' }, port: { type: 'string', default: '4173' }, 'base-path': { type: 'string' }, help: { type: 'boolean' } }, allowPositionals: true });
  if (positionals.length) throw new Error('Use --root and --port options, without positional arguments.');
  if (values.help) { console.log('Usage: npm run preview -- [--root dist] [--port 4173] [--base-path /]\nDefault dist preview reads basePath from website/config/build.json. No Apache emulation or root redirect.'); return; }
  if (!/^\d+$/.test(values.port) || Number(values.port) < 1 || Number(values.port) > 65535) throw new Error('Port must be an integer from 1 through 65535.');
  const basePath = values['base-path'] ?? (values.root === 'dist'
    ? JSON.parse(await readFile('website/config/build.json', 'utf8')).basePath ?? '/' : '/');
  const server = await createPreviewServer(values.root, { basePath });
  server.on('error', (error) => { console.error(`Preview failed (${error.code ?? 'unknown'}). Choose another --port if it is occupied.`); process.exitCode = 1; });
  server.listen(Number(values.port), '127.0.0.1', () => console.log(`Read-only preview: http://127.0.0.1:${values.port}${basePath}\nOpen a configured locale path. Apache hosting rules are not emulated. Press Ctrl+C to stop.`));
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch(() => { console.error('Preview failed: check the arguments and build the public directory first.'); process.exitCode = 1; });
}
