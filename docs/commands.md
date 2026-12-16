# Operator Commands

Audience: Website operators. Examples and npm scripts assume the clone root as the working directory. The default project is website/ relative to the caller's working directory; --project selects another source directory, not an arbitrary output destination. From another directory, use the absolute path to src/cli.js and an explicit absolute --project so neither the CLI nor the consumer is guessed. Run npm scripts from the clone root. Check package.json for available scripts. There is no init, automatic translation, deploy, impact, or force-unlock command.

```bash
npm ci
npm run help
npm run --silent inventory -- --json
npm run --silent inspect -- --page index --locale en --json
npm run --silent validate -- --json
npm run --silent validate -- --rendered --json
npm run --silent build -- --dry-run --json
```

Use the actual declared locale/page in inspect. npm ci installs the committed lockfile; it is setup, not a content or output command. Do not update dependencies to solve an authoring error. Read [Authoring](authoring.md) and website guidance before replacing content.

## Side Effects and Options

| Command | Effect | Supported Command Options |
|---|---|---|
| inventory | Read-only pages/locales/routes/relationships; not full validation | --project, --origin, --json, --help |
| inspect | Read-only resolved page and source/default/derived provenance | --page and --locale required; --project, --origin, --json, --help |
| validate | Read-only whole-source checks | --rendered adds in-memory full output checks; --project, --origin, --json, --help |
| build | Writes validated local output by default | --dry-run is read-only; --project, --origin, repeatable --adopt path=sha256, --json, --help |
| clean | Read-only obsolete-output plan by default | --apply writes; --dry-run, --project, --origin, --json, --help |
| recover | Read-only interrupted-operation report by default | --apply writes; --token only with apply; --dry-run, --project, --json, --help |

--help is plain text and cannot be combined with --json. Other options cannot repeat. --dry-run and --apply cannot combine; --apply is not a build flag. --page/--locale do not select partial validation/builds. --rendered belongs only to validate; --origin is not accepted by recover. Use HTTP(S) origin-only overrides, not full mounted URLs. Unknown/ambiguous options fail rather than being guessed.

The separate preview tool serves an already built artifact on loopback only; it does not interpret Apache rules or build on requests. See [Local Preview](local-preview.md) for --root, --port and --base-path. npm run lint, npm test, and npm run check are verification commands; they do not authorize code changes or weaken website policy. Tests use disposable fixture copies. Never apply builds to committed fixture directories.

## Diagnostics

Direct node invocation (node src/cli.js ...) or silent npm gives one JSON stdout envelope: ok, command, data for successful operations/reports, and diagnostics on failure. A failing validation may include its report in data. Human-mode warnings/diagnostics go to stderr; JSON mode retains warnings in data without mixing parser/progress text into the stream. Exit 0 means command success, 1 means project/content/output/state failure, 2 means invalid command usage.

Diagnostics identify code, relative file, field, reason, and page/locale where applicable. Source files may stop loading at the first invalid file while reporting its schema errors; this is not a guarantee to enumerate every problem at once. Inventory/inspect may still work when deeper validation fails. Source-only success does not certify rendered links; use validate --rendered. No command certifies facts or translations, remote URL availability, arbitrary CSS/JS links, accessibility, or production readiness.

### Failure Triage

| Diagnostic | Next Bounded Action |
|---|---|
| E_FILE_READ, E_ENCODING, E_JSON_PARSE, E_SCHEMA | Inspect the named source and field, exact casing and required locale. Repair the authored input without altering output ownership or dropping a locale to hide missing content. Parser diagnostics intentionally omit raw source values. |
| E_DATE, E_FRONTMATTER, E_MARKDOWN_IDENTITY | Correct the calendar date or companion metadata against the accepted page identity. Preserve rich prose and deliberate canonical/backlinks; do not replace a translation with fallback text. |
| E_TEMPLATE_REQUIRED, E_TEMPLATE_VALUE | Compare the named consumer template with supported slots/namespaces and the public example. Repair that source template, not the engine. |
| E_ASSET, E_ASSET_PATH, E_OUTPUT_LINK, E_OUTPUT_FRAGMENT, E_OUTPUT_ID | Inspect declared resource paths and actual planned page/fragment identifiers. Fix the source reference or duplicate ID, then rerun rendered validation. Hosting rewrites do not repair an invalid publication plan. |
| E_BUILD_CONFLICT | Preserve the existing unowned target. Collect its path/hash and purpose, then ask for the applicable ownership/adoption decision; identical bytes are not permission to adopt. |
| E_OUTPUT_CHANGED | Preserve the modified/missing owned-file evidence and agree how to reconcile it. A validated source is not permission to overwrite or clean someone else's output edit. |
| E_BUILD_LOCK, E_BUILD_PENDING, E_BUILD_RECOVERY | Stop applying builds/cleanup; inspect recover --dry-run and follow [recovery safeguards](publishing.md#interrupted-builds-and-recovery). A live or uncertain owner is never unlocked. Recovery can be inspected while website source is invalid. |
| E_BUILD_STATE, E_PATH_ESCAPE, E_SYMLINK, E_FILENAME_CASE, E_ROUTE, E_OUTPUT_COLLISION | Preserve evidence. For source-path mistakes, correct the named consumer path/reference using the portable naming rules. For private-state or ownership inconsistencies, stop for authorized maintainer investigation; do not edit records or disable containment checks. |

Keep the original command, project/origin selection, exit code, diagnostics and relevant source/output/state hashes in private notes before repairing a failure. Record the actual repair and rerun source/rendered validation and a fresh build dry-run. Recovery or adoption application requires its own applicable approval; a diagnostic or suggested command does not supply it. Do not repeatedly apply an operation until it happens to pass, erase state, or publish a partially updated artifact after interruption. See [Publishing and Maintenance](publishing.md) for the ownership/recovery procedure.

Fix the indicated website-owned source and rerun checks. Missing locale files require complete authored translations, not fallback or removal of the locale to hide a problem. Missing template helpers require supported placeholders, not a core patch. Unsupported requirements should be explained/proposed to the human. For output conflicts, locks, journals or obsolete files, follow [Publishing and Maintenance](publishing.md), preserving evidence instead of resetting state.

For E_INTERNAL or a reproducible failure on apparently valid input, preserve a minimal reproduction and report it to the human. Do not assume every failure is a content mistake or start changing the engine automatically. Ask for an explicit framework-development scope before switching roles; do not disable a validator or erase recovery evidence as a workaround.
