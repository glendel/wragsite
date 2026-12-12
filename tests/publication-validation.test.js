import assert from 'node:assert/strict';
import { cp, mkdir, mkdtemp, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { Buffer } from 'node:buffer';
import test from 'node:test';
import { prepareProject } from '../src/project/validate-project.js';
import { preparePublication, preparePublicationFromSnapshot, validateRenderedProject } from '../src/publication/prepare-publication.js';
import { validatePublication } from '../src/publication/validate-publication.js';

const fixtures = fileURLToPath(new URL('./fixtures/', import.meta.url));
async function fixture(t, name = 'bilingual') {
  const directory = await mkdtemp(path.join(tmpdir(), 'wragsite-publication-'));
  t.after(() => rm(directory, { recursive: true, force: true }));
  const root = path.join(directory, 'website');
  await cp(path.join(fixtures, name), root, { recursive: true });
  const prepared = await prepareProject(root, {}, { captureAssets: true, captureSystemTemplates: true });
  return { root, directory, prepared };
}
function change(artifact, name, edit) {
  const file = artifact.files.find((item) => item.path === name);
  file.bytes = Buffer.from(edit(file.bytes.toString('utf8')));
}
function rejects(report, code) {
  assert.equal(report.valid, false);
  assert.ok(report.diagnostics.some((item) => item.code === code), JSON.stringify(report.diagnostics));
}

test('prepares a complete deterministic publication without touching public or private files', async (t) => {
  const { root, directory } = await fixture(t);
  await mkdir(path.join(directory, 'dist'));
  await writeFile(path.join(directory, 'dist/.htaccess'), 'manual hosting file');
  const artifact = await preparePublication(root);
  assert.equal(artifact.validation.valid, true, JSON.stringify(artifact.validation));
  assert.equal(artifact.stage, 'publication');
  assert.equal(artifact.published, false);
  assert.equal(artifact.files.length, 8);
  assert.equal(artifact.validation.stage, 'output');
  assert.equal(artifact.validation.rendered, true);
  assert.equal(artifact.validation.reviewStatus, 'not-assessed');
  const second = await preparePublication(root);
  assert.deepEqual(artifact.files, second.files);
  assert.deepEqual(await readdir(directory), ['dist', 'website']);
  assert.equal(await readFile(path.join(directory, 'dist/.htaccess'), 'utf8'), 'manual hosting file');
});

test('missing exports, omitted coverage, duplicate outputs, and private paths fail', async (t) => {
  const { prepared } = await fixture(t);
  for (const mutate of [
    (artifact) => { artifact.files = artifact.files.filter((file) => file.path !== 'llms.txt'); },
    (artifact) => change(artifact, 'llms-full.txt', () => '# Truncated\n'),
    (artifact) => { artifact.files.push(artifact.files[0]); },
    (artifact) => { artifact.files.push({ path: '.ai/private.md', kind: 'markdown', bytes: Buffer.from('private') }); },
  ]) {
    const artifact = preparePublicationFromSnapshot(prepared);
    mutate(artifact);
    assert.equal(validatePublication(prepared, artifact).valid, false);
  }
});

test('checks HTML navigation, same-origin absolute URLs, decoded paths, and actual fragments', async (t) => {
  const { prepared } = await fixture(t);
  for (const href of ['/en/missing/', 'https://example.invalid/en/#missing', '/%65n/#missing', 'javascript:bad']) {
    const artifact = preparePublicationFromSnapshot(prepared);
    change(artifact, 'en/index.html', (html) => html.replace('</main>', `<a href="${href}">Broken</a></main>`));
    assert.equal(validatePublication(prepared, artifact).valid, false, href);
  }
  const artifact = preparePublicationFromSnapshot(prepared);
  change(artifact, 'en/index.html', (html) => html.replace('</main>', '<a href="https://example.invalid/en/index.html#main">Alias</a><a href="https://offline.invalid/anything#absent">External</a></main>'));
  assert.equal(validatePublication(prepared, artifact).valid, true);
});

test('rejects duplicate fragment IDs, unsupported link constructs, and broken metadata', async (t) => {
  const { prepared } = await fixture(t);
  for (const [addition, code] of [
    ['<div id="main"></div>', 'E_OUTPUT_ID'],
    ['<img srcset="/not-checked.png 1x">', 'E_OUTPUT_LINK_SYNTAX'],
    ['<base href="https://elsewhere.invalid/">', 'E_OUTPUT_LINK_SYNTAX'],
  ]) {
    const artifact = preparePublicationFromSnapshot(prepared);
    change(artifact, 'en/index.html', (html) => html.replace('</main>', `${addition}</main>`));
    rejects(validatePublication(prepared, artifact), code);
  }
  const artifact = preparePublicationFromSnapshot(prepared);
  change(artifact, 'en/index.html', (html) => html.replace('hreflang="es"', 'hreflang="fr"'));
  rejects(validatePublication(prepared, artifact), 'E_OUTPUT_METADATA');
});

test('parses sitemap XML and detects wrong lastmod, missing alternates, and malformed XML', async (t) => {
  const { prepared } = await fixture(t);
  for (const edit of [
    (xml) => xml.replace(/<lastmod>[^<]+/, '<lastmod>1900-01-01'),
    (xml) => xml.replace(/<xhtml:link[^>]+hreflang="es"[^>]*>(?:<\/xhtml:link>)?/, ''),
    () => '<!DOCTYPE urlset [<!ENTITY x "private">]><urlset>&x;</urlset>',
    () => '<urlset><broken></urlset>',
  ]) {
    const artifact = preparePublicationFromSnapshot(prepared);
    change(artifact, 'sitemap.xml', edit);
    rejects(validatePublication(prepared, artifact), 'E_OUTPUT_SITEMAP');
  }
});

test('checks Markdown heading fragments and full-guide links without losing companion bytes', async (t) => {
  const { root } = await fixture(t, 'minimal');
  const file = path.join(root, 'content/pages/index/en.md');
  const original = `${await readFile(file, 'utf8')}\n## Details\n\nProse. [Go](#details)\n`;
  await writeFile(file, original);
  const artifact = await preparePublication(root);
  assert.equal(artifact.validation.valid, true, JSON.stringify(artifact.validation));
  assert.equal(artifact.files.find((item) => item.path === 'en/index.md').bytes.toString('utf8'), original);
  await writeFile(file, original.replace('[Go](#details)', '[Go](#absent)'));
  const report = await validateRenderedProject(root);
  rejects(report, 'E_OUTPUT_FRAGMENT');
});

test('uses captured companions and fails source errors with an honest nonrendered report', async (t) => {
  const { root, prepared } = await fixture(t);
  await writeFile(path.join(root, 'content/pages/index/en.md'), 'changed after capture');
  assert.equal(preparePublicationFromSnapshot(prepared).validation.valid, true);
  const report = await validateRenderedProject(root);
  assert.equal(report.valid, false);
  assert.equal(report.rendered, false);
  assert.ok(report.diagnostics.some((item) => item.code === 'E_FRONTMATTER'));
});

test('validates nested pages and locale-local reachability through actual HTML anchors', async (t) => {
  const { root } = await fixture(t, 'minimal');
  await cp(path.join(fixtures, 'nested-overlay'), root, { recursive: true });
  const artifact = await preparePublication(root);
  assert.equal(artifact.validation.valid, true, JSON.stringify(artifact.validation));
  const prepared = await prepareProject(root, {}, { captureAssets: true, captureSystemTemplates: true });
  change(artifact, 'en/index.html', (html) => html.replace(/<a href="\/en\/guides\/start\/"[^>]*>[^<]*<\/a>/g, 'Unlinked child'));
  rejects(validatePublication(prepared, artifact), 'E_OUTPUT_REACHABILITY');
});

test('honors explicitly configured hosting-owned x-default without inventing a root artifact', async (t) => {
  const { prepared } = await fixture(t);
  prepared.project.config.homepageXDefaultUrl = 'https://example.invalid/';
  const artifact = preparePublicationFromSnapshot(prepared);
  assert.equal(artifact.validation.valid, true, JSON.stringify(artifact.validation));
  assert.ok(!artifact.files.some((file) => file.path === 'index.html'));
});

test('checks cross-document Markdown references after aggregation and namespaced anchors', async (t) => {
  const { root } = await fixture(t);
  for (const locale of ['en', 'es']) {
    const file = path.join(root, `content/pages/index/${locale}.md`);
    await writeFile(file, `${await readFile(file, 'utf8')}\n<a id="details" name="details"></a>\n\n[Read][same]\n\n[same]: /${locale}/\n\n<a href="#details">Details</a>\n`);
  }
  const artifact = await preparePublication(root);
  assert.equal(artifact.validation.valid, true, JSON.stringify(artifact.validation));
});

test('validates copy/preserve assets against the captured plan and refuses opaque fragments', async (t) => {
  const { root } = await fixture(t, 'minimal');
  await mkdir(path.join(root, 'assets/shared'), { recursive: true });
  await writeFile(path.join(root, 'assets/shared/site.css'), 'body { color: black; }');
  const file = path.join(root, 'config/build.json');
  const config = JSON.parse(await readFile(file, 'utf8'));
  config.resources = { stylesheets: [{ scope: 'shared', kind: 'file', src: 'site.css' }] };
  await writeFile(file, JSON.stringify(config));
  const prepared = await prepareProject(root, {}, { captureAssets: true, captureSystemTemplates: true });
  const artifact = preparePublicationFromSnapshot(prepared);
  assert.equal(artifact.validation.valid, true);
  change(artifact, 'en/index.html', (html) => html.replace('</main>', '<a href="/assets/site.css#unknown">Opaque</a></main>'));
  rejects(validatePublication(prepared, artifact), 'E_OUTPUT_FRAGMENT');
  artifact.assets[0].bytes = Buffer.from('changed');
  rejects(validatePublication(prepared, artifact), 'E_OUTPUT_ASSET');
});

test('checks rendered titles, descriptions, document language, and extra JSON-LD scripts', async (t) => {
  const { prepared } = await fixture(t);
  for (const edit of [
    (html) => html.replace(/<title>[^<]*<\/title>/, '<title>Wrong title</title>'),
    (html) => html.replace('<meta name="description"', '<meta name="wrong-description"'),
    (html) => html.replace('lang="en"', 'lang="fr"'),
    (html) => html.replace('</body>', '<script type="application/ld+json">{}</script></body>'),
  ]) {
    const artifact = preparePublicationFromSnapshot(prepared);
    change(artifact, 'en/index.html', edit);
    rejects(validatePublication(prepared, artifact), 'E_OUTPUT_METADATA');
  }
});
