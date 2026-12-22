# Changelog

Notable changes to Wragsite are documented here. This file follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/). Release versioning follows [Semantic Versioning](https://semver.org/), with the initial-development policy described in CONTRIBUTING.md.

## [Unreleased]

### Added

- Safe single-action item composition for native whole-card links, with resolved locale URLs, complete copy coverage and nested-link guards.
- Optional validated item IDs for static fragment navigation, retaining rendered duplicate-ID and target checks.
- Safe indexed section-paragraph fragments for custom semantic layouts, with exact once-only coverage checks and unchanged aggregate rendering.
- Backward-compatible typed inline prose, optional card/link supporting copy, examples and multiple actions, with locale-aware target validation and escaped output.
- Captured website-owned item templates with required content slots, allowing custom card markup without raw content HTML or a template language expansion.

- Nonblocking per-page/locale warnings for missing Open Graph image selection and social-image formats requiring platform review; no automatic image selection or indexing-policy change.
- Social image MIME hints and HTTPS secure URLs, authored WebPage modification dates, and operator guidance separating platform previews from search/AI crawling and production approval.

### Fixed

- Document-shell validation distinguishes contextual headers/footers (including quotation attribution) from the required single global header and footer.

## [0.1.0-alpha.1] - Unreleased

Prepared on 2026-12-17 with human-approved Alpha scope and documented limitations. Tagging, pushing and publication remain separate steps; this is not a published release date. See [release notes](RELEASE_NOTES.md).

### Added

- Backward-compatible structured section items with translated title/description, declared images and optional actions; locale-aware page fragment links in navigation, footers and actions.
- AI-operator-first authoring, command, maintenance, hosting and preview documentation; complete copyable source example and private brief/handoff recipes.
- Node.js ESM framework with locked dependencies, ESLint, automated contract/workflow tests, MIT licensing, UTF-8/LF defaults and portable filename/import conventions.
- Schema-validated website configuration, complete locale content, folder-derived nested pages, page relationships, inventory and inspection with source/default/derived provenance.
- Simple context-checked HTML templates, localized semantic navigation, canonical/hreflang/social metadata, JSON-LD and declared shared/localized assets.
- Separately authored byte-preserved Markdown companions, canonical multilingual sitemap, explicit crawling policy, and complete llms.txt/llms-full.txt discovery exports.
- Source and rendered-publication validation for identity, dates, templates, local links/fragments, assets, metadata, reachability and discovery coverage, with structured diagnostics and explicit editorial limits.
- Local build planning/application, hash-based ownership and exact adoption, staged writes, recovery journals, dead-owner recovery and explicit obsolete cleanup that preserve unrelated files.
- Configurable origin/basePath across derived public URLs and a loopback-only mounted preview with nonindexing headers and guarded public-file access.
- Website-owned English/Spanish introduction example with simple HTML, shared CSS, a conceptual illustration, companion content, Apache preview policy and consumer-owned checks.
- Independent consumer creation/maintenance, failure-preservation, recovery and private-source boundary regression coverage. Structural success does not certify facts, translations, hosting or deployment.

### Changed

- Reusable implementation lives in src/; website/ remains consumer-owned. The CLI entry is node src/cli.js, with documented npm wrappers.
- CLI usage errors exit 2 and project failures exit 1; JSON mode emits a single envelope. Silent npm invocation avoids npm banners in machine-readable output.
- Runtime contracts and operator workflows are documented without development-plan prerequisites. Contributor guidance is explicit opt-in; obsolete development scaffolding is excluded from the working distribution.
