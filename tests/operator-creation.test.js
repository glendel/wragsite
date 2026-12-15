import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { cp, mkdir, mkdtemp, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import test from 'node:test';
import { DOMParser } from '@xmldom/xmldom';
import { parse } from 'parse5';
import { unified } from 'unified';
import remarkFrontmatter from 'remark-frontmatter';
import remarkParse from 'remark-parse';
import { buildProject } from '../src/build/build-project.js';
import { preparePublication } from '../src/publication/prepare-publication.js';

const repo = fileURLToPath(new URL('../', import.meta.url));
const cases = [
  { name: 'operator-one', pages: ['index'], locales: ['en'], defaultLocale: 'en', basePath: '/' },
  { name: 'operator-two', pages: ['index', 'about'], locales: ['en', 'es'], defaultLocale: 'es', basePath: '/ledger/' },
  { name: 'operator-five', pages: ['index', 'about', 'services', 'guides/getting-started', 'contact'], locales: ['en', 'fr'], defaultLocale: 'fr', basePath: '/reference/workshop/' },
];
const parser = unified().use(remarkParse).use(remarkFrontmatter, ['yaml']);
const attribute = (node, key) => node.attrs?.find((item) => item.name === key)?.value;
function nodes(root) { return [root, ...(root.childNodes ?? []).flatMap(nodes)]; }
function textOf(node) { return node.value ?? (node.children ?? []).map(textOf).join(''); }
function publicTextBlocks(tree) {
  const values = [];
  function visit(node) {
    if (['paragraph', 'heading', 'code'].includes(node.type)) values.push(textOf(node).replace(/\s+/g, ' ').trim());
    for (const child of node.children ?? []) visit(child);
  }
  visit(tree);
  return values.filter(Boolean);
}
async function snapshot(root) {
  const result = {};
  async function visit(directory, prefix = '') {
    for (const item of await readdir(directory, { withFileTypes: true })) {
      const key = prefix + item.name;
      if (item.isDirectory()) await visit(path.join(directory, item.name), `${key}/`);
      else result[key] = createHash('sha256').update(await readFile(path.join(directory, item.name))).digest('hex');
    }
  }
  await visit(root);
  return result;
}

for (const spec of cases) {
  test(`captured operator-authored ${spec.name} reproduces complete multilingual output without source changes`, async (t) => {
    const directory = await mkdtemp(path.join(tmpdir(), 'wragsite-operator-'));
    t.after(() => rm(directory, { recursive: true, force: true }));
    const root = path.join(directory, 'website');
    const dist = path.join(directory, 'dist');
    await cp(path.join(repo, 'tests/fixtures', spec.name), root, { recursive: true });
    await mkdir(path.join(root, '.ai'), { recursive: true });
    await writeFile(path.join(root, '.ai/private.md'), 'WRAGSITE_OPERATOR_PRIVATE_SENTINEL\n');
    const source = await snapshot(root);
    const languages = JSON.parse(await readFile(path.join(root, 'config/languages.json'), 'utf8'));
    assert.equal(languages.defaultLocale, spec.defaultLocale);
    assert.deepEqual(languages.locales.map((locale) => locale.code).sort(), [...spec.locales].sort());
    const artifact = await preparePublication(root);
    assert.equal(artifact.validation.valid, true, JSON.stringify(artifact.validation.diagnostics));
    assert.equal(artifact.basePath, spec.basePath);
    assert.deepEqual([...new Set(artifact.inventory.map((item) => item.page))].sort(), [...spec.pages].sort());
    assert.equal(artifact.inventory.length, spec.pages.length * spec.locales.length);
    assert.equal(artifact.files.length, spec.pages.length * spec.locales.length * 2 + 4);
    assert.equal((await buildProject(root, { dryRun: true })).applied, false);
    assert.deepEqual(await readdir(directory), ['website']);
    await mkdir(dist);
    await writeFile(path.join(dist, '.htaccess'), '# preserved manual operator policy\n');
    const first = await buildProject(root);
    assert.equal(first.deployed, false);
    const output = await snapshot(dist);
    const expected = [...artifact.files.map((file) => file.path), ...artifact.assets.filter((asset) => asset.ownership === 'copy').map((asset) => asset.path), '.htaccess'].sort();
    assert.deepEqual(Object.keys(output).sort(), expected);
    const compact = await readFile(path.join(dist, 'llms.txt'), 'utf8');
    const fullBlocks = new Set(publicTextBlocks(parser.parse(await readFile(path.join(dist, 'llms-full.txt'), 'utf8'))));
    const config = JSON.parse(await readFile(path.join(root, 'config/build.json'), 'utf8'));
    for (const record of artifact.inventory) {
      const html = nodes(parse(await readFile(path.join(dist, record.htmlOutput), 'utf8')));
      assert.ok(html.some((node) => node.tagName === 'html' && attribute(node, 'lang') === record.locale));
      assert.ok(html.some((node) => node.tagName === 'link' && attribute(node, 'rel') === 'canonical' && attribute(node, 'href') === record.canonicalUrl));
      assert.ok(html.some((node) => node.tagName === 'link' && attribute(node, 'hreflang') === 'x-default'
        && attribute(node, 'href') === `${config.origin}${spec.basePath}${spec.defaultLocale}/${record.page === 'index' ? '' : `${record.page}/`}`));
      const jsonLd = html.find((node) => node.tagName === 'script' && attribute(node, 'type') === 'application/ld+json');
      const graph = JSON.parse(jsonLd.childNodes.map((node) => node.value ?? '').join(''))['@graph'];
      assert.ok(graph.some((item) => item['@type'] === 'WebPage' && item.url === record.canonicalUrl && item.inLanguage === record.locale));
      const companion = await readFile(path.join(root, `content/pages/${record.page}/${record.locale}.md`));
      assert.deepEqual(await readFile(path.join(dist, record.markdownOutput)), companion);
      for (const block of publicTextBlocks(parser.parse(companion.toString('utf8')))) assert.ok(fullBlocks.has(block), `Missing complete companion block: ${record.page}/${record.locale}`);
      assert.ok(compact.includes(record.canonicalUrl));
      assert.ok(compact.includes(record.markdownUrl));
    }
    const xml = new DOMParser({ onError: () => { throw new Error('Invalid sitemap XML'); } }).parseFromString(await readFile(path.join(dist, 'sitemap.xml'), 'utf8'), 'application/xml');
    const urls = xml.getElementsByTagNameNS('http://www.sitemaps.org/schemas/sitemap/0.9', 'url');
    assert.equal(urls.length, artifact.inventory.length);
    assert.equal(xml.getElementsByTagNameNS('http://www.w3.org/1999/xhtml', 'link').length, artifact.inventory.length * (spec.locales.length + 1));
    assert.ok(artifact.assets.some((asset) => asset.roles.includes('stylesheets') && asset.ownership === 'copy'));
    if (spec.locales.length > 1) {
      for (const locale of spec.locales) assert.ok(artifact.assets.some((asset) => asset.path?.startsWith(`${locale}/assets/`) && asset.ownership === 'copy'));
    }
    if (spec.name === 'operator-five') {
      const page = JSON.parse(await readFile(path.join(root, 'content/pages/index/shared.json'), 'utf8'));
      assert.ok(page.sectionOrder.length >= 2);
      assert.ok(artifact.assets.some((asset) => asset.kind === 'image' && asset.path.startsWith('assets/')));
      const contact = await readFile(path.join(dist, 'fr/contact/index.html'), 'utf8');
      assert.ok(contact.includes('mailto:notes@example.invalid'));
    }
    for (const file of artifact.files) assert.ok(!(await readFile(path.join(dist, file.path), 'utf8')).includes('WRAGSITE_OPERATOR_PRIVATE_SENTINEL'));
    assert.ok((await buildProject(root)).changes.every((item) => item.action === 'unchanged'));
    assert.deepEqual(await snapshot(dist), output);
    assert.deepEqual(await snapshot(root), source);
    assert.equal(await readFile(path.join(dist, '.htaccess'), 'utf8'), '# preserved manual operator policy\n');
  });
}
