# Publication Preparation and Validation

Audience: Explicit framework-development work only. This retained historical/engineering reference is not website-operator authority and may contain outdated stage descriptions or future proposals. Use the [Operator Manual](README.md) for current supported website behavior. Transfer any remaining durable knowledge before removing this source under the maintainer migration plan; do not require it for website administration.

Status: Slice 5 is implemented in memory. These preparation/validation APIs write no public files. Slice 6 now adds separate ownership-aware local publishing, recovery, and cleanup; see [Safe Local Publishing](safe-publishing.md).

## API

```js
import path from 'node:path';
import { preparePublication, validateRenderedProject } from './src/publication/prepare-publication.js';

const root = path.resolve('tests/fixtures/bilingual');
const artifact = await preparePublication(root, { origin: 'https://preview.example.invalid' });
console.log(artifact.validation.valid, artifact.files.map((file) => file.path));

const report = await validateRenderedProject(root);
console.log(report.stage, report.rendered, report.valid);
```

preparePublication prepares sources once, renders HTML, generates discovery/Markdown exports, and validates the complete in-memory artifact. preparePublicationFromSnapshot(prepared) performs the same assembly synchronously from a render-ready snapshot. It never reopens sources. See [Project Rendering](project-rendering.md) and [Discovery Exports](discovery-exports.md).

The result extends the rendering artifact with stage=publication, origin, inventory, and validation. files includes all HTML pages, byte-identical companions, and the four discovery files. Asset ownership stays explicit: copy, preserve, or external. published is always false. An output-invalid artifact is returned with validation.valid=false for inspection; callers must check it before any later promotion. Source/rendering failures throw ProjectLoadError rather than returning a partially assembled artifact.

validatePublication(prepared, artifact) independently recomputes expected inventory from captured sources and checks the supplied artifact. This is a private in-process API over trusted object shapes, not a sandbox for arbitrary JSON input. It does not mutate the artifact, execute embedded content, fetch URLs, or change files. It validates publication structure, not semantic equivalence of independently authored HTML and Markdown prose.

validateRenderedProject returns only a report, catching structured source/rendering diagnostics. A source failure retains stage=source and rendered=false. An assembly failure reports stage=output and rendered=false. Completed output checks report stage=output and rendered=true, even when broken links make valid=false. Unexpected implementation errors are not disguised as ordinary content diagnostics.

## CLI

```bash
npm run --silent validate -- --rendered --project tests/fixtures/bilingual --json
node src/cli.js validate --rendered --project tests/fixtures/minimal
```

validate without --rendered remains source-only for backward compatibility. The flag is accepted only by validate, with the existing --project, --origin, --json, and --help conventions. Page/locale selection is still forbidden: partial validation must not hide missing translations. Duplicate flags and unsupported options exit 2.

JSON remains one stdout envelope with ok, command, data, and failure diagnostics. Success exits 0, structural failure exits 1, usage failure exits 2. Human validation output explicitly says in-memory, not published, and not editorially approved. Use silent npm to suppress its wrapper banners. The separate build command is documented in safe-publishing.md.

## Checked Invariants

