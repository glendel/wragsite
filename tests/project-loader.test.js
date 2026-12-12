import assert from 'node:assert/strict';
import { cp, mkdir, mkdtemp, readFile, readdir, rm, symlink, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import test from 'node:test';
import { loadProject, ProjectLoadError } from '../src/project/load-project.js';

const fixtures = fileURLToPath(new URL('./fixtures/', import.meta.url));

async function copyFixture(t, name = 'minimal') {
  const temporary = await mkdtemp(path.join(tmpdir(), 'wragsite-loader-'));
  t.after(() => rm(temporary, { recursive: true, force: true }));
  const root = path.join(temporary, 'website');
  await cp(path.join(fixtures, name), root, { recursive: true });
  return { root, temporary };
}

async function editJson(root, file, edit) {
  const destination = path.join(root, file);
  const data = JSON.parse(await readFile(destination, 'utf8'));
  edit(data);
  await writeFile(destination, `${JSON.stringify(data, null, 2)}\n`);
}

function diagnostic(code, file, field) {
  return (error) => {
    assert.ok(error instanceof ProjectLoadError);
    assert.ok(error.diagnostics.some((item) => item.code === code
      && item.file === file && item.field === field), JSON.stringify(error.diagnostics));
    assert.doesNotThrow(() => JSON.stringify(error.diagnostics));
    return true;
  };
}

test('loads explicit roots and applies documented defaults without editing sources', async (t) => {
  const { root } = await copyFixture(t);
  const before = await readFile(path.join(root, 'content/pages/index/shared.json'));
  const project = await loadProject(root);
  assert.equal(project.root, root);
  assert.equal(project.config.origin, 'https://example.invalid');
  assert.equal(project.config.defaultTemplate, 'basic');
  assert.equal(project.config.robots, 'index,follow');
  assert.equal(project.languages.defaultLocale, 'en');
  assert.equal(project.shared.en.summary, 'A synthetic information website.');
  assert.deepEqual(project.pages[0].config, { template: 'basic', related: [], sectionOrder: [] });
  assert.equal(project.pages[0].content.en.title, 'Sample introduction');
  assert.equal(project.pages[0].sources.content.en, 'content/pages/index/en.json');
  assert.deepEqual(await readFile(path.join(root, 'content/pages/index/shared.json')), before);
});

test('loads a bilingual landing fixture and preserves companion bytes', async (t) => {
  const { root } = await copyFixture(t, 'bilingual');
  const project = await loadProject(root);
  assert.deepEqual(project.languages.locales.map((locale) => locale.code), ['en', 'es']);
  assert.equal(project.pages[0].config.template, 'landing');
  assert.deepEqual(project.pages[0].config.sectionOrder, ['introduction']);
  for (const locale of ['en', 'es']) {
    assert.deepEqual(project.pages[0].markdown[locale],
      await readFile(path.join(root, `content/pages/index/${locale}.md`)));
  }
});

test('loads explicitly selected nested pages without interpreting a container as a page', async (t) => {
  const { root } = await copyFixture(t);
  await cp(path.join(fixtures, 'nested-overlay'), root, { recursive: true });
  const project = await loadProject(root, { pageKeys: ['index', 'guides/start'] });
  assert.deepEqual(project.pages.map((page) => page.key), ['index', 'guides/start']);
  assert.equal(project.pages[1].content.en.title, 'Sample guide');
});

test('does not scan unspecified pages or create output/build state', async (t) => {
  const { root, temporary } = await copyFixture(t);
  await mkdir(path.join(root, 'content/pages/not-selected'));
  await writeFile(path.join(root, 'content/pages/not-selected/shared.json'), '{');
  const dist = path.join(temporary, 'dist');
  await mkdir(dist);
  await writeFile(path.join(dist, 'keep.txt'), 'manual\n');
  await loadProject(root);
  assert.deepEqual((await readdir(temporary)).sort(), ['dist', 'website']);
  assert.equal(await readFile(path.join(dist, 'keep.txt'), 'utf8'), 'manual\n');
});

test('can override origin without changing its authored source', async (t) => {
  const { root } = await copyFixture(t);
  const project = await loadProject(root, { origin: 'https://preview.example.invalid/' });
  assert.equal(project.config.origin, 'https://preview.example.invalid');
  assert.equal(JSON.parse(await readFile(path.join(root, 'config/build.json'), 'utf8')).origin,
    'https://example.invalid');
});

test('requires an explicit absolute root', async () => {
  for (const root of [undefined, '', 'website']) {
    await assert.rejects(loadProject(root), diagnostic('E_PROJECT_ROOT', '.', ''));
  }
});

test('reports missing root and missing required configuration', async (t) => {
  const { root, temporary } = await copyFixture(t);
  await assert.rejects(loadProject(path.join(temporary, 'missing')),
    diagnostic('E_PROJECT_ROOT', '.', ''));
  await rm(path.join(root, 'config/build.json'));
  await assert.rejects(loadProject(root), diagnostic('E_FILE_READ', 'config/build.json', ''));
});

test('reports malformed JSON and rejects malformed UTF-8', async (t) => {
  const { root } = await copyFixture(t);
  await writeFile(path.join(root, 'config/build.json'), '{');
  await assert.rejects(loadProject(root), diagnostic('E_JSON_PARSE', 'config/build.json', ''));
  await writeFile(path.join(root, 'config/build.json'), new Uint8Array([0xff]));
  await assert.rejects(loadProject(root), diagnostic('E_ENCODING', 'config/build.json', ''));
});

test('reports required fields, unknown keys, and wrong types without coercion', async (t) => {
  const { root } = await copyFixture(t);
  await editJson(root, 'config/build.json', (data) => {
    delete data.site.name;
    data.mystery = true;
    data.defaultTemplate = 12;
  });
  await assert.rejects(loadProject(root), (error) => {
    for (const field of ['/site/name', '/mystery', '/defaultTemplate']) {
      diagnostic('E_SCHEMA', 'config/build.json', field)(error);
    }
    return true;
  });
});

for (const origin of ['ftp://example.invalid', 'https://example.invalid/path',
  'https://user:secret@example.invalid', 'https://example.invalid?q=1',
  'https://example.invalid#fragment', 'https:example.invalid', ' https://example.invalid',
  'https://example.invalid/a/..', 'https://example.invalid/./', 'https://@example.invalid',
  'https://exam\nple.invalid']) {
  test(`rejects non-origin URL ${JSON.stringify(origin.replace('user:secret', 'redacted'))}`, async (t) => {
    const { root } = await copyFixture(t);
    await editJson(root, 'config/build.json', (data) => { data.origin = origin; });
    await assert.rejects(loadProject(root), diagnostic('E_SCHEMA', 'config/build.json', '/origin'));
  });
}

test('rejects invalid origin overrides with an options diagnostic', async (t) => {
  const { root } = await copyFixture(t);
  await assert.rejects(loadProject(root, { origin: 'https://example.invalid/path' }),
    diagnostic('E_OPTIONS', '<options>', '/origin'));
});

test('requires valid canonical locale identities and a declared default', async (t) => {
  const { root } = await copyFixture(t);
  await editJson(root, 'config/languages.json', (data) => {
    data.locales[0].code = 'es_CO';
  });
  await assert.rejects(loadProject(root),
    diagnostic('E_SCHEMA', 'config/languages.json', '/locales/0/code'));
  await writeFile(path.join(root, 'config/languages.json'), JSON.stringify({
    defaultLocale: 'fr', locales: [{ code: 'en', direction: 'ltr' }],
  }));
  await assert.rejects(loadProject(root),
    diagnostic('E_DEFAULT_LOCALE', 'config/languages.json', '/defaultLocale'));
});

test('rejects duplicate locale identities even with different properties', async (t) => {
  const { root } = await copyFixture(t);
  await editJson(root, 'config/languages.json', (data) => {
    data.locales.push({ code: 'en', direction: 'rtl' });
  });
  await assert.rejects(loadProject(root),
    diagnostic('E_DUPLICATE_LOCALE', 'config/languages.json', '/locales/1/code'));
});

test('rejects missing selected locale JSON or Markdown with page/locale context', async (t) => {
  const { root } = await copyFixture(t, 'bilingual');
  const file = 'content/pages/index/es.md';
  await rm(path.join(root, file));
  await assert.rejects(loadProject(root), (error) => {
    diagnostic('E_FILE_READ', file, '')(error);
    assert.equal(error.diagnostics[0].page, 'index');
    assert.equal(error.diagnostics[0].locale, 'es');
    return true;
  });
});

test('rejects invalid page input before using it as a filesystem path', async (t) => {
  const { root } = await copyFixture(t);
  for (const pageKeys of [null, [], ['../outside'], ['a/../../outside'], ['a\\b'], [''], ['index', 'index'], 'index']) {
    await assert.rejects(loadProject(root, { pageKeys }),
      diagnostic('E_OPTIONS', '<options>', '/pageKeys'));
  }
});

test('selected page schema errors include the original field and source context', async (t) => {
  const { root } = await copyFixture(t);
  await editJson(root, 'content/pages/index/en.json', (data) => { data.title = 1; });
  await assert.rejects(loadProject(root), (error) => {
    diagnostic('E_SCHEMA', 'content/pages/index/en.json', '/title')(error);
    assert.equal(error.diagnostics[0].page, 'index');
    assert.equal(error.diagnostics[0].locale, 'en');
    return true;
  });
});

test('reports missing shared content, page configuration, and locale JSON', async (t) => {
  for (const file of ['content/shared/en.json', 'content/pages/index/shared.json', 'content/pages/index/en.json']) {
    const { root } = await copyFixture(t);
    await rm(path.join(root, file));
    await assert.rejects(loadProject(root), diagnostic('E_FILE_READ', file, ''));
  }
});

test('validates shared copy and page configuration without silently discarding unknown fields', async (t) => {
  const { root } = await copyFixture(t);
  await editJson(root, 'content/shared/en.json', (data) => { data.summary = '   '; });
  await assert.rejects(loadProject(root), diagnostic('E_SCHEMA', 'content/shared/en.json', '/summary'));
  await editJson(root, 'content/shared/en.json', (data) => { data.summary = 'Synthetic summary.'; });
  await editJson(root, 'content/pages/index/shared.json', (data) => { data.route = '/other/'; });
  await assert.rejects(loadProject(root), diagnostic('E_SCHEMA', 'content/pages/index/shared.json', '/route'));
});

test('rejects invalid options and directory inputs with structured errors', async (t) => {
  const { root } = await copyFixture(t);
  for (const options of [null, [], { unknown: true }]) {
    await assert.rejects(loadProject(root, options), diagnostic('E_OPTIONS', '<options>', ''));
  }
  await assert.rejects(loadProject(path.join(root, 'config/build.json')),
    diagnostic('E_PROJECT_ROOT', '.', ''));
  await rm(path.join(root, 'config/build.json'));
  await mkdir(path.join(root, 'config/build.json'));
  await assert.rejects(loadProject(root), diagnostic('E_FILE_READ', 'config/build.json', ''));
});

test('accepts regional locale identity without deriving public paths', async (t) => {
  const { root } = await copyFixture(t);
  await editJson(root, 'config/languages.json', (data) => {
    data.defaultLocale = 'es-CO';
    data.locales = [{ code: 'es-CO', direction: 'ltr' }];
  });
  await cp(path.join(root, 'content/shared/en.json'), path.join(root, 'content/shared/es-CO.json'));
  for (const extension of ['json', 'md']) {
    await cp(path.join(root, `content/pages/index/en.${extension}`),
      path.join(root, `content/pages/index/es-CO.${extension}`));
  }
  const project = await loadProject(root);
  assert.equal(project.languages.defaultLocale, 'es-CO');
  assert.equal(project.pages[0].content['es-CO'].title, 'Sample introduction');
  assert.equal(project.pages[0].canonical, undefined);
});

test('rejects input files resolving outside the website root', async (t) => {
  const { root, temporary } = await copyFixture(t);
  const external = path.join(temporary, 'external-config');
  await cp(path.join(root, 'config'), external, { recursive: true });
  await rm(path.join(root, 'config'), { recursive: true });
  await symlink(external, path.join(root, 'config'), process.platform === 'win32' ? 'junction' : 'dir');
  await assert.rejects(loadProject(root), diagnostic('E_PATH_ESCAPE', 'config/build.json', ''));
});
