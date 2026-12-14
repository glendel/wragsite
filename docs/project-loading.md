# Project Loading: Slice 1 Contract

Audience: Explicit framework-development work only. This retained historical/engineering reference is not website-operator authority and may contain outdated stage descriptions or future proposals. Use the [Operator Manual](README.md) for current supported website behavior. Transfer any remaining durable knowledge before removing this source under the maintainer migration plan; do not require it for website administration.

Status: Implemented source-loading API. Later slices build discovery, routes, inspection, validation, and local publishing on this loader. See [Project Inspection](project-inspection.md), [Publication Validation](publication-validation.md), and [Safe Local Publishing](safe-publishing.md). Calling the loader alone remains read-only.

## API

```js
import path from 'node:path';
import { loadProject, ProjectLoadError } from './src/project/load-project.js';

try {
  const project = await loadProject(path.resolve('website'), {
    pageKeys: ['index', 'guides/start'],
    origin: 'https://preview.example.invalid',
  });
  console.log(project.config.origin);
} catch (error) {
  if (!(error instanceof ProjectLoadError)) throw error;
  console.error(JSON.stringify(error.diagnostics));
}
```

The example assumes execution from the repository root. The API itself requires an explicit absolute path to a website directory and does not select sources from the current working directory. It is an internal shared building block, not a new CLI command.

Supported options are pageKeys and origin. pageKeys defaults to ['index']; it must be a nonempty array of unique lowercase slash-separated safe page keys. Caller order is preserved. This is explicit source selection, not a second route registry: Slice 2 will discover keys and pass them into the same loader. No unselected directory is scanned or declared valid.

origin is an optional effective-build override. Both configured and overridden origins must be HTTP(S) authority URLs with at most a trailing slash and without credentials, paths, queries, fragments, backslashes, or whitespace. The effective origin is normalized with the standard URL API. An override does not bypass validation of the authored configuration. No production domain is assumed.

## Loaded Sources

Relative to the supplied website root, read:

```text
config/build.json
config/languages.json
content/shared/{declared-locale}.json
content/pages/{selected-page}/shared.json
content/pages/{selected-page}/{declared-locale}.json
content/pages/{selected-page}/{declared-locale}.md
```

JSON inputs are checked against the draft-07 base schema definitions in src/schemas/project.schema.json using Ajv in strict mode with all-errors reporting. Unknown keys, incorrect types, empty required text, and malformed source encoding fail. Inputs are not coerced or modified by schema validation. Fields and supported content structures expand explicitly with later feature contracts; arbitrary new fields are not silently accepted today.

The loader checks canonical locale spelling using Intl.getCanonicalLocales, duplicate identities, and membership of the declared default. Locale direction must be ltr or rtl. It does not yet generate lowercase output folders or validate hreflang coverage.

Page locale data requires title, description, date-shaped updatedAt, and exactly one of body or sections. body currently supports a nonempty paragraphs array. Sections are named object records, with section-specific schemas deferred. Calendar validity, template/body compatibility, section completeness, and rendering requirements remain Slice 3/4 checks.

Shared translated content requires summary. Optional languageName, tagline, navigation, and footer fields are defined in the schema. Navigation links choose either a page key or an explicit HTTP(S) URL and have a label. Page references are not resolved in this slice.

Markdown must exist and decode as UTF-8; its original bytes are retained as a Buffer. Frontmatter, body meaning, identity agreement, and links are intentionally not validated yet. Source loading must not be mistaken for a successful full-site validation.

## Return Value and Defaults

The returned object contains root (the real absolute website directory), config, languages, shared (keyed by locale), pages (in caller order), and sources. Each page contains key, config, content and markdown keyed by locale, and relative source paths. Source references use forward slashes. Slice 2 adds authoredConfig on the project/page and project.overrides for provenance, while keeping effective config separate. loadProject itself does not derive canonical URLs or rendered fragments.

Defaults are applied explicitly to new configuration objects:

| Field | Default |
|---|---|
| config.defaultTemplate | basic |
| config.robots | index,follow |
| page.config.template | Effective build defaultTemplate |
| page.config.related | Empty array |
| page.config.sectionOrder | Empty array |

Authored values replace only the corresponding fields. Separate files are not deep-merged. Parent defaults, resolved namespaces, relationships, and field-level provenance are Slice 2 responsibilities. Source-file provenance is available now.

## Errors and Filesystem Boundaries

Failures reject with ProjectLoadError containing a diagnostics array. Each item has code, file, field, and reason. Page and locale context are included where applicable. field is a JSON Pointer for schema errors, or an empty string for a whole-file failure. file is relative to the website root; '.' identifies root errors and '<options>' identifies invalid API options.

| Code | Meaning |
|---|---|
| E_PROJECT_ROOT | Missing, relative, inaccessible, or nondirectory root |
| E_OPTIONS | Unsupported/invalid options or unsafe selected page keys |
| E_FILE_READ | Required source missing, unreadable, or not a regular file |
| E_PATH_ESCAPE | A source path or its real target escapes the website root |
| E_ENCODING | Invalid UTF-8 |
| E_JSON_PARSE | Invalid JSON |
| E_SCHEMA | Source violates a base schema |
| E_DUPLICATE_LOCALE | Repeated declared locale identity |
| E_DEFAULT_LOCALE | Default locale absent from declarations |

Stop at the first failing source, returning all schema violations for that source. Do not claim cross-project error aggregation yet. Diagnostic reasons do not echo source values such as URL credentials. The loader verifies resolved filesystem containment before reading sources, including symlink/junction targets. It is not a sandbox against a concurrent hostile filesystem process.

This API has no write operations: it does not create dist/, .build/, manifests, templates, or a consumer website.

## Verification Evidence

Slice 1 was developed from failing loader tests and synthetic minimal, bilingual, and nested-overlay fixtures. Tests mutate isolated temporary copies, not website/ or real public output.

Historical evidence at completion of Slice 1 on Node.js v24.11.1 / Windows:

- npm run check: lint passes and all 38 tests pass (31 loader tests plus 7 existing CLI tests).
- Coverage includes malformed configuration/UTF-8, required files, unknown fields, defaults, origin normalization/rejection, locale validation, nested selection, exact Markdown bytes, source preservation, output nonmutation, and symlink escape rejection.
- At Slice 1 completion, the CLI remained help-only. Slice 2 subsequently adds inventory and inspect as documented separately.

Linux and other supported Node versions remain subject to the configured CI matrix; these local results do not claim hosted CI execution. Full pipeline and browser acceptance remain later milestone slices.
