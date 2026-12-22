import assert from 'node:assert/strict';
import { cp, mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parse } from 'parse5';
import test from 'node:test';
import { preparePublication } from '../../src/publication/prepare-publication.js';

const root = fileURLToPath(new URL('../', import.meta.url));
const config = JSON.parse(await readFile(new URL('../config/build.json', import.meta.url), 'utf8'));
const artifact = await preparePublication(root);
function nodes(root) {
  const result = [root];
  for (const child of root.childNodes ?? []) result.push(...nodes(child));
  return result;
}
const attr = (node, key) => node.attrs?.find((item) => item.name === key)?.value;

test('website-owned Apache policy agrees with the build mount and preview intent', async () => {
  const rules = await readFile(new URL('../hosting/.htaccess', import.meta.url), 'utf8');
  const home = artifact.inventory.find((item) => item.page === 'index' && item.locale === 'en');
  assert.ok(rules.includes(`RewriteRule ^$ ${home.path} [R=302,L]`));
  assert.ok(rules.includes('Options -Indexes'));
  assert.ok(rules.includes('DirectoryIndex index.html'));
  assert.ok(rules.includes('Header always set X-Robots-Tag "noindex, follow"'));
  assert.ok(rules.includes('Header always set X-Content-Type-Options "nosniff"'));
  assert.ok(rules.includes('AddType text/markdown .md'));
  assert.ok(!rules.includes('IfModule'));
  assert.ok(!rules.includes('\r'));
  for (const file of artifact.files.filter((item) => item.kind === 'html')) {
    assert.ok(!file.bytes.toString('utf8').includes('href="/assets/'));
    assert.ok(file.bytes.toString('utf8').includes(`href="${config.basePath}llms.txt"`));
  }
});

test('the actual website validates completely and renders deterministically without publishing', async () => {
  assert.equal(artifact.validation.valid, true, JSON.stringify(artifact.validation.diagnostics));
  assert.equal(artifact.published, false);
  assert.deepEqual((await preparePublication(root)).files, artifact.files);
  for (const record of artifact.inventory) {
    const companion = artifact.files.find((file) => file.path === record.markdownOutput);
    const original = await readFile(new URL(`../content/pages/${record.page}/${record.locale}.md`, import.meta.url));
    assert.deepEqual(companion.bytes, original);
  }
});

test('the website stays within its explicitly declared review byte budgets', () => {
  for (const file of artifact.files.filter((item) => item.kind === 'html')) assert.ok(file.bytes.length <= config.budgets.htmlBytes, file.path);
  const cssBytes = artifact.assets.filter((item) => item.roles.includes('stylesheets')).reduce((sum, item) => sum + item.byteLength, 0);
  const jsBytes = artifact.assets.filter((item) => item.roles.includes('scripts')).reduce((sum, item) => sum + item.byteLength, 0);
  const imageBytes = artifact.assets.filter((item) => item.kind === 'image').reduce((sum, item) => sum + item.byteLength, 0);
  assert.ok(cssBytes <= config.budgets.cssBytes);
  assert.ok(jsBytes <= config.budgets.jsBytes);
  assert.ok(imageBytes <= config.budgets.initialImageBytes);
  assert.ok(artifact.files.find((item) => item.kind === 'llms-full').bytes.length <= config.budgets.llmsFullBytes);
  assert.equal(artifact.assets.filter((item) => item.ownership === 'external').length, 0);
});

test('the preview is explicitly nonproduction, has no client scripts, and keeps private review data out', async (t) => {
  assert.equal(config.origin, 'https://todoenunico.com');
  assert.equal(config.basePath, '/wragsite/');
  assert.ok(config.robots.split(',').includes('noindex'));
  assert.equal(config.crawl, 'allow');
  const directory = await mkdtemp(path.join(tmpdir(), 'wragsite-private-review-'));
  t.after(() => rm(directory, { recursive: true, force: true }));
  const project = path.join(directory, 'website');
  await cp(root, project, { recursive: true, filter: source => !path.relative(root, source).split(path.sep).includes('.ai') });
  await mkdir(path.join(project, '.ai'));
  await writeFile(path.join(project, '.ai/review.md'), '# Synthetic private review\n\nWRAGSITE_PRIVATE_REVIEW_RECORD\n');
  const reviewed = await preparePublication(project);
  assert.deepEqual(reviewed.files, artifact.files);
  for (const file of reviewed.files) {
    assert.ok(!file.bytes.toString('utf8').includes('WRAGSITE_PRIVATE_REVIEW_RECORD'), file.path);
    if (file.kind !== 'html') continue;
    const tree = nodes(parse(file.bytes.toString('utf8')));
    assert.equal(tree.filter((node) => node.tagName === 'h1').length, 1);
    assert.equal(tree.filter((node) => node.tagName === 'script' && attr(node, 'type') !== 'application/ld+json').length, 0);
    assert.ok(tree.some((node) => node.tagName === 'main' && attr(node, 'tabindex') === '-1'));
    for (const image of tree.filter((node) => node.tagName === 'img')) {
      assert.ok(attr(image, 'alt'));
      assert.ok(Number(attr(image, 'width')) > 0 && Number(attr(image, 'height')) > 0);
    }
  }
});
