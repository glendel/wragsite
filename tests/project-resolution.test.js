import assert from 'node:assert/strict';
import { cp, mkdir, mkdtemp, readFile, readdir, rename, rm, symlink, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import test from 'node:test';
import { openProject, inventoryProject, inspectPage } from '../src/project/open-project.js';
import { ProjectLoadError, loadProject } from '../src/project/load-project.js';

const fixtures = fileURLToPath(new URL('./fixtures/', import.meta.url));

async function fixture(t, name = 'minimal') {
  const directory = await mkdtemp(path.join(tmpdir(), 'wragsite-resolution-'));
  t.after(() => rm(directory, { recursive: true, force: true }));
  const root = path.join(directory, 'website');
  await cp(path.join(fixtures, name), root, { recursive: true });
  return { root, directory };
}

async function edit(root, file, change) {
  const target = path.join(root, file);
  const value = JSON.parse(await readFile(target, 'utf8'));
  change(value);
  await writeFile(target, `${JSON.stringify(value, null, 2)}\n`);
}

async function addPage(root, key, config = {}) {
  const target = path.join(root, 'content/pages', key);
  const entries = await readdir(path.join(root, 'content/pages/index'), { withFileTypes: true });
  await mkdir(target, { recursive: true });
  for (const entry of entries.filter((item) => item.isFile())) {
    await cp(path.join(root, 'content/pages/index', entry.name), path.join(target, entry.name));
  }
  await writeFile(path.join(target, 'shared.json'), JSON.stringify(config));
}

function rejects(code, file) {
  return (error) => {
    assert.ok(error instanceof ProjectLoadError);
    assert.ok(error.diagnostics.some((item) => item.code === code
      && (file === undefined || item.file === file)), JSON.stringify(error.diagnostics));
    return true;
  };
}

test('discovers pages deterministically and derives homepage and nested routes', async (t) => {
  const { root } = await fixture(t);
  await addPage(root, 'zebra');
  await cp(path.join(fixtures, 'nested-overlay'), root, { recursive: true });
  await addPage(root, 'alpha');
  const project = await openProject(root);
  assert.deepEqual(project.pages.map((page) => page.key), ['index', 'alpha', 'guides/start', 'zebra']);
  const home = project.pages[0].routes.en;
  assert.equal(home.canonicalUrl, 'https://example.invalid/en/');
  assert.equal(home.htmlOutput, 'en/index.html');
  assert.equal(home.markdownOutput, 'en/index.md');
  const guide = project.pages[2].routes.en;
  assert.equal(guide.canonicalUrl, 'https://example.invalid/en/guides/start/');
  assert.equal(guide.markdownUrl, 'https://example.invalid/en/guides/start.md');
  assert.equal(guide.htmlOutput, 'en/guides/start/index.html');
});

test('defaults relationships through real ancestor pages and excludes container breadcrumbs', async (t) => {
  const { root } = await fixture(t);
  await cp(path.join(fixtures, 'nested-overlay'), root, { recursive: true });
  await edit(root, 'content/pages/guides/start/shared.json', (data) => { delete data.parent; });
  let project = await openProject(root);
  assert.equal(project.pages[1].relationships.parent, 'index');
  assert.deepEqual(project.pages[1].relationships.breadcrumbs, ['index', 'guides/start']);
  await mkdir(path.join(root, 'content/pages/guides'), { recursive: true });
  for (const filename of ['shared.json', 'en.json', 'en.md']) {
    await cp(path.join(root, 'content/pages/index', filename), path.join(root, 'content/pages/guides', filename));
  }
  project = await openProject(root);
  const guide = project.pages.find((page) => page.key === 'guides/start');
  assert.equal(guide.relationships.parent, 'guides');
  assert.deepEqual(guide.relationships.breadcrumbs, ['index', 'guides', 'guides/start']);
  assert.deepEqual(project.pages[0].relationships.children, ['guides']);
});

test('requires a homepage and rejects locale files without shared.json', async (t) => {
  const { root } = await fixture(t);
  await rename(path.join(root, 'content/pages/index'), path.join(root, 'content/pages/other'));
  await assert.rejects(openProject(root), rejects('E_HOMEPAGE_REQUIRED'));
  await rm(path.join(root, 'content/pages/other/shared.json'));
  await assert.rejects(openProject(root), rejects('E_PAGE_MARKER', 'content/pages/other'));
});

for (const key of ['assets', 'guides/assets', 'guides/index', 'index/child', 'Uppercase']) {
  test(`rejects reserved or invalid route ${key}`, async (t) => {
    const { root } = await fixture(t);
    await addPage(root, key);
    await assert.rejects(openProject(root), rejects('E_ROUTE'));
  });
}

test('diagnoses unrecognized page-tree files and undeclared locale pairs', async (t) => {
  const { root } = await fixture(t);
  await writeFile(path.join(root, 'content/pages/index/notes.txt'), 'extra');
  await assert.rejects(openProject(root), rejects('E_UNEXPECTED_FILE'));
  await rm(path.join(root, 'content/pages/index/notes.txt'));
  await cp(path.join(root, 'content/pages/index/en.json'), path.join(root, 'content/pages/index/fr.json'));
  await assert.rejects(openProject(root), rejects('E_UNDECLARED_LOCALE'));
});

test('rejects wrong locale filename casing even on a case-insensitive filesystem', async (t) => {
  const { root } = await fixture(t);
  const file = path.join(root, 'content/pages/index/en.json');
  await rename(file, `${file}.tmp`);
  await rename(`${file}.tmp`, path.join(root, 'content/pages/index/EN.json'));
  await assert.rejects(openProject(root), rejects('E_FILENAME_CASE'));
  await assert.rejects(loadProject(root), rejects('E_FILENAME_CASE'));
});

test('rejects incorrectly cased configuration directories consistently across platforms', async (t) => {
  const { root } = await fixture(t);
  await rename(path.join(root, 'config'), path.join(root, 'config-tmp'));
  await rename(path.join(root, 'config-tmp'), path.join(root, 'Config'));
  await assert.rejects(openProject(root), rejects('E_FILENAME_CASE', 'config/build.json'));
});

test('rejects symlinked page directories and detects source-root escapes', async (t) => {
  const { root, directory } = await fixture(t);
  await symlink(path.join(root, 'content/pages/index'), path.join(root, 'content/pages/alias'),
    process.platform === 'win32' ? 'junction' : 'dir');
  await assert.rejects(openProject(root), rejects('E_SYMLINK'));
  await rm(path.join(root, 'content/pages/alias'));
  const outside = path.join(directory, 'outside');
  await cp(path.join(root, 'content/pages'), outside, { recursive: true });
  await rm(path.join(root, 'content/pages'), { recursive: true });
  await symlink(outside, path.join(root, 'content/pages'), process.platform === 'win32' ? 'junction' : 'dir');
  await assert.rejects(openProject(root), rejects('E_PATH_ESCAPE'));
});

test('missing required locale content remains a structural failure', async (t) => {
  const { root } = await fixture(t, 'bilingual');
  await rm(path.join(root, 'content/pages/index/es.md'));
  await assert.rejects(openProject(root), rejects('E_FILE_READ', 'content/pages/index/es.md'));
});

test('resolves regional locale output folders with canonical language identities', async (t) => {
  const { root } = await fixture(t);
  await edit(root, 'config/languages.json', (data) => {
    data.defaultLocale = 'es-CO';
    data.locales = [{ code: 'es-CO', direction: 'ltr' }];
  });
  await rename(path.join(root, 'content/shared/en.json'), path.join(root, 'content/shared/es-CO.json'));
  for (const ext of ['json', 'md']) {
    await rename(path.join(root, `content/pages/index/en.${ext}`), path.join(root, `content/pages/index/es-CO.${ext}`));
  }
  const project = await openProject(root);
  assert.equal(project.pages[0].routes['es-CO'].canonicalUrl, 'https://example.invalid/es-co/');
  const view = inspectPage(project, 'index', 'es-CO');
  assert.equal(view.language.code, 'es-CO');
  assert.equal(view.language.outputDir, 'es-co');
});

test('rejects locale outputs colliding with the global assets directory', async (t) => {
  const { root } = await fixture(t);
  await edit(root, 'config/languages.json', (data) => {
    data.defaultLocale = 'assets';
    data.locales = [{ code: 'assets', direction: 'ltr' }];
  });
  await rename(path.join(root, 'content/shared/en.json'), path.join(root, 'content/shared/assets.json'));
  for (const ext of ['json', 'md']) {
    await rename(path.join(root, `content/pages/index/en.${ext}`), path.join(root, `content/pages/index/assets.${ext}`));
  }
  await assert.rejects(openProject(root), rejects('E_OUTPUT_COLLISION'));
});

for (const config of [{ parent: 'missing' }, { parent: 'other' }, { related: ['missing'] }, { related: ['other'] }]) {
  test(`rejects invalid relationship ${JSON.stringify(config)}`, async (t) => {
    const { root } = await fixture(t);
    await addPage(root, 'other', config);
    await assert.rejects(openProject(root), rejects('E_RELATIONSHIP'));
  });
}

test('rejects homepage parents and parent cycles but allows related-page cycles', async (t) => {
  const { root } = await fixture(t);
  await addPage(root, 'alpha', { parent: 'beta' });
  await addPage(root, 'beta', { parent: 'alpha' });
  await assert.rejects(openProject(root), rejects('E_PARENT_CYCLE'));
  await edit(root, 'content/pages/alpha/shared.json', (data) => { delete data.parent; data.related = ['beta']; });
  await edit(root, 'content/pages/beta/shared.json', (data) => { delete data.parent; data.related = ['alpha']; });
  assert.equal((await openProject(root)).pages.length, 3);
  await edit(root, 'content/pages/index/shared.json', (data) => { data.parent = 'alpha'; });
  await assert.rejects(openProject(root), rejects('E_RELATIONSHIP'));
});

test('resolves navigation in the current locale and rejects nonexistent references', async (t) => {
  const { root } = await fixture(t, 'bilingual');
  await addPage(root, 'overview');
  for (const code of ['en', 'es']) {
    await edit(root, `content/shared/${code}.json`, (data) => {
      data.navigation = [{ page: 'overview', label: code === 'en' ? 'Overview' : 'Resumen' }];
    });
  }
  let project = await openProject(root);
  assert.equal(inspectPage(project, 'index', 'es').derived.navigation[0].href, '/es/overview/');
  await edit(root, 'content/shared/es.json', (data) => { data.navigation[0].page = 'missing'; });
  await assert.rejects(openProject(root), rejects('E_RELATIONSHIP', 'content/shared/es.json'));
});

test('inspection distinguishes sources, defaults, derived values, and origin overrides', async (t) => {
  const { root } = await fixture(t);
  const project = await openProject(root, { origin: 'https://preview.example.invalid' });
  const view = inspectPage(project, 'index', 'en');
  assert.equal(view.page.content.title, 'Sample introduction');
  assert.equal(view.derived.metaTitle, view.page.content.title);
  assert.deepEqual(view.provenance['/page/content/title'], {
    kind: 'source', file: 'content/pages/index/en.json', field: '/title',
  });
  assert.equal(view.provenance['/page/config/template'].kind, 'default');
  assert.equal(view.provenance['/derived/canonicalUrl'].kind, 'derived');
  assert.equal(view.provenance['/derived/canonicalUrl'].inputs[0].kind, 'override');
  assert.equal(view.provenance['/derived/navigation'].inputs[0].file, 'content/shared/en.json');
  assert.equal(view.provenance['/derived/breadcrumbs'].inputs[0].file, 'content/pages/index/shared.json');
  assert.equal(view.markdown.text, await readFile(path.join(root, 'content/pages/index/en.md'), 'utf8'));
  assert.ok(!JSON.stringify(view).includes('"type":"Buffer"'));
  await edit(root, 'config/build.json', (data) => { data.defaultTemplate = 'basic'; });
  await edit(root, 'content/pages/index/shared.json', (data) => { data.template = 'basic'; });
  const explicit = inspectPage(await openProject(root), 'index', 'en');
  assert.equal(explicit.provenance['/page/config/template'].kind, 'source');
});

test('resolves footer references and metadata overrides with accurate provenance', async (t) => {
  const { root } = await fixture(t);
  await addPage(root, 'about');
  await edit(root, 'content/shared/en.json', (data) => {
    data.footer = { links: [{ page: 'about', label: 'About' }] };
  });
  await edit(root, 'content/pages/index/en.json', (data) => {
    data.meta = { title: 'A distinct metadata title' };
  });
  const view = inspectPage(await openProject(root), 'index', 'en');
  assert.equal(view.derived.footerLinks[0].href, '/en/about/');
  assert.equal(view.derived.metaTitle, 'A distinct metadata title');
  assert.equal(view.provenance['/derived/metaTitle'].inputs[0].field, '/meta/title');
  assert.equal(view.provenance['/derived/footerLinks'].inputs[0].field, '/footer/links');
});

test('openProject rejects unsupported options rather than accepting caller page selection', async (t) => {
  const { root } = await fixture(t);
  for (const options of [null, [], { pageKeys: ['index'] }, { extra: true }]) {
    await assert.rejects(openProject(root, options), rejects('E_OPTIONS'));
  }
});

test('inventory is deterministic, inspection validates selection, and both remain read-only', async (t) => {
  const { root, directory } = await fixture(t);
  await addPage(root, 'other');
  const source = await readFile(path.join(root, 'config/build.json'));
  await mkdir(path.join(directory, 'dist'));
  await writeFile(path.join(directory, 'dist/manual.txt'), 'keep');
  const first = await openProject(root);
  const before = JSON.stringify(first);
  const inventory = inventoryProject(first);
  assert.equal(inventory.pages.length, 2);
  assert.equal(inventory.defaultLocale, 'en');
  assert.equal(inventory.pages[1].locales[0].htmlOutput, 'en/other/index.html');
  assert.deepEqual(inventory, inventoryProject(await openProject(root)));
  inspectPage(first, 'index', 'en');
  assert.equal(JSON.stringify(first), before);
  assert.throws(() => inspectPage(first, 'missing', 'en'), rejects('E_SELECTION'));
  assert.throws(() => inspectPage(first, 'index', 'fr'), rejects('E_SELECTION'));
  assert.deepEqual(await readFile(path.join(root, 'config/build.json')), source);
  assert.deepEqual((await readdir(directory)).sort(), ['dist', 'website']);
  assert.equal(await readFile(path.join(directory, 'dist/manual.txt'), 'utf8'), 'keep');
});
