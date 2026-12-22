import assert from 'node:assert/strict';
import { cp, mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { prepareProject, validateProject } from '../src/project/validate-project.js';
import { renderPreparedProject, renderProject } from '../src/render/render-project.js';
import { preparePublication } from '../src/publication/prepare-publication.js';
import { inspectPage, openProject } from '../src/project/open-project.js';

async function edit(root, file, change) {
  const target = path.join(root, file);
  const data = JSON.parse(await readFile(target, 'utf8'));
  change(data);
  await writeFile(target, `${JSON.stringify(data, null, 2)}\n`);
}
async function fixture(t) {
  const directory = await mkdtemp(path.join(tmpdir(), 'wragsite-contracts-'));
  t.after(() => rm(directory, { recursive: true, force: true }));
  const root = path.join(directory, 'website');
  await cp(new URL('./fixtures/bilingual/', import.meta.url), root, { recursive: true });
  await edit(root, 'config/build.json', (data) => { data.basePath = '/review/'; });
  await writeFile(path.join(root, 'templates/sections/introduction.html'),
    '{{ rendered.heading }}{{ rendered.paragraphs }}{{ rendered.items }}{{ rendered.actions }}');
  for (const locale of ['en', 'es']) {
    const file = path.join(root, `content/pages/index/${locale}.md`);
    await writeFile(file, (await readFile(file, 'utf8')).replaceAll(`/${locale}/`, `/review/${locale}/`));
  }
  return root;
}
const action = { label: 'Read & learn', page: 'index', fragment: 'introduction' };
const rich = [
  { type: 'text', text: 'Safe <script> & ' },
  { type: 'strong', children: [{ type: 'em', children: [{ type: 'text', text: 'important' }] }] },
  { type: 'break' }, { type: 'link', link: action },
];

test('typed prose and optional card/nav fields render safely in both mounted locales', async (t) => {
  const root = await fixture(t);
  for (const locale of ['en', 'es']) {
    await edit(root, `content/pages/index/${locale}.json`, (data) => {
      const section = data.sections.introduction;
      section.paragraphs = [rich];
      section.items = [{ title: 'Card <one>', description: rich, eyebrow: '01', helper: 'Context',
        metadata: '8 minutes', headingLink: action, examples: ['An example', rich], actions: [action] }];
    });
    await edit(root, `content/shared/${locale}.json`, (data) => {
      data.navigation = [{ ...action, description: 'Find a starting point', eyebrow: 'Explore', helper: 'Public' }];
    });
  }
  const result = await preparePublication(root);
  assert.equal(result.validation.valid, true, JSON.stringify(result.validation));
  const view = inspectPage(await openProject(root), 'index', 'en');
  assert.deepEqual(view.provenance['/page/content/sections/introduction/paragraphs/0/1/children/0/type'], {
    kind: 'source', file: 'content/pages/index/en.json', field: '/sections/introduction/paragraphs/0/1/children/0/type',
  });
  for (const file of result.files.filter((entry) => entry.kind === 'html')) {
    const html = file.bytes.toString();
    assert.ok(html.includes('Safe &lt;script&gt; &amp; <strong><em>important</em></strong><br>'));
    assert.ok(html.includes(`<h3><a href="/review/${file.locale}/#introduction">Card &lt;one&gt;</a></h3>`));
    for (const text of ['01', 'Context', '8 minutes', 'An example', 'Find a starting point']) assert.ok(html.includes(text));
  }
});

test('custom item partials are captured, preserve required content and do not force list markup', async (t) => {
  const root = await fixture(t);
  await mkdir(path.join(root, 'templates/items'));
  const file = path.join(root, 'templates/items/card.html');
  await writeFile(file, '<article data-card="{{ item.title }}">{{ rendered.heading }}{{ rendered.description }}{{ rendered.examples }}{{ rendered.actions }}</article>');
  for (const locale of ['en', 'es']) await edit(root, `content/pages/index/${locale}.json`, (data) => {
    data.sections.introduction.itemTemplate = 'card';
    data.sections.introduction.items = [{ title: 'Card', description: rich, examples: ['Example'], actions: [action] }];
  });
  const prepared = await prepareProject(root, {}, { captureAssets: true, captureSystemTemplates: true });
  assert.equal(prepared.report.valid, true, JSON.stringify(prepared.report));
  await writeFile(file, '<p>Changed after capture</p>');
  const result = renderPreparedProject(prepared);
  assert.ok(result.files[0].bytes.toString().includes('<article data-card="Card">'));
  assert.ok(!result.files[0].bytes.toString().includes('Changed after capture'));
  assert.equal(prepared.templates.get('templates/items/card.html').includes('rendered.examples'), true);
  prepared.templates.set('templates/items/card.html', '<article>{{ rendered.heading }}{{ rendered.description }}</article>');
  assert.throws(() => renderPreparedProject(prepared), (error) => error.diagnostics?.[0].code === 'E_TEMPLATE_REQUIRED');
});

test('new structured links are validated at source and rendered fragment stages', async (t) => {
  const root = await fixture(t);
  await edit(root, 'content/pages/index/en.json', (data) => {
    data.sections.introduction.paragraphs = [[{ type: 'link', link: { ...action, page: 'missing' } }]];
  });
  let report = await validateProject(root);
  assert.ok(report.diagnostics.some((d) => d.code === 'E_LINK_TARGET' && d.field.includes('/paragraphs/0/0/link/page')));
  await edit(root, 'content/pages/index/en.json', (data) => {
    data.sections.introduction.paragraphs = ['Plain'];
    data.sections.introduction.items = [{ title: 'Card', description: 'Text', examples: [[
      { type: 'link', link: { ...action, fragment: 'missing' } },
    ]] }];
  });
  report = (await preparePublication(root)).validation;
  assert.ok(report.diagnostics.some((d) => d.code === 'E_OUTPUT_FRAGMENT'));
});

test('closed inline schema rejects raw markup fields, executable links and nested link children', async (t) => {
  for (const node of [
    { type: 'html', html: '<b>unsafe</b>' },
    { type: 'text', text: 'Text', raw: '<b>unsafe</b>' },
    { type: 'link', link: { label: 'Unsafe', href: 'javascript:alert(1)' } },
    { type: 'link', link: action, children: [{ type: 'link', link: action }] },
  ]) {
    const root = await fixture(t);
    await edit(root, 'content/pages/index/en.json', (data) => { data.sections.introduction.paragraphs = [[node]]; });
    assert.ok((await validateProject(root)).diagnostics.some((d) => d.code === 'E_SCHEMA'));
  }
});

test('contextual quotation/article landmarks coexist with one global header and footer', async (t) => {
  const root = await fixture(t);
  const file = path.join(root, 'templates/sections/introduction.html');
  const original = await readFile(file, 'utf8');
  await writeFile(file, `<article><header><h2>Context</h2></header></article><blockquote><p>Quote</p><footer>Attribution</footer></blockquote>${original}`);
  assert.equal((await renderProject(root)).files.length, 2);
  const header = path.join(root, 'templates/system/header.html');
  await writeFile(header, `${await readFile(header, 'utf8')}<header>Second global header</header>`);
  await assert.rejects(renderProject(root), (error) => error.diagnostics?.[0].code === 'E_RENDER_DOCUMENT');
});

test('item template names cannot traverse paths and missing templates fail preparation', async (t) => {
  const root = await fixture(t);
  await edit(root, 'content/pages/index/en.json', (data) => { data.sections.introduction.itemTemplate = '../escape'; });
  assert.ok((await validateProject(root)).diagnostics.some((d) => d.code === 'E_SCHEMA'));
  await edit(root, 'content/pages/index/en.json', (data) => { data.sections.introduction.itemTemplate = 'missing'; });
  assert.ok((await validateProject(root)).diagnostics.some((d) => d.code === 'E_TEMPLATE'));
});

test('all richer item link locations reject unknown pages with precise fields', async (t) => {
  const root = await fixture(t);
  const bad = { ...action, page: 'missing' };
  await edit(root, 'content/pages/index/en.json', (data) => {
    data.sections.introduction.items = [{ title: 'Card', description: 'Text', headingLink: bad,
      metadata: [{ type: 'strong', children: [{ type: 'link', link: bad }] }],
      actions: [bad], examples: [[{ type: 'link', link: bad }]] }];
  });
  const report = await validateProject(root);
  for (const suffix of ['/headingLink/page', '/metadata/0/children/0/link/page', '/actions/0/page', '/examples/0/0/link/page']) {
    assert.ok(report.diagnostics.some((d) => d.code === 'E_LINK_TARGET' && d.field.endsWith(suffix)), suffix);
  }
});

test('body inline prose also resolves links and remains deterministic', async (t) => {
  const root = await fixture(t);
  for (const locale of ['en', 'es']) await edit(root, `content/pages/index/${locale}.json`, (data) => {
    delete data.sections;
    data.body = { paragraphs: [[{ type: 'text', text: 'Read ' },
      { type: 'link', link: { label: 'Home', page: 'index' } }]] };
  });
  await edit(root, 'content/pages/index/shared.json', (data) => { data.template = 'basic'; data.sectionOrder = []; });
  await writeFile(path.join(root, 'templates/pages/basic.html'), '<h1>{{ page.content.title }}</h1>{{ rendered.body }}');
  const first = await renderProject(root);
  const second = await renderProject(root);
  for (const [index, file] of first.files.entries()) {
    assert.deepEqual(file.bytes, second.files[index].bytes);
    assert.ok(file.bytes.toString().includes(`<p>Read <a href="/review/${file.locale}/">Home</a></p>`));
  }
});

test('custom item rendering keeps URL/context guards and rejects plain items', async (t) => {
  const root = await fixture(t);
  await mkdir(path.join(root, 'templates/items'));
  const file = path.join(root, 'templates/items/card.html');
  await writeFile(file, '<article><a href="javascript:alert(1)">Bad</a>{{ rendered.heading }}{{ rendered.description }}</article>');
  await edit(root, 'content/pages/index/en.json', (data) => {
    data.sections.introduction.itemTemplate = 'card';
    data.sections.introduction.items = [{ title: 'Title', description: 'Text' }];
  });
  await assert.rejects(renderProject(root), (error) => error.diagnostics?.[0].code === 'E_RENDER_URL');
  await writeFile(file, '<article title="{{ rendered.heading }}">{{ rendered.description }}</article>');
  await assert.rejects(renderProject(root), (error) => error.diagnostics?.[0].code === 'E_TEMPLATE_CONTEXT');
  await edit(root, 'content/pages/index/en.json', (data) => { data.sections.introduction.items = ['Plain']; });
  assert.ok((await validateProject(root)).diagnostics.some((d) => d.code === 'E_ITEM_TEMPLATE'));
});

test('a contextual footer cannot replace the mandatory global footer', async (t) => {
  const root = await fixture(t);
  const file = path.join(root, 'templates/system/footer.html');
  const source = await readFile(file, 'utf8');
  await writeFile(file, `<article>${source}</article>`);
  await assert.rejects(renderProject(root), (error) => error.diagnostics?.[0].code === 'E_RENDER_DOCUMENT');
});

test('trusted item templates cannot wrap generated links in another anchor', async (t) => {
  const root = await fixture(t);
  await mkdir(path.join(root, 'templates/items'));
  await writeFile(path.join(root, 'templates/items/card.html'),
    '<article><a href="https://example.org/"><span>{{ rendered.heading }}</span></a>{{ rendered.description }}</article>');
  await edit(root, 'content/pages/index/en.json', (data) => {
    data.sections.introduction.itemTemplate = 'card';
    data.sections.introduction.items = [{ title: 'Linked title', description: 'Text', headingLink: action }];
  });
  await assert.rejects(renderProject(root), (error) => error.diagnostics?.[0].code === 'E_TEMPLATE_CONTEXT');
});

test('sections can place captured wrapped or inline paragraphs without losing safe formatting', async (t) => {
  const root = await fixture(t);
  await writeFile(path.join(root, 'templates/sections/introduction.html'),
    '<blockquote>{{ rendered.paragraphsByIndex.0 }}<footer>Author</footer></blockquote><p class="lead">{{ rendered.inlineParagraphsByIndex.1 }}</p>');
  for (const locale of ['en', 'es']) await edit(root, `content/pages/index/${locale}.json`, (data) => {
    data.sections.introduction.paragraphs = [rich, 'Second <paragraph>'];
  });
  const result = await preparePublication(root);
  assert.equal(result.validation.valid, true);
  assert.ok(result.files[0].bytes.toString().includes('<p class="lead">Second &lt;paragraph&gt;</p>'));
});

test('individual paragraph slots reject omissions, duplicates and aggregate mixing', async (t) => {
  const root = await fixture(t);
  for (const source of [
    '{{ rendered.inlineParagraphsByIndex.0 }}',
    '{{ rendered.paragraphsByIndex.0 }}{{ rendered.inlineParagraphsByIndex.0 }}{{ rendered.paragraphsByIndex.1 }}',
    '{{ rendered.paragraphs }}{{ rendered.paragraphsByIndex.0 }}',
  ]) {
    await writeFile(path.join(root, 'templates/sections/introduction.html'), source);
    for (const locale of ['en', 'es']) await edit(root, `content/pages/index/${locale}.json`, (data) => {
      data.sections.introduction.paragraphs = ['First', 'Second'];
    });
    await assert.rejects(renderProject(root), (error) => error.diagnostics?.[0].code === 'E_TEMPLATE_REQUIRED');
  }
});

test('authored item IDs create static fragment targets and duplicate IDs fail publication', async (t) => {
  const root = await fixture(t);
  for (const locale of ['en', 'es']) await edit(root, `content/pages/index/${locale}.json`, (data) => {
    data.sections.introduction.items = [{ id: 'stable-card', title: 'Card', description: 'Text' }];
    data.sections.introduction.actions = [{ label: 'Card', page: 'index', fragment: 'stable-card' }];
  });
  const valid = await preparePublication(root);
  assert.equal(valid.validation.valid, true);
  assert.ok(valid.files[0].bytes.toString().includes('<li id="stable-card">'));
  await edit(root, 'content/pages/index/en.json', (data) => {
    data.sections.introduction.items.push({ id: 'stable-card', title: 'Another', description: 'Text' });
  });
  const duplicate = (await preparePublication(root)).validation;
  assert.equal(duplicate.valid, false);
  assert.ok(duplicate.diagnostics.some(item => item.code === 'E_OUTPUT_ID'));
  await edit(root, 'content/pages/index/en.json', (data) => { data.sections.introduction.items[0].id = '../unsafe'; });
  assert.ok((await validateProject(root)).diagnostics.some(item => item.code === 'E_SCHEMA'));
});

async function singleActionFixture(t) {
  const root = await fixture(t);
  await mkdir(path.join(root, 'templates/items'));
  for (const locale of ['en', 'es']) await edit(root, `content/pages/index/${locale}.json`, (data) => {
    data.sections.introduction.itemTemplate = 'single';
    data.sections.introduction.items = [{ title: 'Card <one>', description: 'Plain & safe',
      action: { ...action, helper: ' & apply' } }];
  });
  return root;
}

test('single-action partials compose one native whole-card link with a resolved locale URL and escaped copy', async (t) => {
  const root = await singleActionFixture(t);
  await writeFile(path.join(root, 'templates/items/single.html'),
    '<a class="entry" href="{{ itemAction.href }}">{{ rendered.heading }}{{ rendered.description }}<span>{{ itemAction.label }}{{ itemAction.helper }}</span></a>');
  const result = await preparePublication(root);
  assert.equal(result.validation.valid, true);
  for (const file of result.files.filter(entry => entry.kind === 'html')) {
    assert.ok(file.bytes.toString().includes(`<a class="entry" href="/review/${file.locale}/#introduction"><h3>Card &lt;one&gt;</h3><p>Plain &amp; safe</p><span>Read &amp; learn &amp; apply</span></a>`));
  }
});

test('single-action composition rejects dropped copy, mixed helpers, missing anchors and multiple actions', async (t) => {
  const root = await singleActionFixture(t);
  for (const source of [
    '<a href="{{ itemAction.href }}">{{ rendered.heading }}{{ rendered.description }}{{ itemAction.helper }}</a>',
    '<a href="{{ itemAction.href }}">{{ rendered.heading }}{{ rendered.description }}{{ itemAction.label }}{{ itemAction.helper }}{{ rendered.actions }}</a>',
    '<div data-href="{{ itemAction.href }}">{{ rendered.heading }}{{ rendered.description }}{{ itemAction.label }}{{ itemAction.helper }}</div>',
  ]) {
    await writeFile(path.join(root, 'templates/items/single.html'), source);
    await assert.rejects(renderProject(root), error => error.diagnostics?.[0].code === 'E_TEMPLATE_REQUIRED');
  }
  await writeFile(path.join(root, 'templates/items/single.html'),
    '<a href="{{ itemAction.href }}">{{ rendered.heading }}{{ rendered.description }}{{ itemAction.label }}{{ itemAction.helper }}</a>');
  await edit(root, 'content/pages/index/en.json', data => { data.sections.introduction.items[0].actions = [action]; });
  await assert.rejects(renderProject(root), error => error.diagnostics?.[0].code === 'E_TEMPLATE_REQUIRED');
});

test('whole-card composition retains nested-link guards for rich descriptions', async (t) => {
  const root = await singleActionFixture(t);
  await writeFile(path.join(root, 'templates/items/single.html'),
    '<a href="{{ itemAction.href }}">{{ rendered.heading }}{{ rendered.description }}{{ itemAction.label }}{{ itemAction.helper }}</a>');
  await edit(root, 'content/pages/index/en.json', data => {
    data.sections.introduction.items[0].description = [{ type: 'link', link: action }];
  });
  await assert.rejects(renderProject(root), error => error.diagnostics?.[0].code === 'E_TEMPLATE_CONTEXT');
});
