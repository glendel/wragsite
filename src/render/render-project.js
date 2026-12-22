import { Buffer } from 'node:buffer';
import { createHash } from 'node:crypto';
import { parse, serialize } from 'parse5';
import { fail, ProjectLoadError } from '../project/diagnostics.js';
import { inspectPage } from '../project/open-project.js';
import { prepareProject } from '../project/validate-project.js';
import { compareKeys } from '../project/discover-pages.js';
import { escapeHtml, htmlFragment, renderTemplate, visitHtml } from './template.js';
import { metadataFragment } from './metadata.js';
import { inlineHtml } from './inline.js';

const escape = escapeHtml;
const raw = htmlFragment;
const unwrap = (value) => value.value;
const attribute = (node, name) => node.attrs?.find((item) => item.name === name)?.value;
function textOf(node) {
  return node.nodeName === '#text' ? node.value : (node.childNodes ?? []).map(textOf).join('');
}
function normalized(value) {
  return value.replace(/\s+/g, ' ').trim();
}

function slot(source, name, file, code = 'E_TEMPLATE_REQUIRED') {
  const count = [...source.matchAll(/{{\s*([^}]+?)\s*}}/g)].filter((match) => match[1].trim() === name).length;
  if (count !== 1) fail(code, file, '', `Template requires exactly one ${name} placeholder.`);
}

function paragraphSlots(source, length, file) {
  const names = [...source.matchAll(/{{\s*([^}]+?)\s*}}/g)].map((match) => match[1].trim());
  const aggregate = names.filter((name) => name === 'rendered.paragraphs').length;
  const indexed = names.filter((name) => /^rendered\.(?:inlineParagraphsByIndex|paragraphsByIndex)\./.test(name));
  if (aggregate === 1 && !indexed.length) return;
  if (aggregate || indexed.length !== length || Array.from({ length }, (_, index) => index).some((index) =>
    indexed.filter((name) => name === `rendered.paragraphsByIndex.${index}` || name === `rendered.inlineParagraphsByIndex.${index}`).length !== 1)) {
    fail('E_TEMPLATE_REQUIRED', file, '', 'Render paragraphs once as an aggregate, or each index exactly once using wrapped or inline fragments.');
  }
}

function itemActionSlots(source, item, file) {
  const names = [...source.matchAll(/{{\s*([^}]+?)\s*}}/g)].map(match => match[1].trim());
  if (!names.some(name => name.startsWith('itemAction.'))) return false;
  if (!item.action || item.actions?.length || names.includes('rendered.actions')) {
    fail('E_TEMPLATE_REQUIRED', file, '', 'Single-action composition requires one action and cannot mix aggregate or multiple actions.');
  }
  for (const field of ['href', 'label', ...['eyebrow', 'description', 'helper'].filter(key => item.action[key])]) {
    slot(source, `itemAction.${field}`, file);
  }
  return true;
}

function link(href, label, extra = '') {
  return `<a href="${escape(href)}"${extra}>${escape(label)}</a>`;
}
function listLinks(links) {
  return `<ul>${links.map((item) => `<li><a href="${escape(item.href)}">${linkCopy(item)}</a></li>`).join('')}</ul>`;
}
function linkCopy(item) {
  return (item.eyebrow ? `<span class="link-eyebrow">${escape(item.eyebrow)}</span>` : '')
    + escape(item.label ?? item.title)
    + ['description', 'helper'].map((key) => item[key] ? `<span class="link-${key}">${escape(item[key])}</span>` : '').join('');
}
function relationshipLinks(label, links) {
  return raw(links.length ? `<section><h2>${escape(label)}</h2>${listLinks(links)}</section>` : '');
}

