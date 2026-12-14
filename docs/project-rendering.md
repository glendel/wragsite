# In-memory Rendering: Slice 4

Audience: Explicit framework-development work only. This retained historical/engineering reference is not website-operator authority and may contain outdated stage descriptions or future proposals. Use the [Operator Manual](README.md) for current supported website behavior. Transfer any remaining durable knowledge before removing this source under the maintainer migration plan; do not require it for website administration.

Status: HTML and asset planning APIs are implemented and remain read-only. Slice 5 adds complete in-memory exports/validation through [Publication Preparation](publication-validation.md). Slice 6 adds a separate [Local Publishing](safe-publishing.md) build command. Calling the rendering APIs alone does not modify dist/ or sources.

## API

```js
import path from 'node:path';
import { renderProject } from './src/render/render-project.js';

const artifact = await renderProject(path.resolve('tests/fixtures/bilingual'), {
  origin: 'https://preview.example.invalid',
});
for (const file of artifact.files) {
  console.log(file.path, file.bytes.length);
}
```

renderProject prepares the whole project once, captures validated templates and asset bytes, then assembles HTML. It accepts an absolute website root and the optional origin override supported by openProject. Source failures throw ProjectLoadError with structured diagnostics. No external requests or wall-clock dates are used.

For callers that need to separate reading from rendering, prepareProject(root, options, { captureAssets: true, captureSystemTemplates: true }) returns a render-ready snapshot. Pass it to renderPreparedProject for synchronous, filesystem-free rendering. Changes to source files after preparation do not affect that captured render. The snapshot is an internal mutable JavaScript object, not an untrusted input format or immutable transaction guarantee; callers must not modify it while rendering.

## Artifact Contract

The result has schemaVersion=1, stage=rendered, published=false, files, assets, warnings, sourceReport, and deferred checks.

- files contains one HTML record per page/locale: page, locale, kind=html, relative path, canonicalUrl, and UTF-8 Buffer bytes. HTML line endings are LF with a final newline.
- assets identifies relative destinations, public URLs, kind, source scope, roles, ownership, byteLength, and SHA-256 for captured local files. Records are deterministically ordered by URL.
- copy assets include captured Buffer bytes for later publication. preserve assets identify existing public files but never grant overwrite ownership. external assets retain explicit URLs without downloading or inventing file hashes.
- Repeated assets may share a destination only when spelling, kind, ownership, and bytes agree. Case-folded conflicts and file/directory prefix conflicts fail before publication planning.
- warnings and sourceReport preserve source-check evidence. No private absolute filesystem roots are placed in public artifact descriptors.

The result is an internal API object containing Buffers, not a JSON command envelope. renderProject returns HTML and asset plans only. Use the Slice 5 preparePublication API for standalone Markdown, discovery-export files, and complete planned-link checks.

## Templates and Localized Content

See [Template Rendering](template-rendering.md) for interpolation rules, label/resource declarations, and trust boundaries. Website templates are trusted code-like inputs, not arbitrary sanitized HTML. Content strings are escaped; data cannot create raw rendered fragments or execute template expressions.

Required template slots occur exactly once:

| Template | Slots |
|---|---|
| templates/system/document.html | rendered.head, rendered.header, rendered.page, rendered.footer |
| templates/system/head.html | rendered.metadata, rendered.resources |
| templates/system/header.html | rendered.navigation, rendered.languages |
| templates/system/footer.html | rendered.footerLinks, rendered.machineLinks, rendered.copyright |
| Selected page template | rendered.body for body layouts; rendered.sections for section layouts |
| Section template | rendered.paragraphs/items/actions/image when the corresponding field is populated |

Section context includes section.title, paragraphs, items, actions, and image, with empty defaults only for these documented optional fields. Helpers provide rendered.heading, rendered.paragraphs, rendered.items, rendered.actions, and rendered.image. Unknown/missing source placeholders fail rather than disappearing silently. Essential content is static HTML with real links and needs no client JavaScript.

The engine wraps each section template in a section element whose id is the section key. Templates provide the section's inner markup; do not repeat that id in an inner wrapper. The engine also composes breadcrumbs and related/child links around the selected page template. There are no rendered.breadcrumbs, rendered.children, or rendered.related slots to insert manually. Page templates use rendered.body or rendered.sections; system templates use the slots listed above. A missing helper is an authoring error, not permission to add consumer-specific logic to src/.

Shared labels are required for every rendered locale. Navigation, footer, breadcrumbs, children/related links, language selection, Markdown companions, llms.txt, and llms-full.txt use resolved routes and localized labels, not hard-coded English prose. First section images are eager; subsequent section images are lazy. Images include authored dimensions and alternative text. Resource roles explicitly select stylesheet links or deferred scripts; extensions are not guessed.

## Metadata and Document Checks

The framework generates charset, viewport, title, description, robots, canonical URL, reciprocal hreflang and default-locale x-default, Markdown alternate, Open Graph, and Twitter metadata. Supplied social overrides and image references use validated content/assets. JSON-LD contains common WebSite, WebPage, and BreadcrumbList nodes, plus an optional primary image. It does not invent an organization, software product, ratings, or domain-specific claims. Serialized values cannot terminate the JSON-LD script element.

Parsed document checks require a doctype, expected language/direction, head/body/header/footer, one main with the H1 inside it, one correct title and canonical, essential head metadata, skip link, Markdown alternate, and JSON-LD. Inert template contents do not satisfy active-document checks. These focused invariants are not a full HTML conformance validator or an accessibility certification.

Rendering diagnostics include E_RENDER_PREPARATION for unsuitable snapshots, E_RENDER_LABELS for absent localized labels, E_TEMPLATE_REQUIRED for required slots, E_RENDER_DOCUMENT for an invalid shell, and E_ASSET_COLLISION for conflicting asset plans. Interpolation errors retain the template filename; document errors identify page/locale. See template-rendering.md for lower-level interpolation codes.

## Evidence and Limits

Synthetic tests exercise basic and landing layouts, English and Spanish, nested pages, metadata/JSON-LD, generic section helpers, declared resources, ownership, captured-input determinism, unsafe interpolation, inert metadata, duplicate titles, and asset prefix conflicts. The independent read-only review's three findings were fixed and covered by regression tests.

Local verification on Windows with Node.js v24.11.1: npm run check passes ESLint and all 175 tests. The isolated template/preparation commit also passes its own 159-test suite. Hosted Windows/Linux CI results remain separate evidence.

Discovery files, unchanged standalone Markdown emission, and planned rendered link/fragment validation are implemented separately in Slice 5; safe local disk promotion/recovery/cleanup is implemented in Slice 6. Media decoding, semantic accuracy, and translation quality still require later checks or assistant/human review. Browser review of the real bilingual demonstration belongs to Slice 7; no browser performance or hosted CI results are claimed here.
