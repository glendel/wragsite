import { parseFragment } from 'parse5';
import GithubSlugger from 'github-slugger';
import remarkParse from 'remark-parse';
import remarkStringify from 'remark-stringify';
import { unified } from 'unified';
import { escapeHtml } from '../render/template.js';

const processor = unified().use(remarkParse).use(remarkStringify);
export function visitMarkdown(node, callback) {
  callback(node);
  for (const child of node.children ?? []) visitMarkdown(child, callback);
}
function visitHtml(node, callback) {
  callback(node);
  for (const child of node.childNodes ?? []) visitHtml(child, callback);
}
function textOf(node) {
  if (['text', 'inlineCode', 'image'].includes(node.type)) return node.value ?? node.alt ?? '';
  return (node.children ?? []).map(textOf).join('');
}

export function markdownDocument(body) {
  const tree = processor.parse(body);
  const slugger = new GithubSlugger();
  const ids = [];
  const links = [];
  const definitions = new Map();
  const unsupported = [];
  visitMarkdown(tree, (node) => {
    if (node.type === 'definition' && !definitions.has(node.identifier)) definitions.set(node.identifier, node.url);
  });
  visitMarkdown(tree, (node) => {
    if (node.type === 'heading') ids.push(slugger.slug(textOf(node)));
    if (['link', 'image', 'linkReference', 'imageReference'].includes(node.type)) {
      const url = node.url ?? definitions.get(node.identifier);
      if (url !== undefined) links.push({ url, image: node.type.startsWith('image'), navigation: !node.type.startsWith('image') });
    }
    if (node.type === 'html') {
      visitHtml(parseFragment(node.value), (element) => {
        if (element.tagName === 'base') unsupported.push('base');
        const elementIds = new Set();
        for (const attr of element.attrs ?? []) {
          if (attr.name === 'id' || (element.tagName === 'a' && attr.name === 'name')) elementIds.add(attr.value);
          if (['srcset', 'imagesrcset', 'ping', 'srcdoc'].includes(attr.name)) unsupported.push(attr.name);
          if (['href', 'src', 'poster', 'action', 'formaction', 'data'].includes(attr.name)) links.push({
            url: attr.value, image: element.tagName === 'img' || attr.name === 'poster',
            navigation: ['a', 'area'].includes(element.tagName) && attr.name === 'href',
          });
        }
        ids.push(...elementIds);
      });
    }
  });
  return { ids, links, unsupported };
}

// A fragment-only link changes meaning when its body moves to the root guide.
export function aggregateBody(body, markdownUrl, namespace = 'body') {
  const tree = processor.parse(body);
  const definitions = new Map();
  visitMarkdown(tree, (node) => {
    if (node.type === 'definition' && !definitions.has(node.identifier)) definitions.set(node.identifier, node);
  });
  visitMarkdown(tree, (node) => {
    if (['linkReference', 'imageReference'].includes(node.type)) {
      const definition = definitions.get(node.identifier);
      if (definition) {
        node.type = node.type === 'linkReference' ? 'link' : 'image';
        node.url = definition.url;
        node.title = definition.title;
        delete node.identifier;
        delete node.referenceType;
        delete node.label;
      }
    }
    if (['link', 'image', 'definition'].includes(node.type) && node.url.startsWith('#')) {
      node.url = `${markdownUrl}${node.url}`;
    }
    if (node.type === 'html') {
      const fragment = parseFragment(node.value, { sourceCodeLocationInfo: true });
      const edits = [];
      visitHtml(fragment, (element) => {
        for (const attr of element.attrs ?? []) {
          let value = attr.value;
          if (attr.name === 'id' || (element.tagName === 'a' && attr.name === 'name')) {
            value = `${namespace}:${value}`;
          }
          if (['href', 'src', 'poster', 'action', 'formaction', 'data'].includes(attr.name) && attr.value.startsWith('#')) {
            value = `${markdownUrl}${value}`;
          }
          const location = element.sourceCodeLocation?.attrs?.[attr.name];
          if (value !== attr.value && location) {
            edits.push({ ...location, text: `${attr.name}="${escapeHtml(value)}"` });
          }
        }
      });
      for (const edit of edits.sort((a, b) => b.startOffset - a.startOffset)) {
        node.value = node.value.slice(0, edit.startOffset) + edit.text + node.value.slice(edit.endOffset);
      }
    }
  });
  // Definitions are now inline, so independent companion scopes cannot collide.
  function removeDefinitions(node) {
    if (node.children) {
      node.children = node.children.filter((child) => child.type !== 'definition');
      for (const child of node.children) removeDefinitions(child);
    }
  }
  removeDefinitions(tree);
  return processor.stringify(tree);
}