function assetPlan(prepared) {
  const unique = new Map();
  const all = [...prepared.resources.values()].flat().concat([...prepared.pageAssets.values()].flat());
  for (const asset of all) {
    const key = asset.output?.toLowerCase() ?? `external:${asset.href}`;
    const digest = asset.bytes ? createHash('sha256').update(asset.bytes).digest('hex') : undefined;
    if (asset.output && [...unique.entries()].some(([other, value]) => value.path
      && (key.startsWith(`${other}/`) || other.startsWith(`${key}/`)))) {
      fail('E_ASSET_COLLISION', asset.source ?? '<assets>', '', 'Planned assets have a file/directory prefix conflict.');
    }
    const prior = unique.get(key);
    if (prior) {
      if (prior.path !== asset.output || prior.ownership !== asset.ownership || prior.kind !== asset.kind
        || prior.sha256 !== digest) fail('E_ASSET_COLLISION', asset.source ?? '<assets>', '', 'Asset references disagree on output identity, ownership, or bytes.');
      if (asset.role && !prior.roles.includes(asset.role)) prior.roles.push(asset.role);
      continue;
    }
    if (asset.ownership !== 'external' && !asset.bytes) fail('E_RENDER_PREPARATION', asset.source, '', 'Rendering needs captured local asset bytes.');
    unique.set(key, {
      path: asset.output, url: asset.href, ownership: asset.ownership, kind: asset.kind,
      source: asset.source, sourceScope: asset.scope === 'external' ? 'external' : asset.scope === 'existing-public' ? 'dist' : 'website',
      roles: asset.role ? [asset.role] : [], byteLength: asset.bytes?.length, sha256: digest,
      ...(asset.ownership === 'copy' ? { bytes: Buffer.from(asset.bytes) } : {}),
    });
  }
  return [...unique.values()].sort((a, b) => compareKeys(a.url, b.url));
}

function assertDocument(html, page, locale, context, file) {
  const dom = parse(html);
  const nodes = [];
  visitHtml(dom, (node) => {
    let root = node;
    while (root.parentNode) root = root.parentNode;
    if (root === dom) nodes.push(node);
  });
  const select = (tag, condition = () => true) => nodes.filter((node) => node.tagName === tag && condition(node));
  const one = (tag, condition) => select(tag, condition).length === 1;
  const meta = (name) => select('meta', (node) => attribute(node, 'name')?.toLowerCase() === name);
  const inHead = (node) => node.parentNode?.tagName === 'head';
  const globalLandmark = (node) => {
    let ancestor = node.parentNode;
    while (ancestor) {
      if (['article', 'aside', 'main', 'nav', 'section', 'blockquote', 'figure'].includes(ancestor.tagName)) return false;
      ancestor = ancestor.parentNode;
    }
    return true;
  };
  const canonical = select('link', (node) => attribute(node, 'rel')?.toLowerCase().split(/\s+/).includes('canonical'));
  const heading = select('h1');
  const titles = select('title');
  const main = select('main');
  let headingParent = heading[0]?.parentNode;
  while (headingParent && headingParent !== main[0]) headingParent = headingParent.parentNode;
  const valid = nodes.some((node) => node.nodeName === '#documentType' && node.name === 'html')
    && one('html', (node) => attribute(node, 'lang') === locale && attribute(node, 'dir') === context.language.direction)
    && one('head') && one('body') && one('header', globalLandmark) && one('footer', globalLandmark)
    && main.length === 1 && attribute(main[0], 'id') === 'main' && headingParent === main[0]
    && heading.length === 1 && normalized(textOf(heading[0])) === normalized(page.content[locale].title)
    && titles.length === 1 && inHead(titles[0]) && normalized(textOf(titles[0])) === normalized(context.derived.metaTitle)
    && canonical.length === 1 && inHead(canonical[0]) && attribute(canonical[0], 'href') === context.derived.canonicalUrl
    && one('meta', (node) => inHead(node) && attribute(node, 'charset')?.toLowerCase() === 'utf-8')
    && meta('description').length === 1 && inHead(meta('description')[0]) && attribute(meta('description')[0], 'content') === page.content[locale].description
    && meta('viewport').length === 1 && inHead(meta('viewport')[0]) && meta('robots').length === 1 && inHead(meta('robots')[0])
    && select('a', (node) => attribute(node, 'href') === '#main' && normalized(textOf(node)) === normalized(context.site.content.labels.skipLink)).length > 0
    && one('link', (node) => inHead(node) && attribute(node, 'type')?.toLowerCase() === 'text/markdown' && attribute(node, 'href') === page.routes[locale].markdownPath)
    && one('script', (node) => inHead(node) && attribute(node, 'type')?.toLowerCase() === 'application/ld+json');
  if (!valid) fail('E_RENDER_DOCUMENT', file, '', 'Rendered page does not satisfy the mandatory document shell.', { page: page.key, locale });
  return `${serialize(dom).replace(/\r\n?/g, '\n')}\n`;
}

