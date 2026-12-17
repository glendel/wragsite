import assert from 'node:assert/strict';
import { cp, mkdir, mkdtemp, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parse } from 'parse5';
import test from 'node:test';
import { renderProject, renderPreparedProject } from '../src/render/render-project.js';
import { prepareProject } from '../src/project/validate-project.js';

const fixtures = fileURLToPath(new URL('./fixtures/', import.meta.url));
async function fixture(t, name = 'minimal') {
  const directory = await mkdtemp(path.join(tmpdir(), 'wragsite-rendering-'));
  t.after(() => rm(directory, { recursive: true, force: true }));
  const root = path.join(directory, 'website');
  await cp(path.join(fixtures, name), root, { recursive: true });
  return { root, directory };
}
async function edit(root, file, change) {
  const target = path.join(root, file);
  const data = JSON.parse(await readFile(target, 'utf8'));
  change(data);
  await writeFile(target, `${JSON.stringify(data, null, 2)}\n`);
}
function nodes(html) {
  const result = [];
  function walk(node) {
    result.push(node);
    for (const child of node.childNodes ?? []) walk(child);
  }
  walk(parse(html));
  return result;
}
const attr = (node, name) => node.attrs?.find((item) => item.name === name)?.value;
const text = (node) => node.nodeName === '#text' ? node.value : (node.childNodes ?? []).map(text).join('');
const rejection = (code) => (error) => {
  assert.ok(error.diagnostics?.some((item) => item.code === code), JSON.stringify(error.diagnostics));
  return true;
};

test('social image metadata carries type, HTTPS URL, dimensions, alt and authored modification date', async (t) => {
  const { root } = await fixture(t);
  await edit(root, 'content/pages/index/en.json', data => {
    data.assets = { preview: { scope: 'external', kind: 'image', src: 'https://media.example.invalid/preview.JPG?v=2', alt: 'Representative scene', width: 1200, height: 630 } };
    data.social = { openGraph: { image: 'preview' } };
  });
  const result = await renderProject(root);
  const dom = nodes(result.files[0].bytes.toString('utf8'));
  const value = (key, attribute = 'property') => attr(dom.find(node => node.tagName === 'meta' && attr(node, attribute) === key), 'content');
  assert.equal(value('og:image:type'), 'image/jpeg');
  assert.equal(value('og:image:secure_url'), 'https://media.example.invalid/preview.JPG?v=2');
  assert.equal(value('og:image:width'), '1200');
  assert.equal(value('og:image:height'), '630');
  assert.equal(value('og:image:alt'), 'Representative scene');
  assert.equal(value('twitter:image', 'name'), value('og:image'));
  assert.equal(value('twitter:card', 'name'), 'summary_large_image');
  const graph = JSON.parse(text(dom.find(node => node.tagName === 'script' && attr(node, 'type') === 'application/ld+json')))['@graph'];
  const page = graph.find(item => item['@type'] === 'WebPage');
  const authored = JSON.parse(await readFile(path.join(root, 'content/pages/index/en.json'), 'utf8'));
  assert.equal(page.dateModified, authored.updatedAt);
  assert.equal(page.primaryImageOfPage.url, value('og:image'));
  await edit(root, 'content/pages/index/en.json', data => { data.assets.preview.src = 'http://media.example.invalid/no-extension'; });
  const plain = nodes((await renderProject(root)).files[0].bytes.toString('utf8'));
  assert.ok(!plain.some(node => node.tagName === 'meta' && ['og:image:type', 'og:image:secure_url'].includes(attr(node, 'property'))));
});

test('renders both layouts and locales into deterministic HTML bytes without publishing', async (t) => {
  for (const name of ['minimal', 'bilingual']) {
    const { root, directory } = await fixture(t, name);
    const first = await renderProject(root);
    const second = await renderProject(root);
    assert.equal(first.published, false);
    assert.equal(first.stage, 'rendered');
    assert.equal(first.files.length, name === 'minimal' ? 1 : 2);
    for (const [index, file] of first.files.entries()) {
      assert.deepEqual(file.bytes, second.files[index].bytes);
      assert.equal(file.kind, 'html');
      assert.ok(!file.bytes.toString('utf8').includes('\r'));
      const dom = nodes(file.bytes.toString('utf8'));
      assert.equal(attr(dom.find((node) => node.tagName === 'html'), 'lang'), file.locale);
      assert.equal(dom.filter((node) => node.tagName === 'h1').length, 1);
      assert.equal(dom.filter((node) => node.tagName === 'main' && attr(node, 'id') === 'main').length, 1);
    }
    assert.deepEqual(await readdir(directory), ['website']);
  }
});

