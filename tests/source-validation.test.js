import assert from 'node:assert/strict';
import { cp, mkdir, mkdtemp, readFile, readdir, rm, symlink, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import test from 'node:test';
import { validateProject } from '../src/project/validate-project.js';

const fixtures = fileURLToPath(new URL('./fixtures/', import.meta.url));

async function fixture(t, name = 'minimal') {
  const directory = await mkdtemp(path.join(tmpdir(), 'wragsite-validation-'));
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

const jsonFile = 'content/pages/index/en.json';
const markdownFile = 'content/pages/index/en.md';

test('warns per locale when no explicit Open Graph image is selected without guessing one', async (t) => {
  const { root } = await fixture(t, 'bilingual');
  const report = await validateProject(root);
  assert.equal(report.valid, true);
  const warnings = report.warnings.filter(item => item.code === 'W_SOCIAL_IMAGE_MISSING');
  assert.deepEqual(warnings.map(item => item.locale).sort(), ['en', 'es']);
  assert.ok(warnings.every(item => item.page === 'index' && item.field === '/social/openGraph/image'));
});

test('warns about platform-dependent social formats while keeping ordinary WebP assets valid', async (t) => {
  const { root } = await fixture(t);
  await edit(root, jsonFile, data => {
    data.assets = { preview: { scope: 'external', kind: 'image', src: 'https://media.example.invalid/preview.webp', alt: 'Preview', width: 1200, height: 630 } };
    data.social = { openGraph: { image: 'preview' } };
  });
  const report = await validateProject(root);
  assert.equal(report.valid, true);
  assert.ok(report.warnings.some(item => item.code === 'W_SOCIAL_IMAGE_FORMAT'));
  assert.ok(!report.warnings.some(item => item.code === 'W_SOCIAL_IMAGE_MISSING'));
  await edit(root, jsonFile, data => { data.assets.preview.src = 'https://media.example.invalid/preview.JPG?version=2'; });
  const compatible = await validateProject(root);
  assert.equal(compatible.valid, true);
  assert.ok(!compatible.warnings.some(item => item.code.startsWith('W_SOCIAL_IMAGE')));
});
async function editMarkdown(root, change) {
  const target = path.join(root, markdownFile);
  await writeFile(target, change(await readFile(target, 'utf8')));
}

function hasError(report, code, file, field) {
  assert.equal(report.valid, false, JSON.stringify(report));
  assert.ok(report.diagnostics.some((item) => item.code === code
    && (file === undefined || item.file === file)
    && (field === undefined || item.field === field)), JSON.stringify(report.diagnostics));
}

test('validates minimal and bilingual sources without rewriting companion bytes', async (t) => {
  for (const name of ['minimal', 'bilingual']) {
    const { root } = await fixture(t, name);
    const before = await readFile(path.join(root, markdownFile));
    const report = await validateProject(root);
    assert.equal(report.valid, true, JSON.stringify(report));
    assert.equal(report.pageCount, 1);
    assert.equal(report.stage, 'source');
    assert.equal(report.rendered, false);
    assert.deepEqual(await readFile(path.join(root, markdownFile)), before);
  }
});

for (const date of ['2025-02-29', '1900-02-29', '2026-04-31', '2026-00-01', '2026-13-01', '2026-01-00', '0000-01-01']) {
  test(`rejects invalid calendar date ${date}`, async (t) => {
    const { root } = await fixture(t);
    await edit(root, jsonFile, (data) => { data.updatedAt = date; });
    hasError(await validateProject(root), 'E_DATE', jsonFile, '/updatedAt');
  });
}

for (const date of ['2024-02-29', '2000-02-29', '2026-12-31']) {
  test(`accepts valid calendar date ${date}`, async (t) => {
    const { root } = await fixture(t);
    await edit(root, jsonFile, (data) => { data.updatedAt = date; });
    assert.equal((await validateProject(root)).valid, true);
  });
}

test('checks basic/landing layout compatibility and template file existence', async (t) => {
  const { root } = await fixture(t);
  await edit(root, 'content/pages/index/shared.json', (data) => { data.template = 'landing'; });
  hasError(await validateProject(root), 'E_LAYOUT');
  await edit(root, 'content/pages/index/shared.json', (data) => { data.template = 'missing'; });
  hasError(await validateProject(root), 'E_TEMPLATE');
});

test('requires every ordered section and its template, warning about unused content', async (t) => {
  const { root } = await fixture(t, 'bilingual');
  await edit(root, 'content/pages/index/es.json', (data) => {
    data.sections = { other: { title: 'Other' } };
  });
  hasError(await validateProject(root), 'E_SECTION', 'content/pages/index/es.json');
  await edit(root, 'content/pages/index/es.json', (data) => {
    data.sections.introduction = { title: 'Explore', paragraphs: ['Synthetic information.'] };
  });
  const report = await validateProject(root);
  assert.equal(report.valid, true, JSON.stringify(report));
  assert.ok(report.warnings.some((warning) => warning.code === 'W_UNUSED_SECTION'));
  await rm(path.join(root, 'templates/sections/introduction.html'));
  hasError(await validateProject(root), 'E_TEMPLATE');
});

test('rejects invalid generic section content', async (t) => {
  const { root } = await fixture(t, 'bilingual');
  await edit(root, jsonFile, (data) => { data.sections.introduction.paragraphs = [12]; });
  hasError(await validateProject(root), 'E_SCHEMA');
});

for (const [name, change, code] of [
  ['missing frontmatter', (text) => text.slice(text.indexOf('# Sample introduction')), 'E_FRONTMATTER'],
  ['malformed YAML', (text) => text.replace('title: Sample introduction', 'title: [broken'), 'E_FRONTMATTER'],
  ['duplicate YAML key', (text) => text.replace('language: en', 'language: en\nlanguage: es'), 'E_FRONTMATTER'],
  ['unknown YAML tag', (text) => text.replace('language: en', 'language: !custom en'), 'E_FRONTMATTER'],
  ['YAML alias', (text) => text.replace('language: en', 'language: &lang en\ncanonical: *lang'), 'E_FRONTMATTER'],
  ['metadata title mismatch', (text) => text.replace('title: Sample introduction', 'title: Other'), 'E_MARKDOWN_IDENTITY'],
  ['metadata description mismatch', (text) => text.replace('description: A synthetic introduction for loader tests.', 'description: Other'), 'E_MARKDOWN_IDENTITY'],
  ['metadata language mismatch', (text) => text.replace('language: en', 'language: es'), 'E_MARKDOWN_IDENTITY'],
  ['invalid metadata type', (text) => text.replace('language: en', 'language: 12'), 'E_MARKDOWN_IDENTITY'],
  ['canonical mismatch', (text) => text.replace('language: en', 'language: en\ncanonical: https://other.invalid/en/'), 'E_MARKDOWN_IDENTITY'],
  ['missing title H1', (text) => text.replace('# Sample introduction', '## Sample introduction'), 'E_MARKDOWN_HEADING'],
  ['mismatched title H1', (text) => text.replace('# Sample introduction', '# Other'), 'E_MARKDOWN_HEADING'],
  ['duplicate H1', (text) => `${text}\n# Second title\n`, 'E_MARKDOWN_HEADING'],
  ['missing HTML backlink', (text) => text.replace('[HTML page](/en/)', ''), 'E_MARKDOWN_BACKLINK'],
  ['missing body prose', (text) => text.replace('This is synthetic content with a fuller explanation for machines.', ''), 'E_MARKDOWN_BODY'],
]) {
  test(`diagnoses ${name}`, async (t) => {
    const { root } = await fixture(t);
    await editMarkdown(root, change);
    const report = await validateProject(root);
    hasError(report, code, markdownFile);
    assert.ok(report.diagnostics.some((item) => item.page === 'index' && item.locale === 'en'));
  });
}

test('supports reference-style and embedded HTML backlinks while ignoring fenced examples', async (t) => {
  for (const replacement of ['[HTML page][home]\n\n[home]: /en/', '<a href="/en/">HTML page</a>']) {
    const { root } = await fixture(t);
    await editMarkdown(root, (text) => text.replace('[HTML page](/en/)', replacement));
    assert.equal((await validateProject(root)).valid, true);
  }
  const { root } = await fixture(t);
  await editMarkdown(root, (text) => text.replace('[HTML page](/en/)', '```md\n[HTML page](/en/)\n```'));
  hasError(await validateProject(root), 'E_MARKDOWN_BACKLINK');
});

test('accepts an origin override with portable root-relative backlinks', async (t) => {
  const { root } = await fixture(t);
  assert.equal((await validateProject(root, { origin: 'https://preview.example.invalid' })).valid, true);
});

test('a canonical resource declaration does not replace a navigable HTML backlink', async (t) => {
  const { root } = await fixture(t);
  await editMarkdown(root, (text) => text.replace('[HTML page](/en/)', '<link rel="canonical" href="/en/">'));
  hasError(await validateProject(root), 'E_MARKDOWN_BACKLINK');
});

test('supports Unicode prose and parser-decoded link targets', async (t) => {
  const { root } = await fixture(t);
  await editMarkdown(root, (text) => text.replace('This is synthetic content', 'Informaci\u00f3n adicional: synthetic content')
    .replace('[HTML page](/en/)', '<a href="/&#101;n/">HTML page</a>'));
  assert.equal((await validateProject(root)).valid, true);
});

for (const target of ['./other.md', '//other.invalid/path', 'javascript:alert(1)', 'data:text/plain,hello', '/en/missing/']) {
  test(`rejects unsupported or broken link ${target}`, async (t) => {
    const { root } = await fixture(t);
    await editMarkdown(root, (text) => `${text}\n[Other](<${target}>)\n`);
    const report = await validateProject(root);
    assert.equal(report.valid, false);
    assert.ok(report.diagnostics.some((item) => item.code.startsWith('E_LINK')));
  });
}

test('reports fragment checks as deferred and does not fetch external resources', async (t) => {
  const { root } = await fixture(t);
  await editMarkdown(root, (text) => `${text}\n[Later fragment](#not-yet-rendered)\n[External](https://offline.invalid/)\n`);
  const report = await validateProject(root);
  assert.equal(report.valid, true);
  assert.ok(report.deferred.includes('rendered-fragment-targets'));
});

test('does not silently ignore unsupported HTML link-bearing constructs', async (t) => {
  const { root } = await fixture(t);
  await editMarkdown(root, (text) => `${text}\n<img srcset="/assets/a.png 1x">\n`);
  hasError(await validateProject(root), 'E_LINK_SYNTAX');
});

async function addAsset(root, asset = {}) {
  await mkdir(path.join(root, 'assets/shared/img'), { recursive: true });
  await writeFile(path.join(root, 'assets/shared/img/example.svg'), '<svg xmlns="http://www.w3.org/2000/svg" width="10" height="10"></svg>\n');
  await edit(root, jsonFile, (data) => {
    data.assets = { diagram: { scope: 'shared', kind: 'image', src: 'img/example.svg',
      alt: 'A synthetic diagram.', width: 10, height: 10, ...asset } };
  });
}

test('validates declared assets and Markdown image targets without rewriting them', async (t) => {
  const { root } = await fixture(t);
  await addAsset(root);
  await editMarkdown(root, (text) => `${text}\n![Diagram](/assets/img/example.svg)\n`);
  assert.equal((await validateProject(root)).valid, true);
  await rm(path.join(root, 'assets/shared/img/example.svg'));
  hasError(await validateProject(root), 'E_ASSET', jsonFile);
});

test('rejects Markdown images that point to HTML pages instead of image assets', async (t) => {
  const { root } = await fixture(t);
  await editMarkdown(root, (text) => `${text}\n![Incorrect image](/en/)\n`);
  hasError(await validateProject(root), 'E_LINK_TARGET');
});

test('checks same-site navigation, footer, and section action URLs', async (t) => {
  const { root } = await fixture(t, 'bilingual');
  await edit(root, 'content/shared/en.json', (data) => {
    data.navigation = [{ label: 'Broken navigation', href: 'https://example.invalid/en/missing/' }];
    data.footer = { links: [{ label: 'Broken footer', href: 'https://example.invalid/en/absent/' }] };
  });
  await edit(root, jsonFile, (data) => {
    data.sections.introduction.actions = [{ label: 'Broken action', href: 'https://example.invalid/en/wrong/' }];
  });
  const report = await validateProject(root);
  hasError(report, 'E_LINK_TARGET', 'content/shared/en.json', '/navigation/0');
  hasError(report, 'E_LINK_TARGET', 'content/shared/en.json', '/footer/links/0');
  hasError(report, 'E_LINK_TARGET', jsonFile, '/sections/introduction/actions/0');
});

test('requires declared image dimensions and supports external assets without fetching', async (t) => {
  const { root } = await fixture(t);
  await addAsset(root);
  await edit(root, jsonFile, (data) => { delete data.assets.diagram.height; });
  hasError(await validateProject(root), 'E_ASSET_DIMENSIONS');
  await edit(root, jsonFile, (data) => {
    data.assets.diagram.height = 10;
    data.assets.diagram.scope = 'external';
    data.assets.diagram.src = 'https://offline.invalid/image.svg';
  });
  assert.equal((await validateProject(root)).valid, true);
  await edit(root, jsonFile, (data) => { data.assets.diagram.src = 'https://example.invalid/image.svg'; });
  hasError(await validateProject(root), 'E_ASSET_PATH');
});

test('rejects empty templates and reports invalid template casing', async (t) => {
  const { root } = await fixture(t);
  await writeFile(path.join(root, 'templates/pages/basic.html'), '');
  hasError(await validateProject(root), 'E_TEMPLATE');
  await writeFile(path.join(root, 'templates/pages/basic.html'), '<h1>Example</h1>');
  await cp(path.join(root, 'templates/pages/basic.html'), path.join(root, 'templates/pages/other.html'));
  await rm(path.join(root, 'templates/pages/basic.html'));
  await cp(path.join(root, 'templates/pages/other.html'), path.join(root, 'templates/pages/Basic.html'));
  const report = await validateProject(root);
  hasError(report, 'E_TEMPLATE');
  assert.ok(report.diagnostics.some((item) => item.causeCode === 'E_FILENAME_CASE'));
});

for (const [name, asset, code] of [
  ['missing alt', { alt: '' }, 'E_ASSET_ALT'],
  ['unsafe path', { src: '../private.svg' }, 'E_ASSET_PATH'],
  ['nonportable trailing dot', { src: 'img/example.svg.' }, 'E_ASSET_PATH'],
  ['invalid dimensions', { width: 0 }, 'E_SCHEMA'],
]) {
  test(`rejects ${name} in image references`, async (t) => {
    const { root } = await fixture(t);
    await addAsset(root, asset);
    hasError(await validateProject(root), code);
  });
}

test('allows explicitly decorative images and rejects social references to missing assets', async (t) => {
  const { root } = await fixture(t);
  await addAsset(root, { decorative: true, alt: '' });
  assert.equal((await validateProject(root)).valid, true);
  await edit(root, jsonFile, (data) => { data.social = { openGraph: { image: 'missing' } }; });
  hasError(await validateProject(root), 'E_ASSET_REFERENCE');
});

test('validates scoped localized and existing-public assets', async (t) => {
  const { root, directory } = await fixture(t);
  await mkdir(path.join(root, 'assets/en'), { recursive: true });
  await writeFile(path.join(root, 'assets/en/readme.txt'), 'localized');
  await mkdir(path.join(directory, 'dist/assets'), { recursive: true });
  await writeFile(path.join(directory, 'dist/assets/manual.txt'), 'manual');
  await edit(root, jsonFile, (data) => {
    data.assets = {
      local: { scope: 'localized', kind: 'file', src: 'readme.txt' },
      manual: { scope: 'existing-public', kind: 'file', src: 'assets/manual.txt' },
    };
  });
  assert.equal((await validateProject(root)).valid, true);
  assert.equal(await readFile(path.join(directory, 'dist/assets/manual.txt'), 'utf8'), 'manual');
});

test('asset containment failures retain actionable diagnostics', async (t) => {
  const { root, directory } = await fixture(t);
  await addAsset(root);
  await mkdir(path.join(directory, 'private'));
  await writeFile(path.join(directory, 'private/example.svg'), 'private');
  await rm(path.join(root, 'assets/shared/img'), { recursive: true });
  await symlink(path.join(directory, 'private'), path.join(root, 'assets/shared/img'),
    process.platform === 'win32' ? 'junction' : 'dir');
  hasError(await validateProject(root), 'E_ASSET');
});

test('reports multiple source concerns without modifying dist or treating review metadata as an error', async (t) => {
  const { root, directory } = await fixture(t);
  await mkdir(path.join(root, '.ai'));
  await writeFile(path.join(root, '.ai/reviews.json'), '{"translation":"needs-review"}');
  await mkdir(path.join(directory, 'dist'));
  const target = path.join(directory, 'dist/manual.bin');
  const before = new Uint8Array([0, 255, 2, 3]);
  await writeFile(target, before);
  assert.equal((await validateProject(root)).valid, true);
  await edit(root, jsonFile, (data) => { data.updatedAt = '2026-02-30'; });
  await editMarkdown(root, (text) => text.replace('language: en', 'language: fr'));
  const report = await validateProject(root);
  hasError(report, 'E_DATE');
  hasError(report, 'E_MARKDOWN_IDENTITY');
  assert.deepEqual(new Uint8Array(await readFile(target)), before);
  assert.deepEqual((await readdir(directory)).sort(), ['dist', 'website']);
});
