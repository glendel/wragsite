# Template and Preparation Primitives

Audience: Explicit framework-development work only. This retained historical/engineering reference is not website-operator authority and may contain outdated stage descriptions or future proposals. Use the [Operator Manual](README.md) for current supported website behavior. Transfer any remaining durable knowledge before removing this source under the maintainer migration plan; do not require it for website administration.

Status: Implemented Slice 4 building blocks. These APIs have no filesystem writes and do not expose a publishing command.

## Simple HTML Templates

src/render/template.js implements dotted placeholders such as page.content.title and rendered.body. It does not support expressions, loops, arbitrary includes, property inheritance, or executable source data. Repeated content is assembled by small framework helpers.

Ordinary placeholders accept strings, finite numbers, and booleans. Text and quoted attribute values are HTML-escaped. Missing own properties, objects, arrays, null values, malformed expressions, and incomplete placeholders fail with source-file diagnostics. Source data containing literal placeholder syntax is not recursively interpreted.

The renderer uses parse5 source locations with neutral placeholder masking to distinguish text, quoted attribute values, tag/attribute names, comments, and script/style contexts. Masking prevents invalid template tag syntax from being mistakenly treated as safe text.

Interpolation is allowed in normal text and a defined set of quoted text/URL attributes. Reject unquoted attributes, tag/attribute names, comments, event handlers, inline styles, srcdoc, raw-text script/style-like elements, and meta-refresh content. URL attributes are checked after HTML entity decoding, including literal URLs in authored templates. Root-relative URLs, fragments, and explicit HTTP(S) are supported; href may also use mailto/tel. Executable/data/file schemes, credentials, protocol-relative URLs, backslashes, and controls are rejected.

rendered.* placeholders require framework-branded HTML fragments and a normal HTML content position. A plain source string or JSON object cannot impersonate a fragment. Fragments cannot be inserted into attributes, RCDATA, or special table/select contexts. The htmlFragment helper is for trusted JavaScript assembly only: callers must escape source values before combining markup. It is not a sanitizer for arbitrary authored HTML.

jsonLdFragment uses structured serialization and escapes HTML/script-breaking characters. A description containing a literal closing script tag remains JSON text and cannot terminate the emitted JSON-LD script.

Templates are trusted developer-owned source files. These restrictions protect the data-interpolation boundary; they do not sandbox a maintainer who deliberately writes static executable HTML/JavaScript or calls trusted helper APIs with unsafe strings.

## Render-Ready Preparation

The existing validateProject API still returns only a public source report. Internally it delegates to prepareProject in src/project/validate-project.js. Preparation exposes the loaded model, report, captured template map, page-asset records, and per-locale resource records.

```js
import path from 'node:path';
import { prepareProject } from './src/project/validate-project.js';

const prepared = await prepareProject(path.resolve('tests/fixtures/minimal'), {}, {
  captureAssets: true,
  captureSystemTemplates: true,
});
```

The third argument is an internal preparation configuration. The second argument retains the existing origin override contract. Without capture flags, normal source validation does not read large asset payloads or require the complete document shell.

Page and section template text is captured during source validation. With captureSystemTemplates enabled, also capture the required templates/system/document.html, head.html, header.html, and footer.html files. With captureAssets enabled, local asset bytes are read through the existing exact-case/containment boundary. Only a valid preparation with both capture modes sets renderReady=true.

Subsequent rendering consumes these captured values rather than reopening authored JSON, Markdown, templates, or assets. Treat prepared objects as private snapshots and do not mutate them. This is reproducible rendering within one preparation, not transactional isolation against a process editing source files during preparation itself.

No index, build directory, output manifest, or public file is created by preparation. Existing-public references remain unowned. Their captured bytes support identity checks rather than authorizing replacement.

## Localized Labels

Global translated content may define labels with these explicit keys: skipLink, navigation, languages, markdown, llms, llmsFull, breadcrumbs, related, and children. When supplied, every label must be nonempty text. Rendering requires the complete set; source loading/inspection can still operate before it is supplied.

Language selector display names use each locale's shared languageName when provided, otherwise its locale code. No English accessibility label is inferred for another language.

## Explicit Resources

Build configuration may declare resources.stylesheets and resources.scripts as arrays of the existing scoped asset descriptors. Every resource must use kind=file. The array supplies its role, so neither a filename extension nor a content guess decides whether a script is executed.

```json
{
  "resources": {
    "stylesheets": [{ "scope": "shared", "kind": "file", "src": "site.css" }],
    "scripts": []
  }
}
```

Resources receive the same source existence, URL, path, and scope checks as page assets. Source-managed assets map into global or localized assets folders. Existing-public assets remain preserve references. External resources remain explicit URLs and are not downloaded. No browser JavaScript is automatically added when scripts are absent.

## Diagnostic Codes

- E_TEMPLATE_SYNTAX: unsupported or incomplete placeholder syntax.
- E_TEMPLATE_VALUE: missing own property or nonscalar text value.
- E_TEMPLATE_CONTEXT: unsafe or unsupported interpolation context.
- E_TEMPLATE_RAW: a raw placeholder did not receive a trusted fragment.
- E_RENDER_URL: invalid or unsafe URL in rendered markup.

Template diagnostics identify the source template file. Literal source values are escaped, not evaluated. Tests cover quoted attributes, attempted context breaks, inherited/missing values, literal braces, raw-fragment impersonation, URL entity decoding, and JSON-LD serialization.