- Exactly the planned HTML, companion, and global export paths/kinds exist; duplicate or unexpected files, including private paths, fail.
- Generated text is UTF-8. Standalone Markdown bytes match captured sources. Copy asset bytes, local kinds, destinations, and ownership match captured asset declarations; preserve references never become owned files.
- Active HTML attributes, social URL/image metadata, Markdown inline/reference/autolinks, and raw HTML link attributes resolve against the complete publication target map. Sitemap XML is parsed separately.
- Same-origin absolute URLs and root-relative URLs resolve locally, including emitted index.html aliases and percent-decoded paths. Remote HTTP(S) URLs are not fetched. mailto/tel are permitted only for nonimage links.
- HTML/Markdown fragments must target known anchors; duplicate IDs fail. Markdown heading IDs use GitHub-style slugs, including repeated-heading suffixes. Opaque asset fragments such as PDF page selectors or SVG symbol IDs are not yet supported and fail explicitly rather than being falsely certified.
- Canonical, reciprocal hreflang/x-default, Markdown alternate, and common JSON-LD page identity agree with the inventory. A specifically configured homepageXDefaultUrl may name a hosting-owned root; this is the only explicit local-target exception. No unmanaged root page is invented.
- Each locale's pages are reachable through actual HTML anchor navigation from that locale's homepage. Language-switch links cannot substitute for missing navigation within a locale.
- Parsed sitemap entries contain exactly the canonical HTML URLs, authored lastmod, and expected alternates. DTD/entity declarations, malformed XML, extra entries, and missing alternates fail. Parser diagnostics do not spill into CLI JSON streams.
- Discovery exports match their complete deterministic regenerated bytes. This catches dropped pages/locales, altered crawl policy, corrupted metadata, and summarized or truncated full-guide bodies, not merely the presence of a link somewhere in the file.

Relative URL syntax, protocol-relative URLs, credentials, unsafe schemes, and control/backslash paths fail. base, meta refresh, srcset/imagesrcset, ping, and srcdoc are unsupported because they require different resolution or parsing rules; they do not silently bypass the checks. Inert HTML template contents do not contribute active navigation or fragment targets.

## Reports and Diagnostics

Reports retain schemaVersion, valid, stage, rendered, pageCount, localeCount, diagnostics, warnings, reviewStatus=not-assessed, and explicit deferred checks. Page-specific output diagnostics include page and locale as well as relative public file, field, code, and reason. Raw private paths, prose values, and parser internals are not included in error messages.

| Code | Meaning |
|---|---|
| E_OUTPUT_INVENTORY | Missing, duplicate, unexpected, or incorrectly typed file |
| E_OUTPUT_ENCODING | Invalid UTF-8 generated text |
| E_OUTPUT_COMPANION | Changed standalone companion bytes |
| E_OUTPUT_ASSET | Asset plan differs from captured local declarations |
| E_OUTPUT_ID | Duplicate fragment identifiers |
| E_OUTPUT_LINK_SYNTAX | Unsupported link-bearing construct |
| E_OUTPUT_URL | Unsafe or unsupported URL syntax |
| E_OUTPUT_LINK | Missing local target or incompatible image target |
| E_OUTPUT_FRAGMENT | Missing or unsupported fragment target |
| E_OUTPUT_METADATA | Canonical, alternates, companion link, or JSON-LD mismatch |
| E_OUTPUT_REACHABILITY | Page unreachable within its locale's HTML navigation |
| E_OUTPUT_SITEMAP | Invalid XML, coverage, dates, or alternates |
| E_DISCOVERY_COVERAGE | Export bytes differ from the complete captured inventory/content |

## Limits and Evidence

The validator covers planned link-bearing HTML/Markdown constructs, not arbitrary resource references embedded in CSS/JavaScript, browser-executed navigation, remote availability, intrinsic media validity, editorial accuracy, translations, accessibility, or ranking. These remain explicit deferred checks or later human/browser review. Raw website HTML and authored public Markdown are trusted publication inputs, not a sanitization boundary.

Tests use isolated synthetic projects and capture inputs before assembly. They cover both locales, nested routes, missing exports, truncated content, private output paths, local/absolute/encoded links, index aliases, real fragments, duplicate IDs, unsupported syntax, malformed sitemap XML, altered alternates/dates, asset bytes, reference scopes, source failures, staging origins, deterministic output, and preservation of manually maintained dist/ files.

Local Windows verification with Node.js v24.11.1 passes ESLint and all 198 tests through npm run check. The isolated discovery-export commit independently passes its 182-test suite. UTF-8/LF, JSON, local documentation links, and package/lock agreement were checked. Hosted Linux/Windows CI evidence is separate from local success; no browser or production deployment results are claimed.