test('uses localized accessibility and machine-access labels with no English fallback', async (t) => {
  const { root } = await fixture(t, 'bilingual');
  const result = await renderProject(root);
  const spanish = result.files.find((file) => file.locale === 'es').bytes.toString('utf8');
  assert.ok(spanish.includes('Saltar al contenido'));
  assert.ok(spanish.includes('Versi\u00f3n Markdown'));
  assert.ok(!spanish.includes('Skip to content'));
  await edit(root, 'content/shared/es.json', (data) => { delete data.labels; });
  await assert.rejects(renderProject(root), rejection('E_RENDER_LABELS'));
});

test('emits canonical, reciprocal alternates, social defaults, and safe structured facts', async (t) => {
  const { root } = await fixture(t, 'bilingual');
  const result = await renderProject(root);
  const dom = nodes(result.files[0].bytes.toString('utf8'));
  assert.equal(attr(dom.find((node) => node.tagName === 'link' && attr(node, 'rel') === 'canonical'), 'href'), 'https://example.invalid/en/');
  assert.ok(dom.some((node) => node.tagName === 'link' && attr(node, 'hreflang') === 'es' && attr(node, 'href') === 'https://example.invalid/es/'));
  assert.ok(dom.some((node) => node.tagName === 'meta' && attr(node, 'property') === 'og:title' && attr(node, 'content') === 'Sample observatory'));
  const graph = JSON.parse(text(dom.find((node) => node.tagName === 'script' && attr(node, 'type') === 'application/ld+json')))['@graph'];
  assert.deepEqual(graph.map((entry) => entry['@type']), ['WebSite', 'WebPage', 'BreadcrumbList']);
  assert.ok(!graph.some((entry) => ['Organization', 'SoftwareApplication'].includes(entry['@type'])));
});

test('renders nested breadcrumbs, children, and exact companion links', async (t) => {
  const { root } = await fixture(t);
  await cp(path.join(fixtures, 'nested-overlay'), root, { recursive: true });
  const result = await renderProject(root);
  const child = result.files.find((file) => file.page === 'guides/start');
  assert.equal(child.path, 'en/guides/start/index.html');
  const dom = nodes(child.bytes.toString('utf8'));
  assert.ok(dom.some((node) => node.tagName === 'link' && attr(node, 'type') === 'text/markdown'
    && attr(node, 'href') === '/en/guides/start.md'));
  const home = result.files.find((file) => file.page === 'index').bytes.toString('utf8');
  assert.ok(home.includes('href="/en/guides/start/"'));
});

test('uses captured data and templates when sources change after preparation', async (t) => {
  const { root } = await fixture(t);
  const prepared = await prepareProject(root, {}, { captureAssets: true, captureSystemTemplates: true });
  await writeFile(path.join(root, 'templates/pages/basic.html'), '<h1>Changed later</h1>');
  await writeFile(path.join(root, 'content/pages/index/en.json'), '{}');
  const result = renderPreparedProject(prepared);
  assert.ok(result.files[0].bytes.toString('utf8').includes('Sample introduction'));
  assert.ok(!result.files[0].bytes.toString('utf8').includes('Changed later'));
});

test('rejects invalid sources before rendering and incomplete document shells', async (t) => {
  const { root } = await fixture(t);
  await rm(path.join(root, 'content/pages/index/en.md'));
  await assert.rejects(renderProject(root), rejection('E_FILE_READ'));
  const { root: other } = await fixture(t);
  await writeFile(path.join(other, 'templates/system/document.html'), '<p>{{ rendered.page }}</p>');
  await assert.rejects(renderProject(other), rejection('E_RENDER_DOCUMENT'));
});

test('metadata must be active head content and the page heading must be inside main', async (t) => {
  const { root } = await fixture(t);
  const documentFile = path.join(root, 'templates/system/document.html');
  const original = await readFile(documentFile, 'utf8');
  await writeFile(documentFile, original.replace('<head>{{ rendered.head }}</head>', '<head></head>')
    .replace('<body>', '<body>{{ rendered.head }}'));
  await assert.rejects(renderProject(root), rejection('E_RENDER_DOCUMENT'));
  await writeFile(documentFile, original.replace('<main id="main">{{ rendered.page }}</main>',
    '{{ rendered.page }}<main id="main"></main>'));
  await assert.rejects(renderProject(root), rejection('E_RENDER_DOCUMENT'));
  await writeFile(documentFile, original);
  await writeFile(path.join(root, 'templates/system/head.html'),
    '<template>{{ rendered.metadata }}</template>{{ rendered.resources }}');
  await assert.rejects(renderProject(root), rejection('E_RENDER_DOCUMENT'));
});

