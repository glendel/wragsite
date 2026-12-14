# Discovery, Inventory, and Inspection: Slice 2

Audience: Explicit framework-development work only. This retained historical/engineering reference is not website-operator authority and may contain outdated stage descriptions or future proposals. Use the [Operator Manual](README.md) for current supported website behavior. Transfer any remaining durable knowledge before removing this source under the maintainer migration plan; do not require it for website administration.

Status: Implemented read-only project resolution. These tools do not render, publish, or prove full website content validity.

## Commands

Run from the repository root, selecting an explicit project when needed:

```bash
npm run --silent inventory -- --project tests/fixtures/minimal --json
npm run --silent inspect -- --project tests/fixtures/bilingual --page index --locale es --json
node src/cli.js inspect --project tests/fixtures/bilingual --page index --locale en
node src/cli.js inventory --project tests/fixtures/minimal --origin https://preview.example.invalid
```

The fixtures are synthetic sources, not fully publishable websites. The real website/ remains unpopulated until the demo slice. Without --project, commands select website/ relative to the caller's working directory. Relative --project values are also resolved from the caller. This is explicit CLI behavior; the underlying APIs continue to require an absolute website root.

Supported commands are inventory and inspect. Both support --project, --origin, --json, and --help. inspect requires --page and --locale. inventory rejects selection flags. Repeated options, unknown flags, extra positionals, and missing option values fail. Help does not load a website. A command with --help emits plain text; --help and --json cannot be combined.

For automation, use direct node invocation or npm run --silent. Ordinary npm run adds npm's own text outside the CLI's JSON result. The default help remains available with npm run help. Slice 3 adds the source-stage validate command as documented in [Source Validation](source-validation.md); build remains unimplemented.

## Output and Exit Status

Success in JSON mode produces exactly one stdout document:

```json
{ "ok": true, "command": "inventory", "data": {} }
```

Failure in JSON mode produces one stdout document with ok=false and diagnostics; stderr remains empty. command may be null when argument parsing fails before command selection. Diagnostics retain code, relative file, JSON Pointer field, reason, and optional page/locale context. Raw source values and native stack traces are not echoed as diagnostics.

Exit statuses are 0 for success/help, 1 for project or selection failure, and 2 for invalid CLI usage. Unexpected failures receive E_INTERNAL rather than being misreported as successful inspection. Human-readable failures use stderr. This refines Slice 1's unsupported-arguments exit status from 1 to 2; callers must use the new documented distinction.

JSON data has schemaVersion=1. This is an explicit initial output shape, not a promise that future experimental versions never change. Relevant compatibility changes must be documented.

## Shared API Pipeline

```js
import path from 'node:path';
import { openProject, inventoryProject, inspectPage } from './src/project/open-project.js';

const project = await openProject(path.resolve('tests/fixtures/bilingual'));
const inventory = inventoryProject(project);
const spanish = inspectPage(project, 'index', 'es');
```

openProject discovers all page keys, passes them into the shared Slice 1 loadProject API, audits the discovered filenames against declared locales, and resolves routes and relationships. It accepts only the optional origin override. Caller-selected pageKeys remain a low-level loader capability, not a way to bypass full-project discovery through these commands.

inventoryProject and inspectPage use the same resolved model. They neither reload files nor write an index. They do not serialize internal Buffers or absolute workstation paths into their views. The internal model retains the real root for later filesystem work.

## Discovery and Casing

A named directory containing shared.json is a page. A directory with only child directories is a container. A page can have child pages, except that index is reserved for the top-level homepage and cannot appear in a longer page key. A page source directory without its marker fails; an empty container creates no page.

Require index. Sort page keys with index first and then code-point lexical ordering, independent of filesystem enumeration and locale collation. Preserve configured locale order. Paths use lowercase ASCII letters, digits, and internal hyphens. Reject assets in route segments, nested index segments, Windows device-name segments, uppercase names, and unexpected files in the page tree.

Each discovered page permits shared.json and the exact JSON/Markdown filenames of declared locales. Extra locale files fail rather than silently expanding published languages. The shared loader checks exact casing for every requested path component, including config/, even on Windows. A case-insensitive match is a diagnostic rather than a successful fallback. The loader's source containment checks remain active.

