import path from 'node:path';
import { publicPath, isOutsideMountLink } from './public-urls.js';
import { imageMediaType } from './image-types.js';
import { ProjectLoadError } from './diagnostics.js';
import { openProject } from './open-project.js';
import { parseCompanion } from './markdown.js';
import { readBinary, readSource, requireSourceFile } from './source-files.js';

function validDate(value) {
  const [year, month, day] = value.split('-').map(Number);
  const date = new Date(`${value}T00:00:00.000Z`);
  return year > 0 && date.getUTCFullYear() === year && date.getUTCMonth() + 1 === month && date.getUTCDate() === day;
}

function safePath(value) {
  return value.split('/').every((part) => /^[a-zA-Z0-9][a-zA-Z0-9._-]*$/.test(part) && !part.endsWith('.')
    && !/^(con|prn|aux|nul|com[1-9]|lpt[1-9])(?:\.|$)/i.test(part));
}

function resolveLink(value, base, image, issue, field) {
  if (!value || /[\u0000-\u0020\\]/.test(value) || value.startsWith('//')) {
    issue('E_LINK_URL', field, 'URL must be explicit, nonempty, and free of control characters or backslashes.');
    return null;
  }
  if (!image && /^(mailto|tel):[^\s]+$/i.test(value)) return { external: true };
  if (!value.startsWith('/') && !value.startsWith('#') && !/^https?:\/\//i.test(value)) {
    issue('E_LINK_URL', field, 'Use a root-relative URL, fragment, or explicit HTTP(S) URL.');
    return null;
  }
  try {
    const url = new URL(value, base);
    if (!['http:', 'https:'].includes(url.protocol) || url.username || url.password) throw new Error('unsafe URL');
    const target = decodeURIComponent(url.pathname);
    if (/[\u0000-\u001f\\]/.test(target)) throw new Error('invalid path');
    return { url, target };
  } catch {
    issue('E_LINK_URL', field, 'URL is invalid or uses unsupported credentials/schemes.');
    return null;
  }
}

async function template(root, file, issue, templates) {
  if (templates.has(file)) return;
  try {
    const source = await readSource(root, file);
    if (!source.text.trim()) issue('E_TEMPLATE', '', 'Template source must not be empty.', { sourceFile: file });
    else templates.set(file, source.text);
  } catch (error) {
    if (!(error instanceof ProjectLoadError)) throw error;
    issue('E_TEMPLATE', '', 'Required template source is missing or invalid.',
      { sourceFile: file, causeCode: error.diagnostics[0].code });
  }
}

// Schemas admit links only as closed records; walk them so new inline/card fields
// receive the same target checks as ordinary actions and navigation.
function visitLinks(value, field, visit) {
  if (!value || typeof value !== 'object') return;
  if (!Array.isArray(value) && typeof value.label === 'string' && (value.page || value.href)) {
    visit(value, field);
    return;
  }
  for (const [key, child] of Object.entries(value)) visitLinks(child, `${field}/${key}`, visit);
}