test('rejects an extra title even when one title matches the configured metadata', async (t) => {
  const { root } = await fixture(t);
  const file = path.join(root, 'templates/system/head.html');
  await writeFile(file, `<title>Wrong first title</title>${await readFile(file, 'utf8')}`);
  await assert.rejects(renderProject(root), rejection('E_RENDER_DOCUMENT'));
});

test('missing placeholders and unsafe template contexts stay actionable', async (t) => {
  const { root } = await fixture(t);
  await writeFile(path.join(root, 'templates/pages/basic.html'), '<h1>{{ page.content.title }}</h1>{{ rendered.body }}{{ page.content.missing }}');
  await assert.rejects(renderProject(root), rejection('E_TEMPLATE_VALUE'));
  await writeFile(path.join(root, 'templates/pages/basic.html'), '<h1>{{ page.content.title }}</h1>{{ rendered.body }}<script>{{ page.content.title }}</script>');
  await assert.rejects(renderProject(root), rejection('E_TEMPLATE_CONTEXT'));
});

test('rejects omission of required body slots and preparation without rendering snapshots', async (t) => {
  const { root } = await fixture(t);
  const sourceOnly = await prepareProject(root);
  assert.throws(() => renderPreparedProject(sourceOnly), rejection('E_RENDER_PREPARATION'));
  await writeFile(path.join(root, 'templates/pages/basic.html'), '<h1>{{ page.content.title }}</h1>');
  await assert.rejects(renderProject(root), rejection('E_TEMPLATE_REQUIRED'));
});

test('does not reinterpret literal placeholder text carried by source prose', async (t) => {
  const { root } = await fixture(t);
  await edit(root, 'content/pages/index/en.json', (data) => {
    data.body.paragraphs = ['Literal {{ not.executed }} text & <markup>.'];
  });
  const result = await renderProject(root);
  const html = result.files[0].bytes.toString('utf8');
  assert.ok(html.includes('Literal {{ not.executed }} text &amp; &lt;markup&gt;.'));
});

test('uses captured asset bytes after preparation and does not infer script roles', async (t) => {
  const { root } = await fixture(t);
  await mkdir(path.join(root, 'assets/shared'), { recursive: true });
  await writeFile(path.join(root, 'assets/shared/site.css'), 'body { color: black; }');
  await edit(root, 'config/build.json', (data) => {
    data.resources = { stylesheets: [{ scope: 'shared', kind: 'file', src: 'site.css' }] };
  });
  const prepared = await prepareProject(root, {}, { captureAssets: true, captureSystemTemplates: true });
  await writeFile(path.join(root, 'assets/shared/site.css'), 'body { color: red; }');
  const result = renderPreparedProject(prepared);
  assert.equal(result.assets[0].bytes.toString('utf8'), 'body { color: black; }');
  assert.deepEqual(result.assets[0].roles, ['stylesheets']);
  const dom = nodes(result.files[0].bytes.toString('utf8'));
  assert.ok(!dom.some((node) => node.tagName === 'script' && attr(node, 'src')));
});

test('refuses conflicting copy and preserve ownership even when asset bytes agree', async (t) => {
  const { root, directory } = await fixture(t);
  await mkdir(path.join(root, 'assets/shared'), { recursive: true });
  await mkdir(path.join(directory, 'dist/assets'), { recursive: true });
  for (const destination of [path.join(root, 'assets/shared/site.css'), path.join(directory, 'dist/assets/site.css')]) {
    await writeFile(destination, 'body { color: black; }');
  }
  await edit(root, 'config/build.json', (data) => {
    data.resources = { stylesheets: [{ scope: 'shared', kind: 'file', src: 'site.css' }] };
  });
  await edit(root, 'content/pages/index/en.json', (data) => {
    data.assets = { manual: { scope: 'existing-public', kind: 'file', src: 'assets/site.css' } };
  });
  await assert.rejects(renderProject(root), rejection('E_ASSET_COLLISION'));
});