Page discovery does not follow symlinked directories or symlinked files, including internal aliases. This prevents cycles and duplicate page identities. A discovery root resolving outside the website root fails containment checks. Configuration files continue to use the shared loader's existing rule: internal links may be read if their real targets stay inside the website root.

## Routes and Output Plan

| Page / locale | Canonical path | HTML output relative to dist/ | Markdown output relative to dist/ |
|---|---|---|---|
| index / en | /en/ | en/index.html | en/index.md |
| guides/start / en | /en/guides/start/ | en/guides/start/index.html | en/guides/start.md |
| index / es-CO | /es-co/ | es-co/index.html | es-co/index.md |

Each route record contains locale, outputDir, path, canonicalUrl, markdownUrl, htmlOutput, and markdownOutput. The configured/effective origin supplies absolute URLs. Language identity retains its canonical BCP-47 casing; outputDir is lowercase.

The output plan reserves global guide/sitemap/robots files and global/localized asset directories. It rejects equal paths, file/directory conflicts, and case-folded conflicts among planned outputs. A locale directory cannot claim global assets/. This is a logical publication plan; it does not inspect or adopt existing dist/ files. Actual asset destinations and output ownership are validated when those features are introduced.

## Relationships

The homepage has no parent. Explicit homepage parents, missing references, self-relations, and parent cycles fail. For other pages, an omitted parent resolves to the nearest ancestor that is a real page, otherwise index. Containers never become linked breadcrumb destinations.

The resolved model includes parent, children, related, and breadcrumb page keys. Related-page cycles are valid; duplicate related references remain schema errors. Children are included in deterministic page order. Parent resolution forms a rooted page graph; later rendering must emit actual usable links rather than assuming these model edges alone prove rendered reachability.

Global navigation and footer page references resolve into the selected locale. Explicit HTTP(S) links remain authored values. Unknown page references fail with the source field and locale. Body links, external HTTP availability, fragment targets, and rendered-page reachability are checked in later content/output validation slices.

## Inspection and Provenance

Inventory lists site identity/origin, default locale, locale directories, discovered pages, relationships, localized titles, planned URLs/outputs, and source paths. It intentionally omits full prose and Markdown bodies.

Inspection returns site.config, site.content, language, page.key/config/content, derived, markdown, and provenance. Effective page.config includes the resolved parent. Derived values include URLs, metadata title/description, alternates, x-default, localized breadcrumb/related/child links, and navigation/footer links. A configured homepage x-default is retained; otherwise use the default locale's equivalent page.

The companion appears as UTF-8 text with its original source path and byte count, not as a Buffer serialization. Frontmatter identity and semantic agreement remain unvalidated until later slices.

Provenance keys are JSON Pointers into the inspection view. Source entries identify file and field; default entries explain fallback rules; derived entries identify rules and inputs; origin overrides are explicitly labeled. Source tree values are traced to their authored fields. Graph and navigation derivations use conservative dependency lists, not a claim of minimal exact change-impact analysis. Full dependency tracking remains later work.

## Additional Diagnostics

In addition to Slice 1 errors:

| Code | Meaning |
|---|---|
| E_FILENAME_CASE | Source casing disagrees with the expected spelling |
| E_SYMLINK | A page-tree link or junction would be followed |
| E_ROUTE | Invalid or reserved route segment |
| E_PAGE_MARKER | Source files exist without shared.json |
| E_HOMEPAGE_REQUIRED | The index homepage is absent |
| E_UNEXPECTED_FILE | Unsupported source-tree entry |
| E_UNDECLARED_LOCALE | Extra page source does not match a declared locale |
| E_OUTPUT_COLLISION | Planned publication paths conflict |
| E_RELATIONSHIP | Invalid parent, related, or navigation reference |
| E_PARENT_CYCLE | Parent graph contains a cycle |
| E_SELECTION | Requested page or locale does not exist |
| E_CLI | Invalid command usage |
| E_INTERNAL | Unexpected implementation failure |

## Verification Evidence

Developed from failing resolution/command tests. Local npm run check on Windows / Node.js v24.11.1 passes lint and 78 tests without skips, including the silent npm wrapper, exact filename casing, symlink/junction rejection, deterministic routes, graph failures, regional locales, provenance, source-as-data handling, and unchanged public files.

This is historical local evidence at completion of Slice 2. Hosted Linux/Windows CI was not claimed as executed. Slice 3 subsequently adds source validation; rendering and safe publishing remain later slices.