async function assetsFor(project, definitions, code, issue, captureAssets, prefix = '/assets') {
  const paths = [];
  for (const [key, asset] of Object.entries(definitions ?? {})) {
    const field = `${prefix}/${key}`;
    if (asset.kind === 'image') {
      if (asset.decorative ? asset.alt !== '' : typeof asset.alt !== 'string' || !asset.alt.trim()) {
        issue('E_ASSET_ALT', `${field}/alt`, 'Meaningful images need alt text; explicit decorative images need empty alt text.');
      }
      if (!asset.width || !asset.height) issue('E_ASSET_DIMENSIONS', field, 'Image width and height are required.');
    }
    if (asset.scope === 'external') {
      const link = resolveLink(asset.src, project.config.origin, true, issue, `${field}/src`);
      if (!link?.url || !/^https?:\/\//i.test(asset.src)) {
        issue('E_ASSET_PATH', `${field}/src`, 'External assets require an explicit HTTP(S) URL.');
      } else if (link.url.origin === project.config.origin) {
        issue('E_ASSET_PATH', `${field}/src`, 'Same-site assets must use an explicit local scope.');
      } else {
        paths.push({ key, definition: asset, kind: asset.kind, scope: asset.scope,
          ownership: 'external', href: asset.src });
      }
      continue;
    }
    if (!safePath(asset.src)) {
      issue('E_ASSET_PATH', `${field}/src`, 'Local asset paths must be portable relative paths without traversal.');
      continue;
    }
    const outputDir = code.toLowerCase();
    const scopePrefix = asset.scope === 'shared' ? 'assets/shared' : `assets/${code}`;
    let source = `${scopePrefix}/${asset.src}`;
    let output = asset.scope === 'shared' ? `assets/${asset.src}` : `${outputDir}/assets/${asset.src}`;
    let root = project.root;
    if (asset.scope === 'existing-public') {
      if (!asset.src.startsWith('assets/') && !asset.src.startsWith(`${outputDir}/assets/`)) {
        issue('E_ASSET_PATH', `${field}/src`, 'Existing public assets must be global or current-locale assets.');
        continue;
      }
      root = path.resolve(project.root, '..', 'dist');
      source = asset.src;
      output = asset.src;
    }
    try {
      const bytes = captureAssets ? await readBinary(root, source) : undefined;
      if (!captureAssets) await requireSourceFile(root, source);
      paths.push({ key, definition: asset, path: publicPath(project.config, output), kind: asset.kind, scope: asset.scope,
        ownership: asset.scope === 'existing-public' ? 'preserve' : 'copy',
        source, sourceRoot: root, output, href: publicPath(project.config, output), bytes });
    } catch (error) {
      if (!(error instanceof ProjectLoadError)) throw error;
      issue('E_ASSET', `${field}/src`, 'Referenced local asset is missing or invalid.',
        { sourceFile: source, causeCode: error.diagnostics[0].code });
    }
  }
  return paths;
}

