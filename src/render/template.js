import { parse } from 'parse5';
import { fail } from '../project/diagnostics.js';

const fragments = new WeakSet();
const rawText = new Set(['script', 'style', 'xmp', 'iframe', 'noembed', 'noframes', 'plaintext', 'noscript']);
const urlAttributes = new Set(['href', 'src', 'poster', 'action', 'formaction', 'data']);
const allowedAttributes = /^(id|class|title|alt|lang|dir|name|content|rel|type|width|height|loading|decoding|tabindex|role|href|src|poster|action|formaction|aria-[a-z-]+|data-[a-z-]+)$/;

export function visitHtml(node, callback) {
  callback(node);
  for (const child of node.childNodes ?? []) visitHtml(child, callback);
  if (node.content) visitHtml(node.content, callback);
}

export function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, (character) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  })[character]);
}

export function htmlFragment(value) {
  if (typeof value !== 'string') fail('E_TEMPLATE_RAW', '<fragment>', '', 'Trusted fragment builders require a string.');
  const fragment = Object.freeze({ value });
  fragments.add(fragment);
  return fragment;
}

export function jsonLdFragment(value) {
  const json = JSON.stringify(value).replace(/[<>&\u2028\u2029]/g,
    (character) => `\\u${character.charCodeAt(0).toString(16).padStart(4, '0')}`);
  return htmlFragment(`<script type="application/ld+json">${json}</script>`);
}

export function assertSafeUrl(value, file = '<render>', allowContact = true) {
  if (typeof value !== 'string' || !value || /[\u0000-\u0020\\]/.test(value) || value.startsWith('//')) {
    fail('E_RENDER_URL', file, '', 'URL is empty or uses unsupported characters.');
  }
  if (allowContact && /^(mailto|tel):[^\s]+$/i.test(value)) return;
  if (!value.startsWith('/') && !value.startsWith('#') && !/^https?:\/\//i.test(value)) {
    fail('E_RENDER_URL', file, '', 'URL must be root-relative, a fragment, or explicit HTTP(S).');
  }
  try {
    const url = new URL(value, 'https://example.invalid/');
    if (!['http:', 'https:'].includes(url.protocol) || url.username || url.password) throw new Error('unsafe URL');
  } catch {
    fail('E_RENDER_URL', file, '', 'URL is invalid or contains credentials.');
  }
}

function lookup(context, name, file) {
  let value = context;
  for (const key of name.split('.')) {
    if (value === null || typeof value !== 'object' || !Object.hasOwn(value, key)) {
      fail('E_TEMPLATE_VALUE', file, '', `Missing own-property placeholder: ${name}.`);
    }
    value = value[key];
  }
  return value;
}

function contextAt(tree, source, token) {
  let result;
  visitHtml(tree, (node) => {
    const location = node.sourceCodeLocation;
    if (node.nodeName === '#text' && location && location.startOffset <= token.start && location.endOffset >= token.end) {
      let ancestor = node.parentNode;
      let inAnchor = false;
      while (ancestor) {
        if (ancestor.tagName === 'a') inAnchor = true;
        ancestor = ancestor.parentNode;
      }
      if (!rawText.has(node.parentNode?.tagName)) result = { type: 'text', parent: node.parentNode?.tagName, inAnchor };
    }
    for (const [name, attr] of Object.entries(location?.attrs ?? {})) {
      if (attr.startOffset > token.start || attr.endOffset < token.end) continue;
      const raw = source.slice(attr.startOffset, attr.endOffset);
      const match = raw.match(/^[^\s=]+\s*=\s*(['"])[\s\S]*\1$/);
      if (!match || !allowedAttributes.test(name)) continue;
      const opening = attr.startOffset + raw.indexOf(match[1]);
      if (token.start <= opening || token.end > attr.endOffset - 1) continue;
      if (node.tagName === 'meta' && node.attrs.some((item) => item.name === 'http-equiv' && item.value.toLowerCase() === 'refresh')) continue;
      result = { type: 'attribute', name };
    }
  });
  return result;
}

export function renderTemplate(source, context, file = '<template>') {
  const text = source.replace(/\r\n?/g, '\n');
  const tokens = [...text.matchAll(/{{([\s\S]*?)}}/g)].map((match) => ({
    start: match.index, end: match.index + match[0].length, name: match[1].trim(), literal: match[0],
  }));
  const remaining = text.replace(/{{([\s\S]*?)}}/g, '');
  if (remaining.includes('{{') || tokens.some((token) => !/^[a-z][a-zA-Z0-9]*(?:\.[a-zA-Z0-9_-]+)*$/.test(token.name))) {
    fail('E_TEMPLATE_SYNTAX', file, '', 'Use complete dotted placeholders without expressions.');
  }
  const masked = text.replace(/{{([\s\S]*?)}}/g, (token) => 'x'.repeat(token.length));
  const tree = parse(masked, { sourceCodeLocationInfo: true });
  let cursor = 0;
  let result = '';
  for (const token of tokens) {
    const position = contextAt(tree, text, token);
    if (!position) fail('E_TEMPLATE_CONTEXT', file, '', 'Placeholder is in an unsupported HTML context.');
    const value = lookup(context, token.name, file);
    let replacement;
    if (token.name.startsWith('rendered.')) {
      if (position.type !== 'text' || ['title', 'textarea', 'table', 'tbody', 'thead', 'tfoot', 'tr', 'select', 'option'].includes(position.parent)) {
        fail('E_TEMPLATE_CONTEXT', file, '', 'Raw fragments require a normal HTML content position.');
      }
      if (!fragments.has(value)) fail('E_TEMPLATE_RAW', file, '', 'Rendered placeholders require a framework-created fragment.');
      if (position.inAnchor) {
        visitHtml(parse(value.value), (node) => {
          if (node.tagName === 'a') fail('E_TEMPLATE_CONTEXT', file, '', 'A linked fragment cannot be nested inside another anchor.');
        });
      }
      replacement = value.value;
    } else {
      if (!['string', 'number', 'boolean'].includes(typeof value) || (typeof value === 'number' && !Number.isFinite(value))) {
        fail('E_TEMPLATE_VALUE', file, '', 'Text placeholders require finite scalar values.');
      }
      replacement = escapeHtml(value);
    }
    result += text.slice(cursor, token.start) + replacement;
    cursor = token.end;
  }
  result += text.slice(cursor);
  visitHtml(parse(result), (node) => {
    for (const attr of node.attrs ?? []) {
      if (urlAttributes.has(attr.name)) assertSafeUrl(attr.value, file, attr.name === 'href');
    }
  });
  return result.replace(/\r\n?/g, '\n');
}
