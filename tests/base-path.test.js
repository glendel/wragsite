import assert from 'node:assert/strict';
import { Buffer } from 'node:buffer';
import { cp, mkdir, mkdtemp, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import test from 'node:test';
import { openProject, inspectPage } from '../src/project/open-project.js';
import { prepareProject } from '../src/project/validate-project.js';
import { preparePublication, preparePublicationFromSnapshot } from '../src/publication/prepare-publication.js';
import { validatePublication } from '../src/publication/validate-publication.js';
import { buildProject } from '../src/build/build-project.js';

const fixtures = fileURLToPath(new URL('./fixtures/', import.meta.url));
async function edit(root, file, change) {
  const target = path.join(root, file);
  const data = JSON.parse(await readFile(target, 'utf8'));
  change(data);
  await writeFile(target, `${JSON.stringify(data)}\n`);
}
async function fixture(t, basePath = '/sample/', name = 'bilingual') {
  const directory = await mkdtemp(path.join(tmpdir(), 'wragsite-base-path-'));
  t.after(() => rm(directory, { recursive: true, force: true }));
  const root = path.join(directory, 'website');
  await cp(path.join(fixtures, name), root, { recursive: true });
  await edit(root, 'config/build.json', (data) => { data.basePath = basePath; });
  async function mountCompanions(directory) {
    for (const item of await readdir(directory, { withFileTypes: true })) {
      const target = path.join(directory, item.name);
      if (item.isDirectory()) await mountCompanions(target);
      else if (item.name.endsWith('.md')) await writeFile(target, (await readFile(target, 'utf8')).replaceAll('](/en/', `](${basePath}en/`).replaceAll('](/es/', `](${basePath}es/`));
    }
  }
  await mountCompanions(path.join(root, 'content/pages'));
  return { root, directory };
}
const text = (artifact, name) => artifact.files.find((file) => file.path === name).bytes.toString('utf8');
const rejection = (code) => (error) => {
  assert.ok(error.diagnostics?.some((item) => item.code === code), JSON.stringify(error.diagnostics));
  return true;
};

test('scopes resolved URLs and derived template paths without nesting physical output', async (t) => {
  const { root } = await fixture(t, '/products/demo/');
  const project = await openProject(root);
  const route = project.pages[0].routes.en;
  assert.equal(route.path, '/products/demo/en/');
  assert.equal(route.markdownPath, '/products/demo/en/index.md');
  assert.equal(route.canonicalUrl, 'https://example.invalid/products/demo/en/');
  assert.equal(route.htmlOutput, 'en/index.html');
  const view = inspectPage(project, 'index', 'en');
  assert.equal(view.derived.basePath, '/products/demo/');
  assert.equal(view.derived.homePath, '/products/demo/en/');
  assert.equal(view.derived.llmsPath, '/products/demo/llms.txt');
  assert.equal(view.provenance['/derived/basePath'].inputs[0].field, '/basePath');
});

test('all emitted metadata and discovery URLs use the configured mount', async (t) => {
  const { root } = await fixture(t);
  const artifact = await preparePublication(root);
  assert.equal(artifact.validation.valid, true, JSON.stringify(artifact.validation));
  for (const file of artifact.files.filter((item) => item.kind === 'html')) {
    const html = file.bytes.toString('utf8');
    assert.ok(html.includes('href="/sample/llms.txt"'));
    assert.ok(html.includes('href="/sample/llms-full.txt"'));
    assert.ok(html.includes(`href="/sample/${file.locale}/index.md"`));
    assert.ok(html.includes('https://example.invalid/sample/#website'));
    assert.ok(!html.includes('href="/en/"'));
    assert.ok(!html.includes('href="/llms.txt"'));
  }
  assert.ok(text(artifact, 'sitemap.xml').includes('https://example.invalid/sample/es/'));
  assert.ok(text(artifact, 'llms.txt').includes('https://example.invalid/sample/en/index.md'));
  assert.ok(text(artifact, 'llms-full.txt').includes('https://example.invalid/sample/llms.txt'));
  assert.ok(text(artifact, 'robots.txt').includes('Allow: /sample/'));
  assert.ok(text(artifact, 'robots.txt').includes('Sitemap: https://example.invalid/sample/sitemap.xml'));
  assert.ok(artifact.warnings.some((item) => item.code === 'W_SUBDIRECTORY_ROBOTS'));
});

test('shared, localized, preserve, social, and resource URLs are scoped but file paths are unchanged', async (t) => {
  const { root, directory } = await fixture(t, '/sample/', 'minimal');
  await mkdir(path.join(root, 'assets/shared'), { recursive: true });
  await mkdir(path.join(root, 'assets/en'), { recursive: true });
  await mkdir(path.join(directory, 'dist/assets'), { recursive: true });
  await writeFile(path.join(root, 'assets/shared/site.css'), 'body { color: black; }');
  await writeFile(path.join(root, 'assets/en/image.svg'), '<svg xmlns="http://www.w3.org/2000/svg"></svg>');
  await writeFile(path.join(directory, 'dist/assets/manual.txt'), 'manual');
  await edit(root, 'config/build.json', (data) => { data.resources = { stylesheets: [{ scope: 'shared', kind: 'file', src: 'site.css' }] }; });
  await edit(root, 'content/pages/index/en.json', (data) => {
    data.assets = {
      image: { scope: 'localized', kind: 'image', src: 'image.svg', alt: 'Localized diagram', width: 10, height: 10 },
      manual: { scope: 'existing-public', kind: 'file', src: 'assets/manual.txt' },
    };
    data.social = { openGraph: { image: 'image' } };
  });
  const artifact = await preparePublication(root);
  assert.equal(artifact.validation.valid, true, JSON.stringify(artifact.validation));
  assert.ok(text(artifact, 'en/index.html').includes('href="/sample/assets/site.css"'));
  assert.ok(text(artifact, 'en/index.html').includes('https://example.invalid/sample/en/assets/image.svg'));
  assert.ok(artifact.assets.some((item) => item.path === 'assets/manual.txt' && item.url === '/sample/assets/manual.txt' && item.ownership === 'preserve'));
});

test('nested canonical aliases, fragments, unchanged Markdown, and origin overrides work together', async (t) => {
  const { root } = await fixture(t, '/sample/', 'minimal');
  await cp(path.join(fixtures, 'nested-overlay'), root, { recursive: true });
  const file = path.join(root, 'content/pages/guides/start/en.md');
  await writeFile(file, (await readFile(file, 'utf8')).replaceAll('](/en/', '](/sample/en/'));
  const artifact = await preparePublication(root, { origin: 'https://preview.example.invalid' });
  assert.equal(artifact.validation.valid, true, JSON.stringify(artifact.validation));
  assert.equal(artifact.inventory[1].canonicalUrl, 'https://preview.example.invalid/sample/en/guides/start/');
  assert.deepEqual(artifact.files.find((item) => item.path === 'en/guides/start.md').bytes, await readFile(file));
  const prepared = await prepareProject(root, {}, { captureAssets: true, captureSystemTemplates: true });
  const result = preparePublicationFromSnapshot(prepared);
  const html = result.files.find((item) => item.path === 'en/index.html');
  html.bytes = Buffer.from(text(result, 'en/index.html').replace('</main>', '<a href="/sample/en/guides/start/index.html#main">Alias</a></main>'));
  assert.equal(validatePublication(prepared, result).valid, true);
});

test('missing mount prefixes fail instead of silently rewriting authored Markdown or HTML', async (t) => {
  const { root } = await fixture(t, '/sample/', 'minimal');
  const file = path.join(root, 'content/pages/index/en.md');
  const original = await readFile(file, 'utf8');
  await writeFile(file, original.replace('](/sample/en/)', '](/en/)'));
  await assert.rejects(preparePublication(root), rejection('E_LINK_TARGET'));
  await writeFile(file, original);
  await writeFile(path.join(root, 'templates/system/footer.html'), '<footer>{{ rendered.footerLinks }}{{ rendered.machineLinks }}{{ rendered.copyright }}<a href="/llms.txt">Wrong root</a></footer>');
  const artifact = await preparePublication(root);
  assert.equal(artifact.validation.valid, false);
  assert.ok(artifact.validation.diagnostics.some((item) => item.code === 'E_OUTPUT_LINK'));
});

test('root deployment preserves legacy generated paths and has no mount warning', async (t) => {
  const { root } = await fixture(t, '/');
  const artifact = await preparePublication(root);
  assert.equal(artifact.validation.valid, true);
  assert.equal(artifact.warnings.some((item) => item.code === 'W_SUBDIRECTORY_ROBOTS'), false);
  assert.ok(text(artifact, 'en/index.html').includes('href="/en/index.md"'));
});

test('explicit live-site links outside the mount work in content, Markdown and rendered templates', async (t) => {
  const { root } = await fixture(t, '/sample/', 'minimal');
  await edit(root, 'content/shared/en.json', (data) => { data.footer = { links: [{ label: 'Live guide', href: 'https://example.invalid/#c01' }] }; });
  const file = path.join(root, 'content/pages/index/en.md');
  await writeFile(file, `${await readFile(file, 'utf8')}\n[Live guide](https://example.invalid/#c01)\n`);
  const artifact = await preparePublication(root);
  assert.equal(artifact.validation.valid, true, JSON.stringify(artifact.validation));
  assert.ok(text(artifact, 'en/index.html').includes('https://example.invalid/#c01'));
});

test('explicit bridge links cannot bypass missing targets inside or at the mount boundary', async (t) => {
  const { root } = await fixture(t, '/sample/', 'minimal');
  for (const href of ['https://example.invalid/sample/missing/', 'https://example.invalid/sample', '/missing/']) {
    await edit(root, 'content/shared/en.json', (data) => { data.footer = { links: [{ label: 'Bad', href }] }; });
    await assert.rejects(preparePublication(root), rejection(href.startsWith('/') ? 'E_SCHEMA' : 'E_LINK_TARGET'));
  }
});

test('outside-mount images still require declared image assets', async (t) => {
  const { root } = await fixture(t, '/sample/', 'minimal');
  const file = path.join(root, 'content/pages/index/en.md');
  await writeFile(file, `${await readFile(file, 'utf8')}\n![Unowned](https://example.invalid/image.png)\n`);
  await assert.rejects(preparePublication(root), rejection('E_LINK_TARGET'));
});

for (const basePath of ['sample/', '/sample', '//sample/', '/../', '/a/../b/', '/a//b/', '/a%2fb/', '/a?x/', '/a#b/', '/A/', '/a\\b/', '/sample/\n']) {
  test(`rejects unsafe or noncanonical basePath ${JSON.stringify(basePath)}`, async (t) => {
    const { root } = await fixture(t, '/');
    await edit(root, 'config/build.json', (data) => { data.basePath = basePath; });
    await assert.rejects(openProject(root), rejection('E_SCHEMA'));
  });
}

test('a mounted build writes the same physical layout and preserves unowned hosting files', async (t) => {
  const { root, directory } = await fixture(t);
  await mkdir(path.join(directory, 'dist'));
  await writeFile(path.join(directory, 'dist/.htaccess'), 'manual hosting rules');
  const result = await buildProject(root);
  assert.equal(result.basePath, '/sample/');
  assert.ok((await readFile(path.join(directory, 'dist/en/index.html'), 'utf8')).includes('/sample/en/'));
  assert.equal(await readFile(path.join(directory, 'dist/.htaccess'), 'utf8'), 'manual hosting rules');
  assert.ok(!(await readdir(path.join(directory, 'dist'))).includes('sample'));
});
