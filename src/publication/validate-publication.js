import { Buffer } from 'node:buffer';
import { TextDecoder } from 'node:util';
import { DOMParser } from '@xmldom/xmldom';
import { parse } from 'parse5';
import { publicPath, publicUrl, isOutsideMountLink } from '../project/public-urls.js';
import { discoveryExports, publicationInventory, SITEMAP_NS, XHTML_NS } from './discovery-exports.js';
import { markdownDocument } from './markdown-document.js';

const attr = (node, name) => node.attrs?.find((item) => item.name === name)?.value;
const tokens = (value) => (value ?? '').toLowerCase().split(/\s+/);
function activeNodes(root) {
  const result = [];
  function visit(node) {
    result.push(node);
    for (const child of node.childNodes ?? []) visit(child);
  }
  visit(root);
  return result;
}
function htmlDocument(text) {
  const nodes = activeNodes(parse(text));
  const ids = [];
  const links = [];
  const unsupported = [];
  for (const node of nodes) {
    if (node.tagName === 'base') unsupported.push('base');
    const elementIds = new Set();
    for (const item of node.attrs ?? []) {
      if (item.name === 'id' || (node.tagName === 'a' && item.name === 'name')) elementIds.add(item.value);
      if (['srcset', 'imagesrcset', 'ping', 'srcdoc'].includes(item.name)) unsupported.push(item.name);
      if (['href', 'src', 'poster', 'action', 'formaction', 'data'].includes(item.name)) links.push({
        url: item.value, image: ['img', 'image'].includes(node.tagName) || item.name === 'poster',
        navigation: ['a', 'area'].includes(node.tagName) && item.name === 'href',
        xDefault: node.tagName === 'link' && attr(node, 'hreflang') === 'x-default',
      });
    }
    ids.push(...elementIds);
    if (node.tagName === 'meta' && attr(node, 'http-equiv')?.toLowerCase() === 'refresh') unsupported.push('meta refresh');
    if (node.tagName === 'meta' && ['og:image', 'og:url'].includes(attr(node, 'property'))
      || node.tagName === 'meta' && attr(node, 'name') === 'twitter:image') {
      links.push({ url: attr(node, 'content'), image: attr(node, 'property') !== 'og:url' });
    }
  }
  return { nodes, ids, links, unsupported };
}

function sitemapChecks(text, records, issue) {
  try {
    if (/<!DOCTYPE|<!ENTITY/i.test(text)) throw new Error('unsupported declarations');
    const doc = new DOMParser({ onError: () => { throw new Error('invalid XML'); } }).parseFromString(text, 'application/xml');
    if (doc.documentElement.localName !== 'urlset' || doc.documentElement.namespaceURI !== SITEMAP_NS) throw new Error('invalid root');
    const entries = Array.from(doc.documentElement.childNodes).filter((node) => node.nodeType === 1);
    if (entries.length !== records.length) throw new Error('wrong coverage');
    for (const [index, record] of records.entries()) {
      const entry = entries[index];
      const children = Array.from(entry.childNodes).filter((node) => node.nodeType === 1);
      const elements = (name) => children.filter((node) => node.localName === name && node.namespaceURI === SITEMAP_NS);
      if (entry.localName !== 'url' || entry.namespaceURI !== SITEMAP_NS
        || elements('loc').length !== 1 || elements('loc')[0].textContent !== record.canonicalUrl
        || elements('lastmod').length !== 1 || elements('lastmod')[0].textContent !== record.updatedAt) throw new Error('wrong entry');
      const links = children.filter((node) => node.localName === 'link' && node.namespaceURI === XHTML_NS);
      const expected = [...record.alternates, { hreflang: 'x-default', href: record.xDefaultUrl }];
      if (links.length !== expected.length || children.length !== expected.length + 2) throw new Error('wrong alternates');
      for (const [offset, target] of expected.entries()) {
        if (links[offset].getAttribute('rel') !== 'alternate' || links[offset].getAttribute('hreflang') !== target.hreflang
          || links[offset].getAttribute('href') !== target.href) throw new Error('wrong alternate');
      }
    }
    if (records.length > 50000 || Buffer.byteLength(text) > 50 * 1024 * 1024) throw new Error('sitemap limit');
  } catch {
    issue('E_OUTPUT_SITEMAP', 'sitemap.xml', '', 'Sitemap XML must contain exactly the planned canonical pages, dates, and reciprocal alternates.');
  }
}

