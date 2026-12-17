import assert from 'node:assert/strict';
import { cp, mkdtemp, readFile, writeFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { renderProject } from '../src/render/render-project.js';
import { validateProject } from '../src/project/validate-project.js';
import { preparePublication } from '../src/publication/prepare-publication.js';

async function fixture(t) {
  const directory = await mkdtemp(path.join(tmpdir(), 'wragsite-items-'));
  t.after(() => rm(directory, { recursive: true, force: true }));
  const root = path.join(directory, 'website');
  await cp(new URL('./fixtures/bilingual/', import.meta.url), root, { recursive: true });
  await edit(root, 'config/build.json', (data) => { data.basePath = '/mount/'; });
  await writeFile(path.join(root, 'templates/sections/introduction.html'),
    '{{ rendered.heading }}{{ rendered.paragraphs }}{{ rendered.items }}{{ rendered.actions }}\n');
  for (const locale of ['en', 'es']) {
    const companion = path.join(root, `content/pages/index/${locale}.md`);
    await writeFile(companion, (await readFile(companion, 'utf8')).replaceAll(`/${locale}/`, `/mount/${locale}/`));
    await edit(root, `content/pages/index/${locale}.json`, (data) => {
      data.sections.introduction.items = ['Legacy text',
        { title: `${locale} <Card>`, description: 'Description & context.' },
        { title: 'Active card', description: 'Read this section.', action: { label: 'Read', page: 'index', fragment: 'introduction' } }];
      data.sections.introduction.actions = [{ label: 'Section action', page: 'index', fragment: 'introduction' }];
    });
    await edit(root, `content/shared/${locale}.json`, (data) => {
      data.navigation = [{ label: 'Section navigation', page: 'index', fragment: 'introduction' }];
      data.footer = { links: [{ label: 'Section footer', page: 'index', fragment: 'introduction' }] };
    });
  }
  return root;
}
async function edit(root, file, change) {
  const target = path.join(root, file);
  const data = JSON.parse(await readFile(target, 'utf8'));
  change(data);
  await writeFile(target, `${JSON.stringify(data, null, 2)}\n`);
}

test('rich items escape prose, retain plain items and resolve every link in the current locale', async (t) => {
  const root = await fixture(t);
  const result = await renderProject(root);
  const repeat = await renderProject(root);
  for (const [index, file] of result.files.entries()) {
    const html = file.bytes.toString();
    assert.deepEqual(file.bytes, repeat.files[index].bytes);
    assert.ok(html.includes('<li>Legacy text</li>'));
    assert.ok(html.includes(`<h3>${file.locale} &lt;Card&gt;</h3><p>Description &amp; context.</p>`));
    assert.equal((html.match(new RegExp(`href="/mount/${file.locale}/#introduction"`, 'g')) ?? []).length, 4);
    assert.ok(!html.includes('undefined'));
  }
});

test('rich image references require declared images and actions require known pages', async (t) => {
  const root = await fixture(t);
  await edit(root, 'content/pages/index/en.json', (data) => {
    data.sections.introduction.items[1].image = 'missing';
    data.sections.introduction.items[2].action.page = 'missing';
  });
  const report = await validateProject(root);
  assert.equal(report.valid, false);
  assert.ok(report.diagnostics.some((d) => d.code === 'E_ASSET_REFERENCE' && d.field.endsWith('/items/1/image')));
  assert.ok(report.diagnostics.some((d) => d.code === 'E_LINK_TARGET' && d.field.endsWith('/items/2/action/page')));
});

test('rejects malformed rich items and unsafe or external-only fragments', async (t) => {
  for (const invalid of [
    { title: 'Missing description' },
    { title: 'Unknown property', description: 'Text', raw: '<b>unsafe</b>' },
    { title: 'Bad fragment', description: 'Text', action: { label: 'Go', page: 'index', fragment: '../bad' } },
    { title: 'External fragment', description: 'Text', action: { label: 'Go', href: 'https://example.org/', fragment: 'intro' } },
  ]) {
    const root = await fixture(t);
    await edit(root, 'content/pages/index/en.json', (data) => { data.sections.introduction.items = [invalid]; });
    const report = await validateProject(root);
    assert.equal(report.valid, false);
    assert.ok(report.diagnostics.some((d) => d.code === 'E_SCHEMA'));
  }
});

test('renders declared item images with escaped alt and rejects missing rendered fragments', async (t) => {
  const root = await fixture(t);
  for (const locale of ['en', 'es']) {
    await edit(root, `content/pages/index/${locale}.json`, (data) => {
      data.assets = { sample: { scope: 'external', kind: 'image', src: 'https://images.example.org/sample.png',
        width: 640, height: 360, alt: `${locale} & sample` } };
      data.sections.introduction.items[1].image = 'sample';
    });
  }
  const result = await renderProject(root);
  for (const file of result.files) {
    assert.ok(file.bytes.toString().includes(`alt="${file.locale} &amp; sample" width="640" height="360" loading="eager"`));
  }
  const valid = await preparePublication(root);
  assert.equal(valid.validation.valid, true, JSON.stringify(valid.validation));
  await edit(root, 'content/pages/index/en.json', (data) => { data.sections.introduction.items[2].action.fragment = 'missing'; });
  const invalid = await preparePublication(root);
  assert.equal(invalid.validation.valid, false);
  assert.ok(invalid.validation.diagnostics.some((d) => d.code === 'E_OUTPUT_FRAGMENT'));
});
