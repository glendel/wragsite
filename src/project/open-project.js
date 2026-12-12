import { fail } from './diagnostics.js';
import { discoverPages } from './discover-pages.js';
import { loadProject } from './load-project.js';
import { publicPath, publicUrl } from './public-urls.js';
import { originReference, resolveProject, sourceReference } from './resolve-project.js';

export async function openProject(websiteRoot, options = {}) {
  if (!options || typeof options !== 'object' || Array.isArray(options)
    || Object.keys(options).some((key) => key !== 'origin')) {
    fail('E_OPTIONS', '<options>', '', 'Only the origin override is supported by openProject.');
  }
  const discovery = await discoverPages(websiteRoot);
  const loaded = await loadProject(discovery.root, { pageKeys: discovery.pageKeys, ...options });
  const allowed = new Set(['shared.json', ...loaded.languages.locales.flatMap(({ code }) => [`${code}.json`, `${code}.md`])]);
  for (const entry of discovery.files) {
    if (!allowed.has(entry.name)) {
      const caseMismatch = [...allowed].some((name) => name.toLowerCase() === entry.name.toLowerCase());
      fail(caseMismatch ? 'E_FILENAME_CASE' : 'E_UNDECLARED_LOCALE', entry.file, '',
        caseMismatch ? 'Locale filenames must match declared casing exactly.' : 'File does not belong to a declared locale.', { page: entry.page });
    }
  }
  return resolveProject(loaded);
}

export function inventoryProject(project) {
  return {
    schemaVersion: 1,
    site: { name: project.config.site.name, origin: project.config.origin },
    defaultLocale: project.languages.defaultLocale,
    locales: project.languages.locales.map((locale) => ({ ...locale, outputDir: locale.code.toLowerCase() })),
    pages: project.pages.map((page) => ({
      key: page.key, template: page.config.template, ...page.relationships,
      locales: project.languages.locales.map(({ code }) => ({
        code, title: page.content[code].title, ...page.routes[code],
        sources: { config: page.sources.config, content: page.sources.content[code], markdown: page.sources.markdown[code] },
      })),
    })),
  };
}

function escapePointer(value) {
  return value.replaceAll('~', '~0').replaceAll('/', '~1');
}

function traceSource(provenance, value, prefix, file, field = '') {
  provenance[prefix] = sourceReference(file, field);
  if (value && typeof value === 'object') {
    for (const [key, child] of Object.entries(value)) {
      traceSource(provenance, child, `${prefix}/${escapePointer(key)}`, file, `${field}/${escapePointer(key)}`);
    }
  }
}