test('rejects file/directory prefix collisions across copy and preserve assets', async (t) => {
  const { root, directory } = await fixture(t);
  await mkdir(path.join(root, 'assets/shared'), { recursive: true });
  await mkdir(path.join(directory, 'dist/assets/manual'), { recursive: true });
  await writeFile(path.join(root, 'assets/shared/manual'), 'copied file');
  await writeFile(path.join(directory, 'dist/assets/manual/chapter.txt'), 'preserved chapter');
  await edit(root, 'content/pages/index/en.json', (data) => {
    data.assets = {
      copied: { scope: 'shared', kind: 'file', src: 'manual' },
      preserved: { scope: 'existing-public', kind: 'file', src: 'assets/manual/chapter.txt' },
    };
  });
  await assert.rejects(renderProject(root), rejection('E_ASSET_COLLISION'));
  assert.equal(await readFile(path.join(directory, 'dist/assets/manual/chapter.txt'), 'utf8'), 'preserved chapter');
});

test('JSON-LD and metadata cannot be broken by hostile literal content', async (t) => {
  const { root } = await fixture(t);
  const title = '</script><script>bad</script> & "quoted"';
  await edit(root, 'content/pages/index/en.json', (data) => { data.title = title; });
  const md = await readFile(path.join(root, 'content/pages/index/en.md'), 'utf8');
  await writeFile(path.join(root, 'content/pages/index/en.md'), md
    .replace('title: Sample introduction', `title: ${JSON.stringify(title)}`)
    .replace('# Sample introduction', '# &lt;/script&gt;&lt;script&gt;bad&lt;/script&gt; &amp; "quoted"'));
  const result = await renderProject(root);
  const dom = nodes(result.files[0].bytes.toString('utf8'));
  assert.equal(dom.filter((node) => node.tagName === 'script').length, 1);
  const graph = JSON.parse(text(dom.find((node) => node.tagName === 'script')))['@graph'];
  assert.equal(graph.find((entry) => entry['@type'] === 'WebPage').name, title);
});

test('returns copy/preserve/external asset ownership and explicit stylesheet/script roles', async (t) => {
  const { root, directory } = await fixture(t, 'bilingual');
  await mkdir(path.join(root, 'assets/shared/img'), { recursive: true });
  await writeFile(path.join(root, 'assets/shared/img/diagram.svg'), '<svg xmlns="http://www.w3.org/2000/svg" width="10" height="20"></svg>');
  await writeFile(path.join(root, 'assets/shared/site.css'), 'body { color: black; }');
  await mkdir(path.join(directory, 'dist/assets'), { recursive: true });
  await writeFile(path.join(directory, 'dist/assets/manual.js'), '/* manually maintained */');
  await edit(root, 'config/build.json', (data) => {
    data.resources = {
      stylesheets: [{ scope: 'shared', kind: 'file', src: 'site.css' }],
      scripts: [{ scope: 'existing-public', kind: 'file', src: 'assets/manual.js' }],
    };
  });
  for (const locale of ['en', 'es']) await edit(root, `content/pages/index/${locale}.json`, (data) => {
    data.assets = {
      diagram: { scope: 'shared', kind: 'image', src: 'img/diagram.svg', alt: 'Diagram', width: 10, height: 20 },
      remote: { scope: 'external', kind: 'file', src: 'https://offline.invalid/resource.txt' },
    };
    data.sections.introduction.image = 'diagram';
    data.social = { openGraph: { image: 'diagram' } };
  });
  const result = await renderProject(root);
  assert.equal(result.assets.length, 4);
  const copy = result.assets.find((asset) => asset.path === 'assets/img/diagram.svg');
  assert.equal(copy.ownership, 'copy');
  assert.ok(copy.bytes.length > 0);
  assert.match(copy.sha256, /^[0-9a-f]{64}$/);
  const manual = result.assets.find((asset) => asset.path === 'assets/manual.js');
  assert.equal(manual.ownership, 'preserve');
  assert.equal(manual.bytes, undefined);
  assert.ok(result.assets.some((asset) => asset.ownership === 'external'));
  const dom = nodes(result.files[0].bytes.toString('utf8'));
  const image = dom.find((node) => node.tagName === 'img');
  assert.equal(attr(image, 'width'), '10');
  assert.equal(attr(image, 'height'), '20');
  assert.equal(attr(image, 'loading'), 'eager');
  assert.ok(dom.some((node) => node.tagName === 'link' && attr(node, 'rel') === 'stylesheet' && attr(node, 'href') === '/assets/site.css'));
  assert.ok(dom.some((node) => node.tagName === 'script' && attr(node, 'src') === '/assets/manual.js' && attr(node, 'defer') === ''));
  assert.ok(dom.some((node) => node.tagName === 'meta' && attr(node, 'property') === 'og:image' && attr(node, 'content') === 'https://example.invalid/assets/img/diagram.svg'));
  assert.equal(await readFile(path.join(directory, 'dist/assets/manual.js'), 'utf8'), '/* manually maintained */');
});