export async function prepareProject(websiteRoot, options = {}, { captureAssets = false, captureSystemTemplates = false } = {}) {
  const report = {
    schemaVersion: 1, valid: false, stage: 'source', rendered: false,
    pageCount: 0, localeCount: 0, diagnostics: [], warnings: [], reviewStatus: 'not-assessed',
    deferred: ['rendered-fragment-targets', 'rendered-reachability', 'external-link-availability', 'semantic-editorial-review'],
  };
  const prepared = { project: null, report, templates: new Map(), pageAssets: new Map(), resources: new Map(), companions: new Map(), renderReady: false };
  let project;
  try {
    project = await openProject(websiteRoot, options);
  } catch (error) {
    if (!(error instanceof ProjectLoadError)) throw error;
    report.diagnostics.push(...error.diagnostics);
    return prepared;
  }
  prepared.project = project;
  report.pageCount = project.pages.length;
  report.localeCount = project.languages.locales.length;
  if (captureSystemTemplates) {
    for (const name of ['document', 'head', 'header', 'footer']) {
      const file = `templates/system/${name}.html`;
      const issue = (code, field, reason, extra = {}) => report.diagnostics.push({ code, file, field, reason, ...extra });
      await template(project.root, file, issue, prepared.templates);
    }
  }
  const targets = new Map(['sitemap.xml', 'robots.txt', 'llms.txt', 'llms-full.txt'].map((target) => [publicPath(project.config, target), 'guide']));
  for (const page of project.pages) {
    for (const route of Object.values(page.routes)) {
      targets.set(route.path, 'page');
      targets.set(publicPath(project.config, route.htmlOutput), 'page');
      targets.set(route.markdownPath, 'markdown');
    }
  }
  const companions = [];
  const contentLinks = [];
  for (const { code } of project.languages.locales) {
    const resources = [];
    for (const role of ['stylesheets', 'scripts']) {
      const issue = (errorCode, field, reason, extra = {}) => report.diagnostics.push({
        code: errorCode, file: project.sources.config, field, reason, locale: code, ...extra,
      });
      const definitions = project.config.resources?.[role] ?? [];
      for (const [index, asset] of definitions.entries()) {
        if (asset.kind !== 'file') issue('E_ASSET_REFERENCE', `/resources/${role}/${index}`, 'Stylesheet/script resources must use kind=file.');
      }
      const resolved = await assetsFor(project, definitions, code, issue, captureAssets, `/resources/${role}`);
      for (const asset of resolved) {
        resources.push({ ...asset, role });
        if (asset.path) targets.set(asset.path, asset.kind);
      }
    }
    prepared.resources.set(code, resources);
  }
  for (const { code } of project.languages.locales) {
    for (const [links, prefix] of [[project.navigation[code], '/navigation'], [project.footerLinks[code], '/footer/links']]) {
      for (const [index, link] of links.entries()) contentLinks.push({
        link, base: project.pages[0].routes[code].canonicalUrl, field: `${prefix}/${index}`,
        issue: (errorCode, field, reason) => report.diagnostics.push({
          code: errorCode, file: project.sources.shared[code], field, reason, locale: code,
        }),
      });
    }
  }
  for (const page of project.pages) {
    const pageIssue = (errorCode, field, reason, extra = {}) => report.diagnostics.push({
      code: errorCode, file: page.sources.config, field, reason, page: page.key, ...extra,
    });
    await template(project.root, `templates/pages/${page.config.template}.html`, pageIssue, prepared.templates);
    for (const section of page.config.sectionOrder) {
      await template(project.root, `templates/sections/${section}.html`, pageIssue, prepared.templates);
    }
    const sectionLayout = page.config.sectionOrder.length > 0;
    for (const { code } of project.languages.locales) {
      const content = page.content[code];
      const issue = (errorCode, field, reason, extra = {}) => report.diagnostics.push({
        code: errorCode, file: page.sources.content[code], field, reason, page: page.key, locale: code, ...extra,
      });
      visitLinks(content, '', (link, field) => {
        if (link.page && !project.pages.some((entry) => entry.key === link.page)) {
          issue('E_LINK_TARGET', `${field}/page`, 'Link refers to an unknown page.');
        }
        if (link.href) contentLinks.push({ link, base: page.routes[code].canonicalUrl, field, issue });
      });
      if (!validDate(content.updatedAt)) issue('E_DATE', '/updatedAt', 'updatedAt must be a real calendar date with a positive year.');
      if ((page.config.template === 'basic' && sectionLayout) || (page.config.template === 'landing' && !sectionLayout)
        || (sectionLayout ? !content.sections : !content.body)) {
        issue('E_LAYOUT', '', 'Page content must match its basic or section-based layout.');
      }
      for (const key of page.config.sectionOrder) {
        if (!Object.hasOwn(content.sections ?? {}, key)) issue('E_SECTION', `/sections/${key}`, 'Ordered section content is required in every locale.');
      }
      for (const [key, section] of Object.entries(content.sections ?? {})) {
        if (section.itemTemplate) {
          await template(project.root, `templates/items/${section.itemTemplate}.html`, issue, prepared.templates);
          if ((section.items ?? []).some((item) => typeof item === 'string')) {
            issue('E_ITEM_TEMPLATE', `/sections/${key}/items`, 'Custom item templates require structured items.');
          }
        }
        if (!page.config.sectionOrder.includes(key)) report.warnings.push({
          code: 'W_UNUSED_SECTION', file: page.sources.content[code], field: `/sections/${key}`,
          reason: 'Section content is not included in sectionOrder.', page: page.key, locale: code,
        });
        if (section.image && content.assets?.[section.image]?.kind !== 'image') {
          issue('E_ASSET_REFERENCE', `/sections/${key}/image`, 'Section image must reference a declared image asset.');
        }
        for (const [index, item] of (section.items ?? []).entries()) {
          if (typeof item === 'string') continue;
          const field = `/sections/${key}/items/${index}`;
          if (item.image && content.assets?.[item.image]?.kind !== 'image') {
            issue('E_ASSET_REFERENCE', `${field}/image`, 'Item image must reference a declared image asset.');
          }
        }
      }
      const assets = await assetsFor(project, content.assets, code, issue, captureAssets);
      prepared.pageAssets.set(`${page.key}:${code}`, assets);
      if (!content.social?.openGraph?.image) report.warnings.push({
        code: 'W_SOCIAL_IMAGE_MISSING', file: page.sources.content[code], field: '/social/openGraph/image',
        reason: 'No explicit Open Graph image selected. Declare a representative image and choose its asset key for link previews; no image is selected automatically.',
        page: page.key, locale: code,
      });
      for (const [network, social] of Object.entries(content.social ?? {})) {
        if (social.image && content.assets?.[social.image]?.kind !== 'image') {
          issue('E_ASSET_REFERENCE', `/social/${network}/image`, 'Social image must reference a declared image asset.');
        }
        const selected = assets.find(asset => asset.key === social.image && asset.kind === 'image');
        if (selected && !['image/jpeg', 'image/png', 'image/gif'].includes(imageMediaType(selected.href))) report.warnings.push({
          code: 'W_SOCIAL_IMAGE_FORMAT', file: page.sources.content[code], field: `/social/${network}/image`,
          reason: 'Social image format needs target-platform review. A dedicated JPEG/PNG (or suitable GIF) is a conservative choice; WebP may still be appropriate for browser images. Verify actual MIME, dimensions and size on hosting.',
          page: page.key, locale: code,
        });
      }
      for (const asset of assets) {
        if (!asset.path) continue;
        if (targets.has(asset.path) && targets.get(asset.path) !== asset.kind) {
          issue('E_ASSET_REFERENCE', '/assets', 'A public asset path has conflicting declared kinds.');
        } else targets.set(asset.path, asset.kind);
      }
      const markdownIssue = (errorCode, field, reason, extra = {}) => report.diagnostics.push({
        code: errorCode, file: page.sources.markdown[code], field, reason, page: page.key, locale: code, ...extra,
      });
      const companion = parseCompanion(page.markdown[code], {
        ...content, language: code, canonicalUrl: page.routes[code].canonicalUrl,
      }, markdownIssue);
      prepared.companions.set(`${page.key}:${code}`, companion);
      companions.push({ companion, route: page.routes[code], issue: markdownIssue });
    }
  }
  for (const { companion, route, issue } of companions) {
    let backlink = false;
    for (const [index, link] of companion.links.entries()) {
      const field = `/body/links/${index}`;
      const resolved = resolveLink(link.url, route.markdownUrl, link.image, issue, field);
      if (!resolved?.url) continue;
      if (resolved.url.origin !== project.config.origin) continue;
      if (isOutsideMountLink(project.config, link.url, resolved.url, link.image)) continue;
      if (!targets.has(resolved.target) || (link.image && targets.get(resolved.target) !== 'image')) {
        issue('E_LINK_TARGET', field, 'Local links must resolve; image links must target declared image assets.', { line: link.line });
      }
      if (link.backlink && `${resolved.url.origin}${resolved.url.pathname}` === route.canonicalUrl && !resolved.url.search) backlink = true;
    }
    if (!backlink) issue('E_MARKDOWN_BACKLINK', '/body', 'A link to this page canonical HTML URL is required.');
  }
  for (const { link, base, field, issue } of contentLinks) {
    const resolved = resolveLink(link.href, base, false, issue, field);
    if (resolved?.url?.origin === project.config.origin && !targets.has(resolved.target)
      && !isOutsideMountLink(project.config, link.href, resolved.url)) {
      issue('E_LINK_TARGET', field, 'Same-site link must target a planned page, guide, or declared asset.');
    }
  }
  report.valid = report.diagnostics.length === 0;
  prepared.renderReady = captureAssets && captureSystemTemplates && report.valid;
  return prepared;
}

export async function validateProject(websiteRoot, options = {}) {
  return (await prepareProject(websiteRoot, options)).report;
}
