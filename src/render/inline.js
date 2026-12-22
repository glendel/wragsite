import { escapeHtml } from './template.js';

// Only schema-validated nodes reach this builder; source prose is never raw HTML.
export function inlineHtml(value, renderLink) {
  if (typeof value === 'string') return escapeHtml(value);
  return value.map((node) => {
    if (node.type === 'text') return escapeHtml(node.text);
    if (node.type === 'break') return '<br>';
    if (node.type === 'link') return renderLink(node.link);
    return `<${node.type}>${inlineHtml(node.children, renderLink)}</${node.type}>`;
  }).join('');
}
