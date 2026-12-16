import assert from 'node:assert/strict';
import { Buffer } from 'node:buffer';
import { cp, mkdir, mkdtemp, readFile, readdir, rename, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { DOMParser } from '@xmldom/xmldom';
import { buildProject, cleanProject } from '../src/build/build-project.js';
import { preparePublication } from '../src/publication/prepare-publication.js';

async function snapshot(root) {
  const result = {};
  async function visit(directory, prefix = '') {
    for (const item of await readdir(directory, { withFileTypes: true })) {
      const key = prefix + item.name;
      if (item.isDirectory()) await visit(path.join(directory, item.name), `${key}/`);
      else result[key] = (await readFile(path.join(directory, item.name))).toString('base64');
    }
  }
  await visit(root);
  return result;
}
const rejectsCode = (code) => (error) => {
  assert.ok(error.diagnostics?.some((item) => item.code === code), JSON.stringify(error.diagnostics));
  return true;
};

test('a bilingual website supports shared edits, page lifecycle, complete locale addition and URL migration safely', async (t) => {
  const directory = await mkdtemp(path.join(tmpdir(), 'wragsite-maintenance-'));
  t.after(() => rm(directory, { recursive: true, force: true }));
  const root = path.join(directory, 'website');
  const dist = path.join(directory, 'dist');
  await cp(new URL('./fixtures/operator-two/', import.meta.url), root, { recursive: true });
  await mkdir(path.join(root, '.ai'));
  await writeFile(path.join(root, '.ai/private.md'), 'PRIVATE_MAINTENANCE_SENTINEL\n');
  await mkdir(path.join(dist, 'assets'), { recursive: true });
  await writeFile(path.join(dist, '.htaccess'), '# manual hosting, no inferred redirects\n');
  await writeFile(path.join(dist, 'assets/manual.txt'), 'unowned asset\n');
  let locales = ['en', 'es'];
  let pages = ['index', 'about'];
  let origin = 'https://harbor.example.invalid';
  let mount = '/ledger/';
  const json = async (file) => JSON.parse(await readFile(path.join(root, file), 'utf8'));
  const put = async (file, value) => writeFile(path.join(root, file), `${JSON.stringify(value, null, 2)}\n`);
  async function companion(page, locale) {
    const content = await json(`content/pages/${page}/${locale}.json`);
    const url = `${origin}${mount}${locale}/${page === 'index' ? '' : `${page}/`}`;
    await writeFile(path.join(root, `content/pages/${page}/${locale}.md`),
      `---\ntitle: ${content.title}\ndescription: ${content.description}\nlanguage: ${locale}\ncanonical: ${url}\n---\n\n# ${content.title}\n\n${content.body.paragraphs.join('\n\n')}\n\n[HTML](${url})\n\n[Project](${mount}${locale}/${pages.includes('about') ? 'about' : 'project'}/)\n\n[AI index](${mount}llms.txt)\n`);
  }
  async function setNavigation() {
    for (const locale of locales) {
      const shared = await json(`content/shared/${locale}.json`);
      shared.navigation = pages.map((page) => ({ label: page, page }));
      shared.footer.links = [{ label: 'Project', page: pages.includes('about') ? 'about' : 'project' }];
      await put(`content/shared/${locale}.json`, shared);
    }
  }
  async function publish(forbidden = []) {
    const source = await snapshot(root);
    const before = await snapshot(dist);
    const artifact = await preparePublication(root);
    assert.equal(artifact.validation.valid, true, JSON.stringify(artifact.validation.diagnostics));
    assert.equal(artifact.inventory.length, pages.length * locales.length);
    assert.deepEqual([...new Set(artifact.inventory.map((item) => item.page))].sort(), [...pages].sort());
    assert.deepEqual([...new Set(artifact.inventory.map((item) => item.locale))].sort(), [...locales].sort());
    const plan = await buildProject(root, { dryRun: true });
    assert.equal(plan.applied, false);
    assert.deepEqual(await snapshot(dist), before);
    const applied = await buildProject(root);
    assert.deepEqual(applied.changes, plan.changes);
    assert.equal(applied.deployed, false);
    const sitemap = new DOMParser().parseFromString(await readFile(path.join(dist, 'sitemap.xml'), 'utf8'), 'application/xml');
    const entries = sitemap.getElementsByTagNameNS('http://www.sitemaps.org/schemas/sitemap/0.9', 'loc');
    assert.deepEqual(Array.from(entries, (entry) => entry.textContent).sort(), artifact.inventory.map((item) => item.canonicalUrl).sort());
    const alternates = sitemap.getElementsByTagNameNS('http://www.w3.org/1999/xhtml', 'link');
    assert.equal(alternates.length, artifact.inventory.length * (locales.length + 1));
    for (const record of artifact.inventory) {
      assert.ok(record.canonicalUrl.startsWith(origin + mount));
      assert.equal(record.xDefaultUrl, `${origin}${mount}es/${record.page === 'index' ? '' : `${record.page}/`}`);
      const md = await readFile(path.join(root, `content/pages/${record.page}/${record.locale}.md`));
      assert.deepEqual(await readFile(path.join(dist, record.markdownOutput)), md);
      for (const guide of ['llms.txt', 'llms-full.txt']) {
        const text = await readFile(path.join(dist, guide), 'utf8');
        assert.ok(text.includes(record.canonicalUrl));
        assert.ok(text.includes(record.markdownUrl));
      }
    }
    for (const file of artifact.files) {
      const text = (await readFile(path.join(dist, file.path))).toString('utf8');
      assert.ok(!text.includes('PRIVATE_MAINTENANCE_SENTINEL'));
      for (const old of forbidden) assert.ok(!text.includes(old), `${file.path} retains ${old}`);
    }
    assert.equal(await readFile(path.join(dist, '.htaccess'), 'utf8'), '# manual hosting, no inferred redirects\n');
    assert.equal(await readFile(path.join(dist, 'assets/manual.txt'), 'utf8'), 'unowned asset\n');
    assert.deepEqual(await snapshot(root), source);
    return applied;
  }
  await t.test('baseline and shared fact/navigation edits propagate without source mutation', async () => {
    await publish();
    for (const locale of locales) {
      const shared = await json(`content/shared/${locale}.json`);
      shared.summary = locale === 'en' ? 'Fictional reading notes for self-directed learning.' : 'Notas ficticias para el aprendizaje autodirigido.';
      shared.navigation[1].label = locale === 'en' ? 'Project' : 'Proyecto';
      await put(`content/shared/${locale}.json`, shared);
    }
    await publish();
    for (const page of pages) {
      const html = await readFile(path.join(dist, `en/${page === 'index' ? '' : `${page}/`}index.html`), 'utf8');
      assert.ok(html.includes('Project'));
      assert.ok(html.includes('Fictional reading notes for self-directed learning.'));
    }
  });
  await t.test('adding a page is complete and reachable in both locales', async () => {
    await cp(path.join(root, 'content/pages/about'), path.join(root, 'content/pages/resources'), { recursive: true });
    pages.push('resources');
    for (const locale of locales) {
      const content = await json(`content/pages/resources/${locale}.json`);
      content.title = locale === 'en' ? 'Reading resources' : 'Recursos de lectura';
      content.description = locale === 'en' ? 'Fictional resource organization.' : 'Organizacion ficticia de recursos.';
      content.body.paragraphs = [content.description];
      await put(`content/pages/resources/${locale}.json`, content);
      await companion('resources', locale);
    }
    const home = await json('content/pages/index/shared.json');
    home.related = ['about', 'resources'];
    await put('content/pages/index/shared.json', home);
    const resources = await json('content/pages/resources/shared.json');
    resources.parent = 'about';
    resources.related = ['about'];
    await put('content/pages/resources/shared.json', resources);
    await setNavigation();
    await publish();
  });
  await t.test('renaming updates active references while old outputs require explicit cleanup', async () => {
    await rename(path.join(root, 'content/pages/about'), path.join(root, 'content/pages/project'));
    pages = pages.map((page) => page === 'about' ? 'project' : page);
    for (const page of pages) {
      const marker = await json(`content/pages/${page}/shared.json`);
      if (marker.parent === 'about') marker.parent = 'project';
      if (marker.related) marker.related = marker.related.map((key) => key === 'about' ? 'project' : key);
      await put(`content/pages/${page}/shared.json`, marker);
    }
    await setNavigation();
    for (const page of pages) for (const locale of locales) await companion(page, locale);
    const result = await publish(['/about/']);
    const obsolete = locales.flatMap((locale) => [`${locale}/about/index.html`, `${locale}/about.md`]).sort();
    assert.deepEqual([...result.obsolete].sort(), obsolete);
    const before = await snapshot(dist);
    const plan = await cleanProject(root);
    assert.deepEqual(plan.changes.map((item) => item.path).sort(), obsolete);
    assert.deepEqual(await snapshot(dist), before);
    await cleanProject(root, { apply: true });
    for (const file of obsolete) assert.ok(!(file in await snapshot(dist)));
  });
  await t.test('removing a page refuses cleanup of edited obsolete output and preserves all evidence', async () => {
    await rm(path.join(root, 'content/pages/resources'), { recursive: true });
    pages = pages.filter((page) => page !== 'resources');
    for (const page of pages) {
      const marker = await json(`content/pages/${page}/shared.json`);
      if (marker.related) marker.related = marker.related.filter((key) => key !== 'resources');
      await put(`content/pages/${page}/shared.json`, marker);
    }
    await setNavigation();
    const result = await publish(['/about/', '/resources/']);
    assert.equal(result.obsolete.length, 4);
    const target = path.join(dist, 'en/resources.md');
    const saved = await readFile(target);
    await writeFile(target, Buffer.concat([saved, Buffer.from('\nDisposable output edit\n')]));
    const edited = await snapshot(dist);
    const state = await snapshot(path.join(directory, '.build/wragsite'));
    await assert.rejects(cleanProject(root), rejectsCode('E_OUTPUT_CHANGED'));
    await assert.rejects(cleanProject(root, { apply: true }), rejectsCode('E_OUTPUT_CHANGED'));
    assert.deepEqual(await snapshot(dist), edited);
    assert.deepEqual(await snapshot(path.join(directory, '.build/wragsite')), state);
    await writeFile(target, saved);
    assert.equal((await cleanProject(root)).changes.length, 4);
    await cleanProject(root, { apply: true });
    assert.equal((await cleanProject(root)).changes.length, 0);
  });
  await t.test('a newly declared locale cannot publish until every required source exists', async () => {
    const registry = await json('config/languages.json');
    registry.locales.push({ code: 'fr', direction: 'ltr' });
    await put('config/languages.json', registry);
    const before = await snapshot(dist);
    const state = await snapshot(path.join(directory, '.build/wragsite'));
    async function incomplete() {
      await assert.rejects(buildProject(root), rejectsCode('E_FILE_READ'));
      assert.deepEqual(await snapshot(dist), before);
      assert.deepEqual(await snapshot(path.join(directory, '.build/wragsite')), state);
    }
    await incomplete();
    const shared = {
      summary: 'Notes fictives pour apprendre en autonomie.', languageName: 'Francais',
      labels: { skipLink: 'Aller au contenu', navigation: 'Navigation', languages: 'Langues', markdown: 'Version Markdown', llms: 'Index IA', llmsFull: 'Export complet', breadcrumbs: 'Fil de navigation', related: 'Pages associees', children: 'Pages enfants' },
      navigation: [], footer: { copyright: 'Exercice fictif, validation en attente.', links: [] },
    };
    await put('content/shared/fr.json', shared);
    await incomplete();
    for (const page of pages) {
      const content = { title: page === 'index' ? 'Harbor Ledger' : 'Le projet', description: 'Des notes de lecture fictives.', updatedAt: '2026-12-15', body: { paragraphs: ['Ces notes fictives ne representent pas une institution reelle.'] } };
      if (page === 'index') content.assets = { welcome: { scope: 'localized', kind: 'file', src: 'welcome.txt' } };
      await put(`content/pages/${page}/fr.json`, content);
      await incomplete();
      await companion(page, 'fr');
    }
    await mkdir(path.join(root, 'assets/fr'));
    await writeFile(path.join(root, 'assets/fr/welcome.txt'), 'Bienvenue dans ce catalogue fictif.\n');
    locales.push('fr');
    await setNavigation();
    await publish(['/about/', '/resources/']);
    assert.equal(await readFile(path.join(dist, 'fr/assets/welcome.txt'), 'utf8'), 'Bienvenue dans ce catalogue fictif.\n');
  });
  await t.test('URL migration requires authored companion updates, preserves layout and remains deterministic', async () => {
    const config = await json('config/build.json');
    origin = 'https://harbor-archive.example.invalid';
    mount = '/reference/notes/';
    config.origin = origin;
    config.basePath = mount;
    await put('config/build.json', config);
    const before = await snapshot(dist);
    await assert.rejects(buildProject(root), rejectsCode('E_MARKDOWN_IDENTITY'));
    assert.deepEqual(await snapshot(dist), before);
    for (const page of pages) for (const locale of locales) await companion(page, locale);
    const result = await publish(['https://harbor.example.invalid', '/ledger/', '/about/', '/resources/']);
    assert.deepEqual(result.obsolete, []);
    assert.ok(!(Object.keys(await snapshot(dist)).some((file) => file.startsWith('reference/'))));
    const final = await snapshot(dist);
    assert.ok((await buildProject(root)).changes.every((item) => item.action === 'unchanged'));
    assert.deepEqual(await snapshot(dist), final);
    assert.equal((await cleanProject(root)).changes.length, 0);
    const expected = ['.htaccess', 'assets/manual.txt', 'assets/site.css', 'sitemap.xml', 'robots.txt', 'llms.txt', 'llms-full.txt',
      ...locales.flatMap((locale) => [`${locale}/index.html`, `${locale}/index.md`, `${locale}/project/index.html`, `${locale}/project.md`, `${locale}/assets/welcome.txt`])].sort();
    assert.deepEqual(Object.keys(final).sort(), expected);
  });
});