export function renderPreparedProject(prepared) {
  if (!prepared?.renderReady || !prepared.report.valid) {
    if (prepared?.report?.diagnostics.length) throw new ProjectLoadError(prepared.report.diagnostics);
    fail('E_RENDER_PREPARATION', '<prepared>', '', 'Use render-ready source preparation.');
  }
  const { project, templates } = prepared;
  const assets = assetPlan(prepared);
  const files = [];
  const template = (name, context) => {
    const source = templates.get(name);
    if (source === undefined) fail('E_TEMPLATE', name, '', 'Required captured template is missing.');
    return renderTemplate(source, context, name);
  };
  for (const page of project.pages) {
    for (const { code } of project.languages.locales) {
      const view = inspectPage(project, page.key, code);
      const labels = project.shared[code].labels;
      if (!labels) fail('E_RENDER_LABELS', project.sources.shared[code], '/labels', 'Localized rendering labels are required.', { locale: code });
      const pageAssets = prepared.pageAssets.get(`${page.key}:${code}`);
      const context = { ...view, rendered: {} };
      const rendered = context.rendered;
      let firstImage = true;
      const actionHref = (action) => action.href ?? (project.pages.find((entry) => entry.key === action.page).routes[code].path
        + (action.fragment ? `#${action.fragment}` : ''));
      const actionHtml = (action) => `<a href="${escape(actionHref(action))}">${linkCopy(action)}</a>`;
      const prose = (value) => inlineHtml(value, actionHtml);
      const paragraphs = (values) => raw(values.map((value) => `<p>${prose(value)}</p>`).join(''));
      rendered.body = paragraphs(page.content[code].body?.paragraphs ?? []);
      const imageHtml = (key) => {
        const asset = pageAssets.find((entry) => entry.key === key);
        if (!asset) return '';
        const html = `<img src="${escape(asset.href)}" alt="${escape(asset.definition.alt)}" width="${asset.definition.width}" height="${asset.definition.height}" loading="${firstImage ? 'eager' : 'lazy'}" decoding="async">`;
        firstImage = false;
        return html;
      };
      const sections = page.config.sectionOrder.map((key) => {
        const section = { title: '', paragraphs: [], items: [], actions: [], image: '', ...page.content[code].sections[key] };
        const source = `templates/sections/${key}.html`;
        if (section.paragraphs.length) paragraphSlots(templates.get(source), section.paragraphs.length, source);
        for (const field of ['items', 'actions', 'image']) {
          if (section[field].length) slot(templates.get(source), `rendered.${field}`, source);
        }
        const image = imageHtml(section.image);
        const itemHtml = (item) => {
          if (typeof item === 'string') return `<li>${escape(item)}</li>`;
          const heading = item.headingLink ? link(actionHref(item.headingLink), item.title) : escape(item.title);
          const fields = {
            image: imageHtml(item.image),
            heading: `<h3>${heading}</h3>`,
            description: `<p>${prose(item.description)}</p>`,
            eyebrow: item.eyebrow ? `<p class="item-eyebrow">${escape(item.eyebrow)}</p>` : '',
            helper: item.helper ? `<p class="item-helper">${escape(item.helper)}</p>` : '',
            metadata: item.metadata ? `<p class="item-metadata">${prose(item.metadata)}</p>` : '',
            examples: item.examples ? `<ul class="item-examples">${item.examples.map((value) => `<li>${prose(value)}</li>`).join('')}</ul>` : '',
            actions: [item.action, ...(item.actions ?? [])].filter(Boolean).map(actionHtml).join(''),
          };
          if (section.itemTemplate) {
            const file = `templates/items/${section.itemTemplate}.html`;
            const composedAction = itemActionSlots(templates.get(file), item, file);
            for (const [name, value] of Object.entries(fields)) {
              if (value && !(name === 'actions' && composedAction)) slot(templates.get(file), `rendered.${name}`, file);
            }
            const html = template(file, { ...context, section, item,
              ...(composedAction ? { itemAction: { ...item.action, href: actionHref(item.action) } } : {}),
              rendered: Object.fromEntries(Object.entries(fields).map(([name, value]) => [name, raw(value)])) });
            if (composedAction) {
              let count = 0;
              visitHtml(parse(html), node => { if (node.tagName === 'a' && attribute(node, 'href') === actionHref(item.action)) count++; });
              if (count !== 1) fail('E_TEMPLATE_REQUIRED', file, '', 'Single-action composition must produce exactly one anchor for its resolved destination.');
            }
            return html;
          }
          return `<li${item.id ? ` id="${escape(item.id)}"` : ''}>${fields.image}${fields.eyebrow}${fields.heading}${fields.description}${fields.helper}${fields.metadata}${fields.examples}${fields.actions}</li>`;
        };
        const itemContent = section.items.map(itemHtml).join('');
        const sectionContext = { ...context, section, rendered: {
          heading: raw(section.title ? `<h2>${escape(section.title)}</h2>` : ''),
          paragraphs: paragraphs(section.paragraphs),
          paragraphsByIndex: section.paragraphs.map((value) => raw(`<p>${prose(value)}</p>`)),
          inlineParagraphsByIndex: section.paragraphs.map((value) => raw(prose(value))),
          items: raw(section.items.length ? (section.itemTemplate ? itemContent : `<ul>${itemContent}</ul>`) : ''),
          actions: raw(section.actions.map(actionHtml).join('')),
          image: raw(image),
        } };
        return `<section id="${key}">${template(source, sectionContext)}</section>`;
      });
      rendered.sections = raw(sections.join('\n'));
      const pageTemplate = `templates/pages/${page.config.template}.html`;
      slot(templates.get(pageTemplate), page.config.sectionOrder.length ? 'rendered.sections' : 'rendered.body', pageTemplate);
      const pageHtml = template(pageTemplate, context);
      const crumbs = `<nav aria-label="${escape(labels.breadcrumbs)}"><ol>${view.derived.breadcrumbs.map((item) => `<li>${link(item.href, item.title)}</li>`).join('')}</ol></nav>`;
      rendered.page = raw(crumbs + pageHtml + unwrap(relationshipLinks(labels.related, view.derived.related))
        + unwrap(relationshipLinks(labels.children, view.derived.children)));
      rendered.navigation = raw(project.navigation[code].length
        ? `<nav aria-label="${escape(labels.navigation)}">${listLinks(project.navigation[code])}</nav>` : '');
      rendered.languages = raw(`<nav aria-label="${escape(labels.languages)}"><ul>${project.languages.locales.map(({ code: target }) =>
        `<li>${link(page.routes[target].path, project.shared[target].languageName ?? target,
          ` lang="${escape(target)}" hreflang="${escape(target)}"${target === code ? ' aria-current="page"' : ''}`)}</li>`).join('')}</ul></nav>`);
      rendered.footerLinks = raw(project.footerLinks[code].length ? listLinks(project.footerLinks[code]) : '');
      rendered.machineLinks = raw(`<ul><li>${link(view.derived.markdownPath, labels.markdown)}</li><li>${link(view.derived.llmsPath, labels.llms)}</li><li>${link(view.derived.llmsFullPath, labels.llmsFull)}</li></ul>`);
      rendered.copyright = raw(project.shared[code].footer?.copyright ? `<p>${escape(project.shared[code].footer.copyright)}</p>` : '');
      rendered.metadata = metadataFragment(project, page, code, view, pageAssets);
      rendered.resources = raw((prepared.resources.get(code) ?? []).map((asset) => asset.role === 'stylesheets'
        ? `<link rel="stylesheet" href="${escape(asset.href)}">`
        : `<script src="${escape(asset.href)}" defer></script>`).join('\n'));
      for (const [file, names] of [
        ['head', ['metadata', 'resources']], ['header', ['navigation', 'languages']],
        ['footer', ['footerLinks', 'machineLinks', 'copyright']],
      ]) {
        const source = `templates/system/${file}.html`;
        for (const name of names) slot(templates.get(source), `rendered.${name}`, source);
        rendered[file] = raw(template(source, context));
      }
      const document = 'templates/system/document.html';
      for (const name of ['head', 'header', 'page', 'footer']) slot(templates.get(document), `rendered.${name}`, document, 'E_RENDER_DOCUMENT');
      const html = assertDocument(template(document, context), page, code, context, document);
      files.push({ page: page.key, locale: code, kind: 'html', path: page.routes[code].htmlOutput,
        canonicalUrl: page.routes[code].canonicalUrl, bytes: Buffer.from(html, 'utf8') });
    }
  }
  return { schemaVersion: 1, stage: 'rendered', published: false, files, assets,
    warnings: [...prepared.report.warnings], sourceReport: prepared.report,
    deferred: ['discovery-exports', 'complete-rendered-link-validation', 'media-decoding', 'publishing', 'semantic-editorial-review'] };
}

export async function renderProject(websiteRoot, options = {}) {
  const prepared = await prepareProject(websiteRoot, options, { captureAssets: true, captureSystemTemplates: true });
  return renderPreparedProject(prepared);
}
