import assert from 'node:assert/strict';
import { once } from 'node:events';
import { mkdir, mkdtemp, rm, symlink, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { createPreviewServer } from '../scripts/preview.js';

const { fetch } = globalThis;

test('preview mounts the same dist layout under an explicit safe path', async (t) => {
  const root = await mkdtemp(path.join(tmpdir(), 'wragsite-mounted-preview-'));
  t.after(() => rm(root, { recursive: true, force: true }));
  await mkdir(path.join(root, 'en'));
  await mkdir(path.join(root, 'assets'));
  await writeFile(path.join(root, 'en/index.html'), '<h1>Mounted</h1>');
  await writeFile(path.join(root, 'assets/site.css'), 'body {}');
  await writeFile(path.join(root, '.htaccess'), 'private server rules');
  const server = await createPreviewServer(root, { basePath: '/nested/demo/' });
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  t.after(async () => { server.closeAllConnections(); await new Promise((resolve) => server.close(resolve)); });
  const origin = `http://127.0.0.1:${server.address().port}`;
  assert.equal((await fetch(`${origin}/nested/demo/en/`)).status, 200);
  const css = await fetch(`${origin}/nested/demo/assets/site.css`);
  assert.equal(css.status, 200);
  assert.match(css.headers.get('content-type'), /text\/css/);
  for (const file of ['/en/', '/assets/site.css', '/nested/demolition/en/', '/nested/demo/.htaccess', '/nested/demo/%2e%2e%2f.htaccess']) {
    assert.equal((await fetch(`${origin}${file}`)).status, 404, file);
  }
  await assert.rejects(createPreviewServer(root, { basePath: '/unsafe' }), /basePath/);
});

test('preview serves only public files, correct types, HEAD, and nonindexing headers', async (t) => {
  const directory = await mkdtemp(path.join(tmpdir(), 'wragsite-preview-'));
  const root = path.join(directory, 'dist');
  await mkdir(path.join(root, 'en'), { recursive: true });
  await writeFile(path.join(root, 'en/index.html'), '<h1>Preview</h1>');
  await writeFile(path.join(root, 'en/index.md'), '# Preview\n');
  await writeFile(path.join(directory, 'private.txt'), 'private');
  await symlink(directory, path.join(root, 'escape'), process.platform === 'win32' ? 'junction' : 'dir');
  const server = await createPreviewServer(root);
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  t.after(async () => { server.closeAllConnections(); await new Promise((resolve) => server.close(resolve)); await rm(directory, { recursive: true, force: true }); });
  const origin = `http://127.0.0.1:${server.address().port}`;
  const html = await fetch(`${origin}/en/`);
  assert.equal(html.status, 200);
  assert.equal(html.headers.get('x-robots-tag'), 'noindex, nofollow');
  assert.equal(html.headers.get('cache-control'), 'no-store');
  assert.match(html.headers.get('content-type'), /text\/html/);
  assert.equal(await html.text(), '<h1>Preview</h1>');
  const markdown = await fetch(`${origin}/en/index.md`);
  assert.match(markdown.headers.get('content-type'), /text\/markdown/);
  assert.equal(await markdown.text(), '# Preview\n');
  const head = await fetch(`${origin}/en/`, { method: 'HEAD' });
  assert.equal(head.status, 200);
  assert.equal(await head.text(), '');
  for (const file of ['/', '/.htaccess', '/%2e%2e/private.txt', '/escape/private.txt', '/missing']) {
    assert.equal((await fetch(`${origin}${file}`)).status, 404, file);
  }
  assert.equal((await fetch(`${origin}/en/`, { method: 'POST' })).status, 405);
});