export function inspectPage(project, pageKey, locale) {
  const page = project.pages.find((item) => item.key === pageKey);
  if (!page) fail('E_SELECTION', '<options>', '/page', 'Requested page does not exist.');
  const localeIndex = project.languages.locales.findIndex((item) => item.code === locale);
  if (localeIndex === -1) fail('E_SELECTION', '<options>', '/locale', 'Requested locale is not declared.');
  const language = project.languages.locales[localeIndex];
  const byKey = new Map(project.pages.map((item) => [item.key, item]));
  const pageLink = (key) => ({ page: key, title: byKey.get(key).content[locale].title, href: byKey.get(key).routes[locale].path });
  const route = page.routes[locale];
  const provenance = {};
  traceSource(provenance, project.config.site, '/site/config', project.sources.config, '/site');
  traceSource(provenance, project.shared[locale], '/site/content', project.sources.shared[locale]);
  traceSource(provenance, language, '/language', project.sources.languages, `/locales/${localeIndex}`);
  traceSource(provenance, page.content[locale], '/page/content', page.sources.content[locale]);
  traceSource(provenance, page.authoredConfig, '/page/config', page.sources.config);
  for (const key of ['template', 'related', 'sectionOrder']) {
    if (!Object.hasOwn(page.authoredConfig, key)) {
      provenance[`/page/config/${key}`] = {
        kind: 'default', rule: key === 'template' ? 'build.defaultTemplate, otherwise basic' : 'empty array',
        inputs: key === 'template' ? [Object.hasOwn(project.authoredConfig, 'defaultTemplate')
          ? sourceReference(project.sources.config, '/defaultTemplate')
          : { kind: 'default', rule: 'basic' }] : [],
      };
    }
  }
  const pageKeySource = { kind: 'derived', rule: 'page directory relative to content/pages',
    inputs: [sourceReference(`content/pages/${page.key}`)] };
  provenance['/page/key'] = pageKeySource;
  provenance['/language/outputDir'] = { kind: 'derived', rule: 'lowercase locale code',
    inputs: [sourceReference(project.sources.languages, `/locales/${localeIndex}/code`)] };
  if (!Object.hasOwn(page.authoredConfig, 'parent')) {
    provenance['/page/config/parent'] = { kind: 'default', rule: page.key === 'index'
      ? 'homepage has no parent' : 'nearest ancestor page, otherwise index', inputs: [pageKeySource] };
  }
  const titleField = page.content[locale].meta?.title === undefined ? '/title' : '/meta/title';
  const basePathSource = Object.hasOwn(project.authoredConfig, 'basePath')
    ? sourceReference(project.sources.config, '/basePath') : { kind: 'default', rule: '/' };
  const inputs = [originReference(project), basePathSource, pageKeySource,
    sourceReference(project.sources.languages, `/locales/${localeIndex}/code`)];
  const derived = {
    ...route,
    basePath: project.config.basePath,
    siteUrl: publicUrl(project.config),
    homePath: byKey.get('index').routes[locale].path,
    llmsPath: publicPath(project.config, 'llms.txt'),
    llmsFullPath: publicPath(project.config, 'llms-full.txt'),
    sitemapPath: publicPath(project.config, 'sitemap.xml'),
    metaTitle: page.content[locale].meta?.title ?? page.content[locale].title,
    description: page.content[locale].description,
    alternates: project.languages.locales.map(({ code }) => ({ hreflang: code, href: page.routes[code].canonicalUrl })),
    xDefaultUrl: page.key === 'index' && project.config.homepageXDefaultUrl
      ? project.config.homepageXDefaultUrl : page.routes[project.languages.defaultLocale].canonicalUrl,
    breadcrumbs: page.relationships.breadcrumbs.map(pageLink),
    related: page.relationships.related.map(pageLink),
    children: page.relationships.children.map(pageLink),
    navigation: project.navigation[locale],
    footerLinks: project.footerLinks[locale],
  };
  for (const key of Object.keys(derived)) {
    provenance[`/derived/${key}`] = { kind: 'derived', rule: `resolved ${key}`, inputs };
  }
  provenance['/derived/basePath'] = { kind: 'derived', rule: 'configured mount, otherwise /', inputs: [basePathSource] };
  const relationshipInputs = [sourceReference(page.sources.config),
    ...project.pages.map((item) => sourceReference(item.sources.config)),
    ...project.pages.map((item) => sourceReference(item.sources.content[locale], '/title')),
    sourceReference(project.sources.languages, `/locales/${localeIndex}/code`)];
  for (const key of ['breadcrumbs', 'related', 'children']) {
    provenance[`/derived/${key}`] = { kind: 'derived', rule: `page graph ${key}`, inputs: relationshipInputs };
  }
  for (const [key, field] of [['navigation', '/navigation'], ['footerLinks', '/footer/links']]) {
    provenance[`/derived/${key}`] = { kind: 'derived', rule: 'resolve page references into the current locale',
      inputs: [sourceReference(project.sources.shared[locale], field),
        sourceReference(project.sources.languages, `/locales/${localeIndex}/code`),
        ...project.pages.map((item) => sourceReference(`content/pages/${item.key}`))] };
  }
  provenance['/derived/alternates'] = { kind: 'derived', rule: 'one canonical URL per declared locale',
    inputs: [basePathSource, originReference(project), pageKeySource, sourceReference(project.sources.languages, '/locales')] };
  provenance['/derived/xDefaultUrl'] = { kind: 'derived', rule: 'configured homepage x-default, otherwise default-locale page',
    inputs: page.key === 'index' && project.config.homepageXDefaultUrl
      ? [sourceReference(project.sources.config, '/homepageXDefaultUrl')]
      : [basePathSource, originReference(project), pageKeySource, sourceReference(project.sources.languages, '/defaultLocale')] };
  provenance['/derived/metaTitle'] = { kind: 'derived', rule: 'meta.title, otherwise title',
    inputs: [sourceReference(page.sources.content[locale], titleField)] };
  provenance['/derived/description'] = { kind: 'derived', rule: 'page description',
    inputs: [sourceReference(page.sources.content[locale], '/description')] };
  provenance['/markdown'] = sourceReference(page.sources.markdown[locale]);
  return {
    schemaVersion: 1,
    site: { config: project.config.site, content: project.shared[locale] },
    language: { ...language, outputDir: route.outputDir },
    page: { key: page.key, config: { ...page.config, parent: page.relationships.parent }, content: page.content[locale] },
    derived,
    markdown: { source: page.sources.markdown[locale], byteLength: page.markdown[locale].length,
      text: page.markdown[locale].toString('utf8') },
    provenance,
  };
}