function metadataChecks(document, record, project, issue) {
  const head = document.nodes.filter((node) => node.parentNode?.tagName === 'head');
  const links = head.filter((node) => node.tagName === 'link');
  const canonical = links.filter((node) => tokens(attr(node, 'rel')).includes('canonical'));
  const alternate = links.filter((node) => tokens(attr(node, 'rel')).includes('alternate') && attr(node, 'hreflang'));
  const expected = [...record.alternates, { hreflang: 'x-default', href: record.xDefaultUrl }];
  const markdown = links.filter((node) => attr(node, 'type')?.toLowerCase() === 'text/markdown');
  const scripts = document.nodes.filter((node) => node.tagName === 'script' && attr(node, 'type')?.toLowerCase() === 'application/ld+json');
  const titles = document.nodes.filter((node) => node.tagName === 'title');
  const descriptions = document.nodes.filter((node) => node.tagName === 'meta' && attr(node, 'name')?.toLowerCase() === 'description');
  const pageContent = project.pages.find((page) => page.key === record.page).content[record.locale];
  const titleText = titles[0]?.childNodes.map((node) => node.value ?? '').join('').replace(/\s+/g, ' ').trim();
  const html = document.nodes.find((node) => node.tagName === 'html');
  const direction = project.languages.locales.find((locale) => locale.code === record.locale).direction;
  let valid = canonical.length === 1 && attr(canonical[0], 'href') === record.canonicalUrl
    && alternate.length === expected.length && expected.every((item) => alternate.filter((node) =>
      attr(node, 'hreflang') === item.hreflang && attr(node, 'href') === item.href).length === 1)
    && markdown.length === 1 && tokens(attr(markdown[0], 'rel')).includes('alternate') && attr(markdown[0], 'href') === record.markdownPath
    && titles.length === 1 && titles[0].parentNode?.tagName === 'head'
    && titleText === (pageContent.meta?.title ?? pageContent.title).replace(/\s+/g, ' ').trim()
    && descriptions.length === 1 && descriptions[0].parentNode?.tagName === 'head'
    && attr(descriptions[0], 'content') === pageContent.description.replace(/\r\n?/g, '\n')
    && attr(html, 'lang') === record.locale && attr(html, 'dir') === direction;
  try {
    if (scripts.length !== 1 || scripts[0].parentNode?.tagName !== 'head') throw new Error('missing graph');
    const graph = JSON.parse(scripts[0].childNodes.map((node) => node.value ?? '').join(''));
    const page = graph['@graph']?.find((node) => node['@type'] === 'WebPage');
    if (graph['@context'] !== 'https://schema.org' || page?.url !== record.canonicalUrl || page?.inLanguage !== record.locale) valid = false;
  } catch { valid = false; }
  if (!valid) issue('E_OUTPUT_METADATA', record.htmlOutput, '', 'Rendered canonical, language alternates, Markdown alternate, or JSON-LD disagree with the publication inventory.');
}

