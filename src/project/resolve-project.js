import { fail } from './diagnostics.js';
import { publicPath as mountedPath } from './public-urls.js';

function reference(file, field = '') {
  return { kind: 'source', file, field };
}

export function originReference(project) {
  return Object.hasOwn(project.overrides, 'origin')
    ? { kind: 'override', file: '<options>', field: '/origin' }
    : reference(project.sources.config, '/origin');
}

function checkOutputs(project) {
  const paths = new Map();
  function add(output, kind, owner) {
    const folded = output.toLowerCase();
    const conflict = [...paths.entries()].find(([existing, value]) => existing === folded
      || (value.kind === 'file' && folded.startsWith(`${existing}/`))
      || (kind === 'file' && existing.startsWith(`${folded}/`)));
    if (conflict) {
      fail('E_OUTPUT_COLLISION', 'config/languages.json', '/locales',
        `Planned output ${output} conflicts with ${conflict[1].owner}.`);
    }
    paths.set(folded, { kind, owner });
  }
  add('assets', 'directory', 'shared assets');
  for (const output of ['sitemap.xml', 'robots.txt', 'llms.txt', 'llms-full.txt']) add(output, 'file', output);
  for (const locale of project.languages.locales) {
    add(locale.code.toLowerCase(), 'directory', `locale ${locale.code}`);
    add(`${locale.code.toLowerCase()}/assets`, 'directory', `localized assets for ${locale.code}`);
  }
  for (const page of project.pages) {
    for (const route of Object.values(page.routes)) {
      add(route.htmlOutput, 'file', `HTML for ${page.key}/${route.locale}`);
      add(route.markdownOutput, 'file', `Markdown for ${page.key}/${route.locale}`);
    }
  }
}

function resolveLinks(links, locale, file, field, pages) {
  return (links ?? []).map((link, index) => {
    if (!link.page) return { ...link };
    const target = pages.get(link.page);
    if (!target) fail('E_RELATIONSHIP', file, `${field}/${index}/page`, 'Navigation refers to an unknown page.', { locale });
    return { ...link, href: target.routes[locale].path + (link.fragment ? `#${link.fragment}` : '') };
  });
}

export function resolveProject(loaded) {
  const pages = loaded.pages.map((page) => {
    const routes = Object.fromEntries(loaded.languages.locales.map(({ code }) => {
      const outputDir = code.toLowerCase();
      const suffix = page.key === 'index' ? '' : `${page.key}/`;
      const publicPath = mountedPath(loaded.config, `${outputDir}/${suffix}`);
      const markdownPath = mountedPath(loaded.config, `${outputDir}/${page.key}.md`);
      return [code, {
        locale: code, outputDir, path: publicPath, markdownPath,
        canonicalUrl: `${loaded.config.origin}${publicPath}`,
        markdownUrl: `${loaded.config.origin}${markdownPath}`,
        htmlOutput: `${outputDir}/${suffix}index.html`,
        markdownOutput: `${outputDir}/${page.key}.md`,
      }];
    }));
    return { ...page, routes };
  });
  const project = { ...loaded, pages };
  checkOutputs(project);
  const byKey = new Map(pages.map((page) => [page.key, page]));
  for (const page of pages) {
    const file = page.sources.config;
    let parent = page.config.parent;
    if (page.key === 'index') {
      if (parent !== undefined) fail('E_RELATIONSHIP', file, '/parent', 'The homepage cannot have a parent.', { page: page.key });
      parent = null;
    } else if (parent === undefined) {
      let ancestor = page.key.split('/').slice(0, -1).join('/');
      while (ancestor && !byKey.has(ancestor)) ancestor = ancestor.split('/').slice(0, -1).join('/');
      parent = ancestor || 'index';
    }
    if (parent !== null && (!byKey.has(parent) || parent === page.key)) {
      fail('E_RELATIONSHIP', file, '/parent', 'Parent must reference another existing page.', { page: page.key });
    }
    for (const [index, related] of page.config.related.entries()) {
      if (!byKey.has(related) || related === page.key) {
        fail('E_RELATIONSHIP', file, `/related/${index}`, 'Related page must reference another existing page.', { page: page.key });
      }
    }
    page.relationships = { parent, children: [], related: [...page.config.related], breadcrumbs: [] };
  }
  for (const page of pages) {
    const chain = [];
    const seen = new Set();
    let current = page;
    while (current) {
      if (seen.has(current.key)) fail('E_PARENT_CYCLE', page.sources.config, '/parent', 'Parent relationships contain a cycle.', { page: page.key });
      seen.add(current.key);
      chain.unshift(current.key);
      current = current.relationships.parent === null ? null : byKey.get(current.relationships.parent);
    }
    page.relationships.breadcrumbs = chain;
    if (page.relationships.parent !== null) byKey.get(page.relationships.parent).relationships.children.push(page.key);
  }
  project.navigation = {};
  project.footerLinks = {};
  for (const { code } of loaded.languages.locales) {
    const file = loaded.sources.shared[code];
    project.navigation[code] = resolveLinks(loaded.shared[code].navigation, code, file, '/navigation', byKey);
    project.footerLinks[code] = resolveLinks(loaded.shared[code].footer?.links, code, file, '/footer/links', byKey);
  }
  return project;
}

export function sourceReference(file, field = '') {
  return reference(file, field);
}
