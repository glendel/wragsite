# Changelog

Notable changes to Wragsite are documented here. This file follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/). Release versioning follows [Semantic Versioning](https://semver.org/), with the initial-development policy described in CONTRIBUTING.md.

## [Unreleased]

### Added

- End-to-end failure preservation, dead-owner CLI recovery with invalid source, tampered-evidence refusal and private-source exclusion tests, plus an operator failure-triage reference with explicit approval boundaries.

- Multilingual maintenance lifecycle regression coverage for shared edits, page addition/rename/removal, safe obsolete cleanup, complete locale addition and URL migration, plus practical operator maintenance and handoff consistency guidance.

- Documentation-only creation proofs for one-, two-, and five-page websites, with independently authored regression sources, complete multilingual discovery, source preservation, and representative responsive/keyboard review. No core customization or new dependency is required.

- Complete copyable one-page operator example, an exact-source CLI walkthrough with failure-preservation tests, and private brief/handoff recipes. No scaffold command, runtime dependency, or core customization is required.

- Operator-first instructions and current authoring/command/publishing references, with an explicit contributor role switch and transitive documentation-routing regression checks. Historical sources are labelled and inventoried for later removal rather than required by website operators.

- Slice 8 independent English/French consumer acceptance tests across root/nested mounts, complete discovery, unchanged Markdown, deterministic builds, private-source exclusion, source/output preservation, and invalid-change protection. No core or dependency changes are required.
- Local milestone acceptance report with a fresh locked-dependency checkout, byte-identical demo reproduction, explicit AI-operator guidance, and outstanding human/hosted-CI boundaries.

- Generic basePath support across routes, assets, metadata, sitemap, Markdown discovery, and both AI guides, with strict link validation and a warning about host-root robots policy. Physical dist layout and existing hosting-file ownership are unchanged.
- Mounted local previews and an AI-operated hosting workflow, plus website-owned Apache preview configuration for the requested todoenunico.com/wragsite target. Remote deployment is still external.

- Slice 7 review report with actual build determinism, desktop/mobile/browser observations, measured file sizes, explicit pending human approval, and the failed/deferred hosted CI result. Slice 8 remains the final independent-consumer acceptance step.
- Slice 7 dependency-free local static preview with loopback binding, nonindexing headers, guarded public-file access, and HTTP/content-type regression checks.
- Slice 7 website-owned bilingual demonstration: complete JSON/Markdown, localized HTML templates, shared CSS, a compressed conceptual visual, explicit preview policy, and website-owned acceptance checks without core customization. Generated dist/ is ignored and rebuilt from tracked sources.
- Slice 6 build/clean/recover commands and npm scripts, with no-write planning, repeatable exact adoption approvals, explicit cleanup/recovery application, machine-readable summaries, and no implicit deployment.
- Slice 6 local publishing APIs with hash-based ownership/adoption, staged writes, backups and recovery journals, process-interruption recovery, explicit obsolete cleanup, and failure-preservation tests. No hosting deployment is performed.
- Slice 6 guarded filesystem/state primitives: fixed sibling output paths, strict ownership/journal schemas, exact-case and symlink/junction protection, and exclusive token-checked writer locks without age-based expiration.
- Slice 5 publication preparation/validation and opt-in validate --rendered: complete planned-file checks, parsed HTML/Markdown fragments, local asset/link checks, sitemap coverage, metadata identity, locale-local reachability, and source-versus-output reports. No disk publication is performed.
- Slice 5 in-memory publication inventory and discovery exports: canonical multilingual sitemap, explicit crawling policy, unchanged Markdown companions, complete llms.txt/llms-full.txt coverage, and scoped aggregate links/anchors with advisory size warnings.
- Slice 4 in-memory HTML assembly, localized navigation and machine links, canonical/language/social metadata, common JSON-LD, deterministic captured asset plans, and document/collision regression checks.
- Slice 4 template/preparation primitives: context-checked interpolation, branded HTML fragments, safe JSON-LD serialization, captured source snapshots, localized labels, and explicit stylesheet/script declarations.

- Slice 3 source-validation API with calendar/layout checks, parsed Markdown/YAML identity and backlinks, explicit image/file asset scopes, local reference checks, and nonblocking review boundaries.
- Maintained YAML, Markdown, and HTML parsers plus synthetic template fixtures and source-validation regression tests.
- Read-only validate CLI with source-stage reports, stable exit codes, parser-safe JSON envelopes, and whole-project validation. Rendered outputs and editorial quality remain explicitly uncertified.

- Node.js ESM foundation with ESLint, dependency lockfile, and a combined check command.
- Clone-based core/website ownership boundaries and assistant entry points.
- Architecture and workflows covering multilingual static publishing, Markdown companions, llms.txt, and llms-full.txt.
- CLI help with explicit failure for unsupported arguments.
- Automated CLI contract tests and Windows/Linux CI configuration.
- MIT license, contribution guidelines, and documented compatibility expectations.
- UTF-8/LF editor defaults, Git text attributes, and Linux-compatible development guidance.
- A sliced implementation milestone for the first bilingual Wragsite introduction/demo, including safety, discovery, and reuse acceptance criteria.
- Slice 1: a read-only project-loading API with Ajv base schemas, explicit page selection, validated configuration/defaults, source provenance, and structured diagnostics.
- Synthetic minimal, bilingual, and nested-page fixtures with loader tests for malformed inputs, locale requirements, path containment, source preservation, and unchanged Markdown bytes.
- Slice 2: deterministic discovery, derived HTML/Markdown routes, parent/related/navigation resolution, and read-only inventory/inspection with source/default/derived provenance.
- Exact-case source checks across platforms, page-tree symlink rejection, reserved output planning, and command tests including silent npm JSON output.

### Changed

- Move the reusable implementation from framework/ to src/ and update the CLI path, tests, and guidance. Direct callers should use node src/cli.js; npm run help is unchanged.
- Document module naming, explicit ESM import extensions, fixture placement, and responsibility-based source organization.
- CLI usage errors now exit 2; project failures exit 1. JSON mode emits a single success/error envelope. Call npm scripts with --silent to suppress npm banners in machine-readable output.
