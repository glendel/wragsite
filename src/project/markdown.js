import { parseFragment } from 'parse5';
import remarkFrontmatter from 'remark-frontmatter';
import remarkParse from 'remark-parse';
import { unified } from 'unified';
import { parseDocument } from 'yaml';
import { TextDecoder } from 'node:util';

const parser = unified().use(remarkParse).use(remarkFrontmatter, ['yaml']);

function visit(node, callback) {
  callback(node);
  for (const child of node.children ?? node.childNodes ?? []) visit(child, callback);
  if (node.content) visit(node.content, callback);
}

function textOf(node) {
  if (node.type === 'text' || node.type === 'inlineCode') return node.value;
  return (node.children ?? []).map(textOf).join('');
}

function proseOf(node) {
  if (['link', 'linkReference', 'image', 'imageReference', 'html'].includes(node.type)) return '';
  return node.type === 'text' ? node.value : (node.children ?? []).map(proseOf).join('');
}

export function parseCompanion(bytes, content, issue) {
  const text = new TextDecoder('utf-8', { fatal: true }).decode(bytes);
  const tree = parser.parse(text);
  const frontmatter = tree.children[0];
  let metadata = {};
  let body = tree.children;
  let bodyText = text;
  if (frontmatter?.type !== 'yaml' || frontmatter.position.start.offset !== 0) {
    issue('E_FRONTMATTER', '/frontmatter', 'A YAML frontmatter block is required at the start.');
  } else {
    body = tree.children.slice(1);
    bodyText = text.slice(frontmatter.position.end.offset).replace(/^\r?\n/, '');
    try {
      const document = parseDocument(frontmatter.value, { uniqueKeys: true, schema: 'core' });
      if (document.errors.length || document.warnings.length) throw new Error('invalid YAML');
      metadata = document.toJS({ maxAliasCount: 0 });
      if (!metadata || typeof metadata !== 'object' || Array.isArray(metadata)) throw new Error('metadata must be a mapping');
      if (Object.keys(metadata).some((key) => !['title', 'description', 'language', 'canonical'].includes(key))) {
        throw new Error('unsupported metadata');
      }
    } catch {
      issue('E_FRONTMATTER', '/frontmatter', 'Frontmatter must be a valid mapping with supported keys, unique entries, and no aliases or custom tags.');
      metadata = {};
    }
    for (const key of ['title', 'description', 'language']) {
      const expected = key === 'language' ? content.language : content[key];
      if (typeof metadata[key] !== 'string' || metadata[key] !== expected) {
        issue('E_MARKDOWN_IDENTITY', `/frontmatter/${key}`, 'Frontmatter must match the page identity.');
      }
    }
    if (metadata.canonical !== undefined && metadata.canonical !== content.canonicalUrl) {
      issue('E_MARKDOWN_IDENTITY', '/frontmatter/canonical', 'Authored canonical must match the resolved HTML canonical URL.');
    }
  }
  const headings = body.filter((node) => node.type === 'heading' && node.depth === 1);
  if (headings.length !== 1 || textOf(headings[0]) !== content.title) {
    issue('E_MARKDOWN_HEADING', '/body', 'Exactly one top-level H1 matching the page title is required.');
  }
  let prose = false;
  const definitions = new Map();
  for (const node of body) {
    visit(node, (item) => {
      if (item.type === 'paragraph' && proseOf(item).trim()) prose = true;
      if (item.type === 'definition' && !definitions.has(item.identifier)) definitions.set(item.identifier, item.url);
    });
  }
  if (!prose) issue('E_MARKDOWN_BODY', '/body', 'Body prose beyond the title and links is required.');

  const links = [];
  for (const node of body) {
    visit(node, (item) => {
      if (['link', 'image', 'linkReference', 'imageReference'].includes(item.type)) {
        const url = item.url ?? definitions.get(item.identifier);
        if (url !== undefined) links.push({ url, image: item.type.startsWith('image'),
          backlink: item.type === 'link' || item.type === 'linkReference', line: item.position?.start.line });
      }
      if (item.type === 'html') {
        visit(parseFragment(item.value), (element) => {
          if (element.tagName === 'base' || element.attrs?.some((attr) => ['srcset', 'imagesrcset', 'ping', 'srcdoc'].includes(attr.name))) {
            issue('E_LINK_SYNTAX', '/body', 'HTML base/srcset/ping/srcdoc constructs are not supported by source validation.');
          }
          for (const attr of element.attrs ?? []) {
            if (['href', 'src', 'poster', 'action', 'formaction', 'data'].includes(attr.name)) {
              links.push({ url: attr.value,
                image: element.tagName === 'img' || element.tagName === 'image' || attr.name === 'poster',
                backlink: ['a', 'area'].includes(element.tagName) && attr.name === 'href',
                line: item.position?.start.line });
            }
          }
        });
      }
    });
  }
  return { metadata, body: bodyText, links };
}
