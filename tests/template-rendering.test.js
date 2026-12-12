import assert from 'node:assert/strict';
import test from 'node:test';
import { renderTemplate, htmlFragment, jsonLdFragment } from '../src/render/template.js';

function rejects(code) {
  return (error) => {
    assert.ok(error.diagnostics?.some((item) => item.code === code), error.message);
    return true;
  };
}

test('escapes text and quoted attribute values without recursively interpreting content', () => {
  const result = renderTemplate('<p title="{{ page.title }}">{{ page.body }}</p>', {
    page: { title: '\" onmouseover=\"bad & <tag>', body: '<script>bad</script> {{ untouched }}' },
  });
  assert.ok(result.includes('&quot; onmouseover=&quot;bad &amp; &lt;tag&gt;'));
  assert.ok(result.includes('&lt;script&gt;bad&lt;/script&gt; {{ untouched }}'));
  assert.ok(!result.includes('<script>'));
});

test('only framework-branded fragments can be inserted through rendered placeholders', () => {
  assert.equal(renderTemplate('<main>{{ rendered.body }}</main>', {
    rendered: { body: htmlFragment('<p>Prepared</p>') },
  }), '<main><p>Prepared</p></main>');
  for (const body of ['<script>bad</script>', { html: '<p>forged</p>' }]) {
    assert.throws(() => renderTemplate('{{ rendered.body }}', { rendered: { body } }), rejects('E_TEMPLATE_RAW'));
  }
  assert.throws(() => renderTemplate('<p title="{{ rendered.body }}"></p>', {
    rendered: { body: htmlFragment('<p>Prepared</p>') },
  }), rejects('E_TEMPLATE_CONTEXT'));
});

for (const source of ['<script>{{ value }}</script>', '<style>{{ value }}</style>',
  '<a href={{ value }}>Link</a>', '<div onclick="{{ value }}"></div>',
  '<div style="{{ value }}"></div>', '<iframe srcdoc="{{ value }}"></iframe>',
  '<{{ value }}>Text</{{ value }}>', '<div {{ value }}="x"></div>', '<!-- {{ value }} -->',
  '<meta http-equiv="refresh" content="{{ value }}">']) {
  test(`rejects unsupported interpolation context ${source}`, () => {
    assert.throws(() => renderTemplate(source, { value: 'example' }), rejects('E_TEMPLATE_CONTEXT'));
  });
}

test('rejects missing, malformed, inherited, or nonscalar placeholders', () => {
  for (const source of ['{{ page.missing }}', '{{ page.toString }}', '{{ page.constructor }}']) {
    assert.throws(() => renderTemplate(source, { page: {} }), rejects('E_TEMPLATE_VALUE'));
  }
  assert.throws(() => renderTemplate('{{ call() }}', {}), rejects('E_TEMPLATE_SYNTAX'));
  assert.throws(() => renderTemplate('{{ broken', {}), rejects('E_TEMPLATE_SYNTAX'));
  assert.throws(() => renderTemplate('{{ page }}', { page: {} }), rejects('E_TEMPLATE_VALUE'));
});

for (const value of ['javascript:alert(1)', 'data:text/html,bad', '//untrusted.invalid/', 'file:///private']) {
  test(`rejects unsafe URL attributes ${value}`, () => {
    assert.throws(() => renderTemplate('<a href="{{ value }}">Link</a>', { value }), rejects('E_RENDER_URL'));
  });
}

test('checks decoded literal URL attributes and keeps safe URLs escaped', () => {
  assert.throws(() => renderTemplate('<a href="jav&#x61;script:bad">Link</a>', {}), rejects('E_RENDER_URL'));
  assert.ok(renderTemplate('<a href="{{ value }}">Link</a>', { value: '/en/?a=1&b=2' }).includes('a=1&amp;b=2'));
});

test('supports single-quoted attributes and rejects nonscalar trusted fragment construction', () => {
  const result = renderTemplate("<p title='{{ value }}'>Text</p>", { value: "A 'quoted' value" });
  assert.ok(result.includes("title='A &#39;quoted&#39; value'"));
  assert.throws(() => htmlFragment({ value: '<p>Untrusted object</p>' }), rejects('E_TEMPLATE_RAW'));
});

test('serializes JSON-LD without allowing data to terminate its script element', () => {
  const data = { name: '</script><script>bad</script>', note: '\u2028' };
  const result = renderTemplate('{{ rendered.jsonld }}', { rendered: { jsonld: jsonLdFragment(data) } });
  assert.equal((result.match(/<script/g) ?? []).length, 1);
  const serialized = result.slice(result.indexOf('>') + 1, result.lastIndexOf('</script>'));
  assert.deepEqual(JSON.parse(serialized), data);
});
