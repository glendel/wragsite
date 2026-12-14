import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';

export const libraryPrivateMarker = 'FIELDNOTE_PRIVATE_REVIEW';

// This independent consumer is authored here, not copied from the real website.
export async function createLibrary(root, { basePath = '/', origin = 'https://library.example.invalid' } = {}) {
  const files = {
    'AGENTS.md': '# Synthetic library guidance\n\nUse the framework contracts. This is not public content.\n',
    '.ai/review.md': `# Private fixture review\n\n${libraryPrivateMarker}\n`,
    'templates/system/document.html': '<!DOCTYPE html>\n<html lang="{{ language.code }}" dir="{{ language.direction }}"><head>{{ rendered.head }}</head><body><a href="#main">{{ site.content.labels.skipLink }}</a>{{ rendered.header }}<main id="main" tabindex="-1">{{ rendered.page }}</main>{{ rendered.footer }}</body></html>\n',
    'templates/system/head.html': '{{ rendered.metadata }}\n{{ rendered.resources }}\n',
    'templates/system/header.html': '<header><a href="{{ derived.homePath }}">{{ site.config.name }}</a>{{ rendered.navigation }}{{ rendered.languages }}</header>\n',
    'templates/system/footer.html': '<footer>{{ rendered.machineLinks }}{{ rendered.footerLinks }}{{ rendered.copyright }}</footer>\n',
    'templates/pages/landing.html': '<h1>{{ page.content.title }}</h1>{{ rendered.sections }}\n',
    'templates/pages/basic.html': '<h1>{{ page.content.title }}</h1>{{ rendered.body }}\n',
    'templates/sections/catalog.html': '<div class="catalog">{{ rendered.heading }}{{ rendered.paragraphs }}{{ rendered.actions }}</div>\n',
    'templates/sections/welcome.html': '<div class="welcome">{{ rendered.heading }}{{ rendered.paragraphs }}</div>\n',
    'assets/shared/library.css': 'body { margin: 2rem auto; max-width: 64rem; padding: 0 1rem; font: 1rem/1.6 system-ui; color: #202624; background: #fff; }\nnav ul { display: flex; flex-wrap: wrap; gap: 1rem; list-style: none; padding: 0; }\na { color: #146c48; }\n',
    'assets/shared/catalog.csv': 'id,title\n1,Synthetic reading notes\n',
  };
  const json = {
    'config/build.json': { origin, basePath, site: { name: 'Fieldnote Library' }, robots: 'noindex,follow', crawl: 'allow',
      resources: { stylesheets: [{ scope: 'shared', kind: 'file', src: 'library.css' }] } },
    'config/languages.json': { defaultLocale: 'en', locales: [{ code: 'en', direction: 'ltr' }, { code: 'fr', direction: 'ltr' }] },
    'content/pages/index/shared.json': { template: 'landing', sectionOrder: ['catalog', 'welcome'] },
    'content/pages/guides/reading/shared.json': {},
  };
  for (const code of ['en', 'fr']) {
    const french = code === 'fr';
    const labels = french ? {
      skipLink: 'Aller au contenu', navigation: 'Navigation', languages: 'Langues', markdown: 'Version Markdown',
      llms: 'Index IA', llmsFull: 'Contenu complet', breadcrumbs: 'Parcours', related: 'Pages associees', children: 'Guides',
    } : {
      skipLink: 'Skip to content', navigation: 'Navigation', languages: 'Languages', markdown: 'Markdown version',
      llms: 'AI index', llmsFull: 'Complete content', breadcrumbs: 'Breadcrumbs', related: 'Related pages', children: 'Guides',
    };
    json[`content/shared/${code}.json`] = {
      summary: french ? 'Une bibliotheque fictive pour les tests.' : 'A fictional library for acceptance testing.',
      languageName: french ? 'Francais' : 'English', labels,
      navigation: [{ label: french ? 'Accueil' : 'Home', page: 'index' }, { label: french ? 'Lecture' : 'Reading', page: 'guides/reading' }],
    };
    const assets = { catalog: { scope: 'shared', kind: 'file', src: 'catalog.csv' } };
    const pages = {
      index: {
        title: french ? 'Bibliotheque Fieldnote' : 'Fieldnote Library',
        description: french ? 'Un catalogue fictif et un guide de lecture.' : 'A fictional catalog and reading guide.',
        updatedAt: '2026-12-14', assets,
        sections: {
          catalog: { title: french ? 'Catalogue' : 'Catalog', paragraphs: [french ? 'Consultez les notes fictives.' : 'Explore the fictional reading notes.'],
            actions: [{ label: french ? 'Lire le guide' : 'Read the guide', page: 'guides/reading' }] },
          welcome: { title: french ? 'Bienvenue' : 'Welcome', paragraphs: [french ? 'Ce site est une fixture de test.' : 'This site is an independent test fixture.'] },
        },
      },
      'guides/reading': {
        title: french ? 'Guide de lecture' : 'Reading guide',
        description: french ? 'Comment consulter ce catalogue fictif.' : 'How to explore this fictional catalog.',
        updatedAt: '2026-12-14', assets,
        body: { paragraphs: [french ? 'Choisissez une note et comparez les deux langues.' : 'Choose a note and compare both language versions.'] },
      },
    };
    for (const [key, page] of Object.entries(pages)) {
      json[`content/pages/${key}/${code}.json`] = page;
      const html = `${basePath}${code}/${key === 'index' ? '' : `${key}/`}`;
      files[`content/pages/${key}/${code}.md`] = `---\ntitle: ${JSON.stringify(page.title)}\ndescription: ${JSON.stringify(page.description)}\nlanguage: ${code}\n---\n\n# ${page.title}\n\nAdditional library context for ${code} ${key.replaceAll('/', ' ')}. These synthetic notes explain more than the HTML.\n\n[HTML](${html}) | [Catalog](${basePath}assets/catalog.csv) | [Home](${basePath}${code}/)\n`;
    }
  }
  for (const [file, data] of Object.entries(json)) files[file] = `${JSON.stringify(data, null, 2)}\n`;
  for (const [file, text] of Object.entries(files)) {
    const target = path.join(root, file);
    await mkdir(path.dirname(target), { recursive: true });
    await writeFile(target, text, { encoding: 'utf8', flag: 'wx' });
  }
}
