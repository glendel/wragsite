# Source Validation: Slice 3

Audience: Explicit framework-development work only. This retained historical/engineering reference is not website-operator authority and may contain outdated stage descriptions or future proposals. Use the [Operator Manual](README.md) for current supported website behavior. Transfer any remaining durable knowledge before removing this source under the maintainer migration plan; do not require it for website administration.

Status: The read-only validateProject API and default validate CLI mode are implemented. Opt-in validate --rendered checks the in-memory publication; see [Publication Validation](publication-validation.md). This document describes source-only behavior. A separate local build command is documented in [Safe Local Publishing](safe-publishing.md).

## Command

```bash
npm run --silent validate -- --project tests/fixtures/bilingual --json
node src/cli.js validate --project tests/fixtures/minimal
node src/cli.js validate --project tests/fixtures/bilingual --origin https://preview.example.invalid --json
```

The command checks the whole selected project. Source-only mode accepts --project, --origin, --json, and --help; --rendered selects the additional pipeline documented separately. --page and --locale are rejected because they could hide incomplete website content. The project path follows the existing CLI conventions, defaulting to website/ relative to the caller. Use silent npm for machine-readable output.

JSON success is one stdout envelope with ok=true, command=validate, and the report in data. Source failures exit 1 and emit ok=false, the report in data, and its diagnostics at the envelope level. No progress messages or parser warnings are mixed into JSON stdout/stderr. Usage errors retain exit 2 and the existing E_CLI envelope. Human success reports counts and the source-only limit; human diagnostics/warnings use stderr.

Inventory and inspection remain useful even when deeper source validation fails. Neither command silently claims that Markdown identity, assets, or page templates are fully validated.

## API and Report

```js
import path from 'node:path';
import { validateProject } from './src/project/validate-project.js';

const report = await validateProject(path.resolve('tests/fixtures/bilingual'));
console.log(report.valid, report.diagnostics, report.warnings);
```

The API accepts an absolute website root and the same optional origin override as openProject. It uses the existing discovery/loading/resolution pipeline. It returns schemaVersion, valid, stage=source, rendered=false, pageCount, localeCount, diagnostics, warnings, reviewStatus, and deferred checks.

Structural source errors returned by the shared loader are captured in the report. When loading fails, counts remain zero and the first failing source's schema diagnostics are retained. After successful loading, validation collects independent semantic concerns across pages/locales. Unexpected implementation errors still throw; they must not be converted into a valid result.

No sources, templates, Markdown, assets, dist/, or private indexes are written. Reports are returned to the caller, not saved to disk.

## Dates, Layouts, and Sections

updatedAt must be a real ISO calendar date with a four-digit positive year. Calendar round-tripping checks leap years, month lengths, and nonexistent dates without using build time.

The standard basic layout requires body data and an empty sectionOrder. The standard landing layout requires a nonempty sectionOrder and section data. Other safe template names may select website-owned page files: nonempty sectionOrder selects section-based content; an empty order selects body content. This permits custom presentation without brand-specific framework changes.

The selected page template must exist at templates/pages/{name}.html, contain nonempty UTF-8 text, and obey existing case/containment checks. Each ordered section requires templates/sections/{section-key}.html. Presence is validated here; placeholders, template assembly, and the complete document shell are Slice 4 responsibilities.

Every ordered section requires localized content. Extra section content produces W_UNUSED_SECTION, not an error. The initial generic section schema supports title, paragraphs, string items, actions, and an image asset key. It rejects unknown fields and incorrect types. This is an initial explicit contract; richer section/domain shapes require deliberate schema extensions later.

Actions use the existing labeled page-reference or explicit HTTP(S) link form. Unknown page references and broken same-site hrefs fail. Global navigation/footer links receive the same planned-target checks. Rendered reachability and fragment targets remain deferred.

## Markdown Identity and Content

Parse CommonMark with remark and YAML frontmatter with the yaml library. Frontmatter must be the first block, a mapping with unique keys, and contain string title, description, and language matching the page locale JSON. Optional canonical must equal the resolved HTML canonical. Supported metadata keys are exactly those four. Aliases, custom tags, duplicate keys, malformed mappings, and unknown metadata fail.

Require exactly one top-level H1 whose parsed text matches the page title. Require body prose beyond headings and link-only content. This is a structural threshold, not proof of useful or accurate writing. An actual Markdown link or HTML anchor/area must lead back to the page's canonical HTML URL; a code-fenced example or HTML resource declaration does not count.

Companions remain unchanged byte-for-byte. The parser retains full body text and metadata used by the separate derived exports; source validation does not summarize, rewrite, render, or execute them.

Use root-relative backlinks when building with different origins. Authored absolute canonicals/backlinks are checked against the effective origin, so a production-only canonical may need an explicit source decision before a staging build. The framework does not silently rewrite companion files.

## Link Syntax and Planned Targets