export function validatePublication(prepared, artifact) {
  const { project } = prepared;
  const records = publicationInventory(prepared);
  const report = { schemaVersion: 1, valid: false, stage: 'output', rendered: true,
    pageCount: project.pages.length, localeCount: project.languages.locales.length,
    diagnostics: [], warnings: [...(artifact.warnings ?? [])], reviewStatus: 'not-assessed',
    deferred: ['external-link-availability', 'css-js-resource-graphs', 'media-decoding', 'semantic-editorial-review', 'publishing'] };
  const issue = (code, file, field, reason) => {
    const record = records.find((item) => item.htmlOutput === file || item.markdownOutput === file);
    report.diagnostics.push({ code, file, field, reason,
      ...(record ? { page: record.page, locale: record.locale } : {}) });
  };
  const exports = discoveryExports(prepared, records);
  const expected = new Map(records.map((record) => [record.htmlOutput, 'html']));
  for (const file of exports.files) expected.set(file.path, file.kind);
  const files = new Map();
  const documents = new Map();
  const targets = new Map();
  const graph = new Map();
  for (const file of artifact.files) {
    if (!expected.has(file.path) || files.has(file.path) || expected.get(file.path) !== file.kind || !Buffer.isBuffer(file.bytes)) {
      issue('E_OUTPUT_INVENTORY', file.path ?? '<output>', '', 'Unexpected, duplicate, or invalid publication file.');
      continue;
    }
    files.set(file.path, file);
    let text;
    try { text = new TextDecoder('utf-8', { fatal: true }).decode(file.bytes); }
    catch { issue('E_OUTPUT_ENCODING', file.path, '', 'Generated text must be valid UTF-8.'); continue; }
    let document;
    if (file.kind === 'html') document = htmlDocument(text);
    if (file.kind === 'markdown') {
      const record = records.find((item) => item.markdownOutput === file.path);
      const original = project.pages.find((page) => page.key === record.page).markdown[record.locale];
      if (!file.bytes.equals(original)) issue('E_OUTPUT_COMPANION', file.path, '', 'Standalone Markdown must be byte-identical to its captured source.');
      document = markdownDocument(prepared.companions.get(`${record.page}:${record.locale}`).body);
    }
    if (['llms', 'llms-full'].includes(file.kind)) document = markdownDocument(text);
    targets.set(publicPath(project.config, file.path), { kind: file.kind, path: file.path, document });
    if (document) {
      documents.set(file.path, document);
      const ids = new Set();
      for (const id of document.ids) {
        if (ids.has(id)) issue('E_OUTPUT_ID', file.path, '/ids', 'Duplicate fragment identifiers are ambiguous.');
        ids.add(id);
      }
      document.idSet = ids;
      if (document.unsupported.length) issue('E_OUTPUT_LINK_SYNTAX', file.path, '', 'Unsupported base, refresh, or multi-URL/embedded link construct.');
    }
  }
  for (const [path] of expected) if (!files.has(path)) issue('E_OUTPUT_INVENTORY', path, '', 'Required publication file is missing.');
  for (const record of records) {
    const target = targets.get(publicPath(project.config, record.htmlOutput));
    if (target) {
      targets.set(new URL(record.canonicalUrl).pathname, target);
      graph.set(record.htmlOutput, new Set());
      if (target.document) metadataChecks(target.document, record, project, issue);
    }
  }
  const captures = [...prepared.pageAssets.values(), ...prepared.resources.values()].flat();
  const seenAssets = new Set();
  for (const asset of artifact.assets) {
    if (asset.ownership === 'external') continue;
    const source = captures.find((item) => item.output === asset.path);
    if (!source || seenAssets.has(asset.path) || source.kind !== asset.kind || source.ownership !== asset.ownership
      || (asset.ownership === 'copy' && (!Buffer.isBuffer(asset.bytes) || !source.bytes.equals(asset.bytes)))) {
      issue('E_OUTPUT_ASSET', asset.path ?? '<assets>', '', 'Asset plan must match captured sources, kinds, and ownership.');
      continue;
    }
    seenAssets.add(asset.path);
    targets.set(publicPath(project.config, asset.path), { kind: asset.kind, path: asset.path });
  }
  for (const source of captures) if (source.output && !seenAssets.has(source.output)) issue('E_OUTPUT_ASSET', source.output, '', 'Declared local asset is missing from the plan.');
  for (const [file, document] of documents) {
    for (const [index, link] of document.links.entries()) {
      const field = `/links/${index}`;
      const value = link.url;
      try {
        if (!value || /[\u0000-\u0020\\]/.test(value) || value.startsWith('//')) throw new Error('unsafe URL');
        if (!link.image && /^(mailto|tel):[^\s]+$/i.test(value)) continue;
        if (!value.startsWith('/') && !value.startsWith('#') && !/^https?:\/\//i.test(value)) throw new Error('relative URL');
        const url = new URL(value, publicUrl(project.config, file));
        if (!['http:', 'https:'].includes(url.protocol) || url.username || url.password) throw new Error('unsafe URL');
        if (url.origin !== project.config.origin) continue;
        if (link.xDefault && value === project.config.homepageXDefaultUrl) continue;
        const targetPath = decodeURIComponent(url.pathname);
        if (/[\u0000-\u001f\\]/.test(targetPath)) throw new Error('invalid path');
        if (isOutsideMountLink(project.config, value, url, link.image)) continue;
        const target = targets.get(targetPath);
        if (!target || (link.image && target.kind !== 'image')) {
          issue('E_OUTPUT_LINK', file, field, 'Local link must target a planned file; images must target declared image assets.');
          continue;
        }
        if (url.hash && !target.document?.idSet.has(decodeURIComponent(url.hash.slice(1)))) {
          issue('E_OUTPUT_FRAGMENT', file, field, 'Fragment must identify a known HTML/Markdown anchor; opaque asset fragments are not supported.');
        }
        if (link.navigation && graph.has(file) && graph.has(target.path)) graph.get(file).add(target.path);
      } catch {
        issue('E_OUTPUT_URL', file, field, 'URL is invalid, relative, or uses an unsafe scheme or credentials.');
      }
    }
  }
  for (const { code } of project.languages.locales) {
    const localePages = new Set(records.filter((item) => item.locale === code).map((item) => item.htmlOutput));
    const home = records.find((item) => item.page === 'index' && item.locale === code).htmlOutput;
    const visited = new Set();
    const pending = [home];
    while (pending.length) {
      const current = pending.pop();
      if (visited.has(current)) continue;
      visited.add(current);
      for (const target of graph.get(current) ?? []) if (localePages.has(target)) pending.push(target);
    }
    for (const record of records.filter((item) => item.locale === code)) {
      if (!visited.has(record.htmlOutput)) issue('E_OUTPUT_REACHABILITY', record.htmlOutput, '', 'Page must be reachable by HTML navigation from its locale homepage.');
    }
  }
  const sitemap = files.get('sitemap.xml');
  if (sitemap) sitemapChecks(sitemap.bytes.toString('utf8'), records, issue);
  for (const expectedFile of exports.files.filter((file) => file.kind !== 'markdown')) {
    const actual = files.get(expectedFile.path);
    if (actual && !actual.bytes.equals(expectedFile.bytes)) issue('E_DISCOVERY_COVERAGE', actual.path, '', 'Discovery export must match the complete resolved inventory and full captured companion content.');
  }
  report.valid = report.diagnostics.length === 0;
  return report;
}
