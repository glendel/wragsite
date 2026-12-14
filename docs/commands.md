# Operator Commands

Audience: Website operators. Run commands from the clone root. The default project is website/ relative to the working directory; --project selects another source directory, not an arbitrary output destination. Check package.json for available npm scripts. There is no init, automatic translation, deploy, impact, or force-unlock command.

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

Fix the indicated website-owned source and rerun checks. Missing locale files require complete authored translations, not fallback or removal of the locale to hide a problem. Missing template helpers require supported placeholders, not a core patch. Unsupported requirements should be explained/proposed to the human. For output conflicts, locks, journals or obsolete files, follow [Publishing and Maintenance](publishing.md), preserving evidence instead of resetting state.

For E_INTERNAL or a reproducible failure on apparently valid input, preserve a minimal reproduction and report it to the human. Do not assume every failure is a content mistake or start changing the engine automatically. Ask for an explicit framework-development scope before switching roles; do not disable a validator or erase recovery evidence as a workaround.