Source validation recognizes standard inline, reference-style, and autolink CommonMark URLs through the Markdown AST. Definitions follow CommonMark parsing. Fenced examples are not active links. Embedded HTML href/src/poster/action/formaction/data attributes are parsed with parse5; entity-encoded attributes are decoded by the parser.

Use root-relative URLs, fragment-only URLs, or explicit HTTP(S) URLs. Nonimage links may also use mailto: and tel:. Reject source-relative paths, protocol-relative URLs, credential-bearing URLs, control characters, backslashes, and executable/data/file schemes. HTML base, srcset, imagesrcset, ping, and srcdoc constructs are explicitly unsupported rather than silently bypassing checks.

Same-origin targets must match planned canonical pages, emitted index.html aliases, Markdown companions, global discovery files, or explicitly declared local assets. Markdown images must reference assets declared with kind=image. A fragment is allowed once the underlying local document target resolves, but the fragment's existence is not established here.

No external network requests are performed. No claim is made about remote availability. Raw HTML is parsed as publication data; it is not run, evaluated, or treated as instructions. This validation step is not an HTML sanitization or arbitrary-code security boundary.

## Explicit Asset References

Declare assets in page locale JSON as a map keyed by safe asset identifiers:

```json
{
  "assets": {
    "diagram": {
      "scope": "shared",
      "kind": "image",
      "src": "img/diagram.svg",
      "alt": "A publishing workflow diagram.",
      "width": 800,
      "height": 400
    }
  }
}
```

| Scope | Source | Public destination |
|---|---|---|
| shared | website/assets/shared/{src} | /assets/{src} |
| localized | website/assets/{locale}/{src} | /{lowercase-locale}/assets/{src} |
| existing-public | sibling dist/{src} | /{src}, restricted to global or current-locale assets |
| external | Explicit HTTP(S) src URL | Authored URL; no download or availability check |

The sibling dist/ directory is resolved relative to the selected website root, never the caller's current directory. Existing-public references remain unowned and unchanged. Same-origin resources require a local scope instead of bypassing existence checks through external.

Local paths use portable slash-separated ASCII filename segments. They cannot be absolute, contain traversal, hidden/empty segments, trailing dots, backslashes, percent escapes, or Windows device names. Source existence, regular-file type, exact casing, and containment are checked without decoding media or reading large assets into memory.

Images require positive integer dimensions and localized nonempty alt text. Explicit decorative=true requires alt="". kind=file supports nonimage resources. Actual intrinsic image dimensions, format validity, responsive rendering, and asset copying are later checks.

Section image and social image fields reference keys in the same page locale's assets map. Optional social.openGraph and social.twitter copy fields are supported; their image must reference a declared image asset. An omitted optional image is valid; a supplied missing asset is not.

## Diagnostics and Review Boundary

All source semantic diagnostics include code, relative source file, field, reason, page, and locale where applicable. Missing template/asset references include sourceFile and causeCode to preserve the failing dependency's location. Markdown link diagnostics may include a line number; source fields such as /frontmatter/title and /body/links/0 identify the concern.

| Code | Meaning |
|---|---|
| E_DATE | Invalid calendar date |
| E_LAYOUT | Content and layout disagree |
| E_TEMPLATE | Required template missing, empty, or invalid |
| E_SECTION | Missing ordered localized section |
| E_FRONTMATTER | Invalid or unsupported frontmatter |
| E_MARKDOWN_IDENTITY | Metadata disagrees with page identity |
| E_MARKDOWN_HEADING | Missing, duplicate, or mismatched top-level H1 |
| E_MARKDOWN_BODY | No body prose beyond title/links |
| E_MARKDOWN_BACKLINK | No navigable canonical HTML backlink |
| E_LINK_URL | Invalid or unsupported URL syntax |
| E_LINK_TARGET | Missing or incompatible planned local target |
| E_LINK_SYNTAX | Unsupported link-bearing HTML construct |
| E_ASSET | Referenced source missing or invalid |
| E_ASSET_PATH | Unsafe path or inappropriate scope |
| E_ASSET_ALT | Invalid image alternative text |
| E_ASSET_DIMENSIONS | Required dimensions absent |
| E_ASSET_REFERENCE | Invalid asset-key/type reference |

reviewStatus is not-assessed. Private translation-review metadata is not ingested or certified in this slice and does not become a structural blocker. Semantic correctness, translation quality, rendered fragment existence, human accessibility, and deployment behavior still require later validation or human review.

## Verification

Synthetic fixtures include minimal template files and root-relative HTML backlinks. Automated source tests cover valid bilingual content, leap years, malformed/duplicate/aliased YAML, heading identity, parsed links, template and asset failures, source containment, Unicode prose, and unchanged public/source bytes.

Local npm run check on Windows / Node.js v24.11.1 passes lint and 138 tests, including the validation command, silent npm JSON output, parser-error diagnostics, staging origin, and output preservation. Hosted CI evidence is separate from local test success.
