import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { mkdir, mkdtemp, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { TextDecoder } from 'node:util';
import test from 'node:test';
import { DOMParser } from '@xmldom/xmldom';
import { buildProject } from '../src/build/build-project.js';
import { openProject, inspectPage } from '../src/project/open-project.js';
import { preparePublication } from '../src/publication/prepare-publication.js';
import { createLibrary, libraryPrivateMarker } from './fixtures/library.js';

const repo = fileURLToPath(new URL('../', import.meta.url));
const cli = path.join(repo, 'src/cli.js');
async function snapshot(root) {
  const result = {};
  async function visit(directory, prefix = '') {
    let entries;
    try { entries = await readdir(directory, { withFileTypes: true }); }
    catch (error) { if (error.code === 'ENOENT') return; throw error; }
    for (const item of entries.sort((a, b) => a.name < b.name ? -1 : a.name > b.name ? 1 : 0)) {
      const key = `${prefix}${item.name}`;
      if (item.isDirectory()) await visit(path.join(directory, item.name), `${key}/`);
      else result[key] = createHash('sha256').update(await readFile(path.join(directory, item.name))).digest('hex');
    }
  }
  await visit(root);
  return result;
}
async function fixture(t, basePath = '/') {
  const directory = await mkdtemp(path.join(tmpdir(), 'wragsite-library-'));
  t.after(() => rm(directory, { recursive: true, force: true }));
  const root = path.join(directory, 'website');
  await createLibrary(root, { basePath });
  return { directory, root, dist: path.join(directory, 'dist') };
}
function command(directory, ...args) {
  return JSON.parse(execFileSync(process.execPath, [cli, ...args, '--json'], { cwd: directory, encoding: 'utf8', timeout: 30000 }));
}
const rejection = (code) => (error) => {
  assert.ok(error.diagnostics?.some((item) => item.code === code), JSON.stringify(error.diagnostics));
  return true;
};

for (const basePath of ['/', '/collections/library/']) {
  test(`independent en/fr consumer builds completely at ${basePath} without touching core or demo`, async (t) => {
    const protectedRoots = ['src', 'website', 'dist'];
    const before = [];
    for (const name of protectedRoots) before.push(await snapshot(path.join(repo, name)));
    t.after(async () => {
      for (const [index, name] of protectedRoots.entries()) assert.deepEqual(await snapshot(path.join(repo, name)), before[index], name);
    });
    const { directory, root, dist } = await fixture(t, basePath);
    const source = await snapshot(root);
    assert.equal(command(directory, 'inventory').data.site.name, 'Fieldnote Library');
    const view = command(directory, 'inspect', '--page', 'guides/reading', '--locale', 'fr').data;
    assert.equal(view.derived.path, `${basePath}fr/guides/reading/`);
    assert.equal(command(directory, 'validate', '--rendered').data.valid, true);
    assert.equal(command(directory, 'build', '--dry-run').data.applied, false);
    assert.deepEqual(await readdir(directory), ['website']);
    await mkdir(dist);
    await writeFile(path.join(dist, '.htaccess'), '# independent manual policy\n');
    assert.equal(command(directory, 'build').data.applied, true);
    const publication = await preparePublication(root);
    assert.equal(publication.validation.valid, true);
    assert.equal(publication.inventory.length, 4);
    const output = await snapshot(dist);
    assert.equal(Object.keys(output).length, 15);
    assert.ok(output['fr/guides/reading/index.html']);
    assert.ok(output['fr/guides/reading.md']);
    assert.ok(!output['index.html']);
    const full = await readFile(path.join(dist, 'llms-full.txt'), 'utf8');
    const compact = await readFile(path.join(dist, 'llms.txt'), 'utf8');
    for (const record of publication.inventory) {
      assert.deepEqual(await readFile(path.join(dist, record.markdownOutput)), await readFile(path.join(root, `content/pages/${record.page}/${record.locale}.md`)));
      assert.ok(full.includes(`Additional library context for ${record.locale} ${record.page.replaceAll('/', ' ')}`));
      assert.ok(compact.includes(record.canonicalUrl));
      assert.ok(compact.includes(record.markdownUrl));
    }
    const doc = new DOMParser({ onError: () => { throw new Error('Invalid sitemap XML'); } }).parseFromString(await readFile(path.join(dist, 'sitemap.xml'), 'utf8'), 'application/xml');
    assert.equal(doc.getElementsByTagNameNS('http://www.sitemaps.org/schemas/sitemap/0.9', 'url').length, 4);
    assert.equal(doc.getElementsByTagNameNS('http://www.w3.org/1999/xhtml', 'link').length, 12);
    const home = await readFile(path.join(dist, 'en/index.html'), 'utf8');
    assert.ok(home.indexOf('id="catalog"') < home.indexOf('id="welcome"'));
    assert.ok(home.includes(`${basePath}assets/library.css`));
    assert.ok(!home.includes('todoenunico.com'));
    for (const file of Object.keys(output).filter((name) => !name.endsWith('.htaccess'))) {
      const bytes = await readFile(path.join(dist, file));
      const text = new TextDecoder('utf-8', { fatal: true }).decode(bytes);
      assert.ok(!text.includes(libraryPrivateMarker), file);
      assert.ok(!text.includes('Synthetic library guidance'), file);
      assert.ok(!bytes.includes(13), file);
      assert.equal(bytes.at(-1), 10, file);
    }
    assert.ok((await buildProject(root)).changes.every((item) => item.action === 'unchanged'));
    assert.deepEqual(await snapshot(dist), output);
    assert.deepEqual(await snapshot(root), source);
  });
}

test('independent consumer preserves its last good artifact on missing translations and broken output links', async (t) => {
  const { root, dist, directory } = await fixture(t, '/library/');
  await buildProject(root);
  const before = await snapshot(dist);
  const manifest = await readFile(path.join(directory, '.build/wragsite/manifest.json'));
  const companion = path.join(root, 'content/pages/guides/reading/fr.md');
  const bytes = await readFile(companion);
  await rm(companion);
  await assert.rejects(buildProject(root), rejection('E_FILE_READ'));
  assert.deepEqual(await snapshot(dist), before);
  await writeFile(companion, bytes);
  const template = path.join(root, 'templates/pages/basic.html');
  await writeFile(template, `${await readFile(template, 'utf8')}<a href="/library/fr/absent/">Broken</a>\n`);
  await assert.rejects(buildProject(root), rejection('E_OUTPUT_LINK'));
  assert.deepEqual(await snapshot(dist), before);
  assert.deepEqual(await readFile(path.join(directory, '.build/wragsite/manifest.json')), manifest);
});

test('independent consumers in separate directories produce identical bytes and support an origin override', async (t) => {
  const first = await fixture(t, '/library/');
  const second = await fixture(t, '/library/');
  await buildProject(first.root);
  await buildProject(second.root);
  assert.deepEqual(await snapshot(first.dist), await snapshot(second.dist));
  const project = await openProject(second.root, { origin: 'https://review.example.invalid' });
  assert.equal(inspectPage(project, 'guides/reading', 'fr').derived.canonicalUrl, 'https://review.example.invalid/library/fr/guides/reading/');
  const publication = await preparePublication(second.root, { origin: 'https://review.example.invalid' });
  assert.equal(publication.validation.valid, true);
  assert.ok(publication.inventory.every((record) => record.canonicalUrl.startsWith('https://review.example.invalid/library/')));
});
