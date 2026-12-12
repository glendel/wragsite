import { Buffer } from 'node:buffer';
import { DOMImplementation, XMLSerializer } from '@xmldom/xmldom';
import { inspectPage } from '../project/open-project.js';
import { fail } from '../project/diagnostics.js';
import { publicPath, publicUrl } from '../project/public-urls.js';
import { aggregateBody } from './markdown-document.js';

export const SITEMAP_NS = 'http://www.sitemaps.org/schemas/sitemap/0.9';
export const XHTML_NS = 'http://www.w3.org/1999/xhtml';
export const markdownText = (value) => value.replace(/\s+/g, ' ').replace(/&/g, '&amp;')
  .replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/[\\`*{}[\]()#+.!_|-]/g, '\\$&');

export function publicationInventory(prepared) {
  if (!prepared.renderReady) fail('E_RENDER_PREPARATION', '<prepared>', '', 'A render-ready snapshot is required.');
  const { project } = prepared;
  return project.languages.locales.flatMap(({ code }) => project.pages.map((page, index) => {
    const view = inspectPage(project, page.key, code);
    return {
      page: page.key, locale: code, ...page.routes[code],
      title: page.content[code].title, description: page.content[code].description,
      updatedAt: page.content[code].updatedAt, alternates: view.derived.alternates,
      xDefaultUrl: view.derived.xDefaultUrl, anchor: `wragsite:page:${code.toLowerCase()}:${index + 1}`,
    };
  }));
}

function sitemap(records) {
  const document = new DOMImplementation().createDocument(SITEMAP_NS, 'urlset', null);
  const root = document.documentElement;
  root.setAttribute('xmlns:xhtml', XHTML_NS);
  for (const record of records) {
    const entry = document.createElementNS(SITEMAP_NS, 'url');
    for (const [name, value] of [['loc', record.canonicalUrl], ['lastmod', record.updatedAt]]) {
      const node = document.createElementNS(SITEMAP_NS, name);
      node.appendChild(document.createTextNode(value));
      entry.appendChild(node);
    }
    for (const item of [...record.alternates, { hreflang: 'x-default', href: record.xDefaultUrl }]) {
      const node = document.createElementNS(XHTML_NS, 'xhtml:link');
      node.setAttribute('rel', 'alternate');
      node.setAttribute('hreflang', item.hreflang);
      node.setAttribute('href', item.href);
      entry.appendChild(node);
    }
    root.appendChild(entry);
  }
  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n${new XMLSerializer().serializeToString(document)}\n`;
  if (records.length > 50000 || Buffer.byteLength(xml) > 50 * 1024 * 1024) {
    fail('E_SITEMAP_LIMIT', 'sitemap.xml', '', 'Sitemap splitting is required; single-file limits must not be exceeded.');
  }
  return xml;
}

export function discoveryExports(prepared, records = publicationInventory(prepared)) {
  const { project } = prepared;
  const url = (relative) => publicUrl(project.config, relative);
  const name = markdownText(project.config.site.name);
  const summary = markdownText(project.shared[project.languages.defaultLocale].summary);
  const compact = [`# ${name}`, '', `> ${summary}`, '', '## Resources', '',
    `- [Full content](${url('llms-full.txt')})`, `- [Sitemap](${url('sitemap.xml')})`];
  if (project.config.site.repositoryUrl) compact.push(`- [Repository](${project.config.site.repositoryUrl})`);
  const full = [`# ${name}`, '', `> ${summary}`, '', `[Content index](${url('llms.txt')})`, '', '## Contents', ''];
  for (const record of records) full.push(`- [${markdownText(record.title)} (${record.locale})](#${record.anchor})`);
  const files = [];
  for (const { code } of project.languages.locales) {
    compact.push('', `## ${markdownText(project.shared[code].languageName ?? code)} (${code})`, '');
    for (const record of records.filter((item) => item.locale === code)) {
      const page = project.pages.find((item) => item.key === record.page);
      const companion = prepared.companions.get(`${record.page}:${code}`);
      if (!companion) fail('E_RENDER_PREPARATION', '<prepared>', '', 'Captured parsed companions are required.');
      compact.push(`- [${markdownText(record.title)}](${record.markdownUrl}): ${markdownText(record.description)}`,
        `- [${markdownText(record.title)} (HTML)](${record.canonicalUrl})`);
      files.push({ page: record.page, locale: code, kind: 'markdown', path: record.markdownOutput,
        bytes: Buffer.from(page.markdown[code]) });
      const metadata = { page: record.page, language: code, title: record.title,
        description: record.description, canonical: record.canonicalUrl, markdown: record.markdownUrl,
        updatedAt: record.updatedAt };
      full.push('', '---', '', `<a id="${record.anchor}"></a>`, '', `## ${markdownText(record.title)} (${code})`, '',
        `[HTML](${record.canonicalUrl}) | [Markdown](${record.markdownUrl})`, '',
        'Metadata:', '', '```json', JSON.stringify(metadata, null, 2), '```', '',
        `<!-- BEGIN ${record.anchor} -->`, aggregateBody(companion.body, record.markdownUrl, `wragsite:body:${code.toLowerCase()}:${records.indexOf(record) + 1}`), `<!-- END ${record.anchor} -->`);
    }
  }
  const output = (kind, file, value) => files.push({ kind, path: file, bytes: Buffer.from(`${value.replace(/\r\n?/g, '\n').trimEnd()}\n`, 'utf8') });
  output('sitemap', 'sitemap.xml', sitemap(records));
  output('robots', 'robots.txt', `User-agent: *\n${project.config.crawl === 'disallow' ? 'Disallow' : 'Allow'}: ${publicPath(project.config)}\nSitemap: ${url('sitemap.xml')}`);
  output('llms', 'llms.txt', compact.join('\n'));
  output('llms-full', 'llms-full.txt', full.join('\n'));
  const fullFile = files.find((file) => file.kind === 'llms-full');
  const warnings = [];
  if (publicPath(project.config) !== '/') warnings.push({
    code: 'W_SUBDIRECTORY_ROBOTS', file: 'robots.txt', field: '',
    reason: 'Only the host-root robots.txt is authoritative. Ask the host owner to merge scoped policy and the sitemap reference; do not overwrite other websites rules.',
  });
  if (fullFile.bytes.length > (project.config.budgets?.llmsFullBytes ?? 1024 * 1024)) warnings.push({
    code: 'W_LLMS_FULL_SIZE', file: 'llms-full.txt', field: '', reason: 'Full guide exceeds its advisory byte budget; no content was truncated.',
  });
  return { files, warnings };
}
