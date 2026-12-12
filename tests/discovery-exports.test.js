import assert from 'node:assert/strict';
import { cp, mkdtemp, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import test from 'node:test';
import { DOMParser } from '@xmldom/xmldom';
import { prepareProject } from '../src/project/validate-project.js';
import { discoveryExports, publicationInventory } from '../src/publication/discovery-exports.js';

const fixtures = fileURLToPath(new URL('./fixtures/', import.meta.url));
async function fixture(t, name = 'bilingual') {
  const directory = await mkdtemp(path.join(tmpdir(), 'wragsite-discovery-'));
  t.after(() => rm(directory, { recursive: true, force: true }));
  const root = path.join(directory, 'website');
  await cp(path.join(fixtures, name), root, { recursive: true });
  return { root, directory };
}
async function prepare(root, options = {}) {
  return prepareProject(root, options, { captureAssets: true, captureSystemTemplates: true });
}
const text = (artifact, name) => artifact.files.find((file) => file.path === name).bytes.toString('utf8');

test('exports every locale with canonical-only sitemap and unchanged standalone Markdown', async (t) => {
  const { root, directory } = await fixture(t);
  const prepared = await prepare(root);
  const inventory = publicationInventory(prepared);
  const result = discoveryExports(prepared, inventory);
  assert.equal(inventory.length, 2);
  assert.equal(result.files.length, 6);
  const doc = new DOMParser().parseFromString(text(result, 'sitemap.xml'), 'application/xml');
  const urls = Array.from(doc.getElementsByTagName('url'));
  assert.equal(urls.length, 2);
  for (const [index, node] of urls.entries()) {
    assert.equal(node.getElementsByTagName('loc')[0].textContent, inventory[index].canonicalUrl);
    assert.equal(node.getElementsByTagName('lastmod')[0].textContent, inventory[index].updatedAt);
    const alternates = Array.from(node.getElementsByTagNameNS('http://www.w3.org/1999/xhtml', 'link'));
    assert.deepEqual(alternates.map((link) => link.getAttribute('hreflang')), ['en', 'es', 'x-default']);
    assert.equal(alternates[2].getAttribute('href'), 'https://example.invalid/en/');
  }
  for (const locale of ['en', 'es']) {
    const original = await readFile(path.join(root, `content/pages/index/${locale}.md`));
    assert.deepEqual(result.files.find((file) => file.path === `${locale}/index.md`).bytes, original);
    assert.ok(text(result, 'llms.txt').includes(`https://example.invalid/${locale}/index.md`));
    assert.ok(text(result, 'llms.txt').includes(`https://example.invalid/${locale}/`));
    assert.ok(text(result, 'llms-full.txt').includes(prepared.companions.get(`index:${locale}`).body.trim()));
  }
  assert.ok(text(result, 'llms.txt').includes('/llms-full.txt'));
  assert.ok(text(result, 'llms-full.txt').includes('/llms.txt'));
  assert.ok(!text(result, 'sitemap.xml').includes('.md'));
  assert.deepEqual(await readdir(directory), ['website']);
  assert.deepEqual(discoveryExports(prepared, inventory), result);
});

test('orders locales by registry and nested page keys deterministically', async (t) => {
  const { root } = await fixture(t, 'minimal');
  await cp(path.join(fixtures, 'nested-overlay'), root, { recursive: true });
  const prepared = await prepare(root, { origin: 'https://preview.example.invalid' });
  const records = publicationInventory(prepared);
  assert.deepEqual(records.map((item) => item.page), ['index', 'guides/start']);
  assert.equal(records[1].markdownUrl, 'https://preview.example.invalid/en/guides/start.md');
  const result = discoveryExports(prepared, records);
  assert.ok(text(result, 'llms-full.txt').includes('guides/start'));
  assert.ok(!text(result, 'llms-full.txt').includes(root));
});

test('escapes Markdown metadata and serializes XML attribute metacharacters safely', async (t) => {
  const { root } = await fixture(t, 'minimal');
  const prepared = await prepare(root);
  prepared.project.config.site.name = 'Name [link](javascript:bad) <tag>\n## injected';
  prepared.project.config.homepageXDefaultUrl = 'https://example.invalid/?a=1&b="two"';
  const result = discoveryExports(prepared, publicationInventory(prepared));
  const xml = text(result, 'sitemap.xml');
  const doc = new DOMParser().parseFromString(xml, 'application/xml');
  const links = doc.getElementsByTagNameNS('http://www.w3.org/1999/xhtml', 'link');
  assert.equal(links[1].getAttribute('href'), 'https://example.invalid/?a=1&b="two"');
  assert.match(xml, /&amp;/);
  assert.ok(!text(result, 'llms.txt').includes('\n## injected'));
});

test('full guide keeps full content and rebases fragment-only links to their standalone companion', async (t) => {
  const { root } = await fixture(t, 'minimal');
  const file = path.join(root, 'content/pages/index/en.md');
  const original = `${await readFile(file, 'utf8')}\n## More information\n\nMore prose. [Details](#more-information)\n`;
  await writeFile(file, original);
  const prepared = await prepare(root);
  const result = discoveryExports(prepared, publicationInventory(prepared));
  assert.equal(text(result, 'en/index.md'), original);
  assert.match(text(result, 'llms-full.txt'), /https:\/\/example.invalid\/en\/index.md#more-information/);
  assert.ok(text(result, 'llms-full.txt').includes('More prose.'));
});

test('crawl policy is explicit and full guide budget warns without truncation', async (t) => {
  const { root } = await fixture(t, 'minimal');
  const prepared = await prepare(root);
  prepared.project.config.crawl = 'disallow';
  prepared.project.config.budgets = { llmsFullBytes: 1 };
  const result = discoveryExports(prepared, publicationInventory(prepared));
  assert.equal(text(result, 'robots.txt'), 'User-agent: *\nDisallow: /\nSitemap: https://example.invalid/sitemap.xml\n');
  assert.ok(result.warnings.some((item) => item.code === 'W_LLMS_FULL_SIZE'));
  assert.ok(text(result, 'llms-full.txt').includes('This is synthetic content with a fuller explanation for machines.'));
});

test('aggregate scopes reference definitions and HTML anchors without changing standalone bodies', async (t) => {
  const { root } = await fixture(t);
  for (const locale of ['en', 'es']) {
    const file = path.join(root, `content/pages/index/${locale}.md`);
    await writeFile(file, `${await readFile(file, 'utf8')}\n<a id="details"></a>\n\n[Read][same]\n\n[same]: /${locale}/\n\n<a href="#details">Details</a>\n`);
  }
  const prepared = await prepare(root);
  const result = discoveryExports(prepared);
  const full = text(result, 'llms-full.txt');
  assert.ok(full.includes('[Read](/en/)'));
  assert.ok(full.includes('[Read](/es/)'));
  assert.ok(full.includes('href="https://example.invalid/en/index.md#details">Details</a>'));
  assert.ok(!full.includes('<a id="details">'));
  assert.ok(text(result, 'en/index.md').includes('[same]: /en/'));
});

test('aggregate closes an authored trailing code fence before the next companion', async (t) => {
  const { root } = await fixture(t);
  const file = path.join(root, 'content/pages/index/en.md');
  await writeFile(file, `${await readFile(file, 'utf8')}\n\n\`\`\`text\nAn intentionally unclosed source example.\n`);
  const prepared = await prepare(root);
  const result = discoveryExports(prepared);
  assert.match(text(result, 'llms-full.txt'), /An intentionally unclosed source example\.\n```\n/);
  assert.ok(text(result, 'en/index.md').endsWith('An intentionally unclosed source example.\n'));
});
