# Foundation Roadmap

Audience: explicit framework-development sessions only. This roadmap is temporary scaffolding, not instructions for operating a website. Remove it after durable guidance is migrated and verified under the next milestone; Git history retains development planning.

## Active Development Milestone

[Basic Website Alpha Readiness](development/alpha-readiness-milestone.md) focuses on operator/contributor documentation separation, self-contained onboarding, one-/two-/five-page creation, routine maintenance, and failure/recovery hardening. Slices 0 through 5 are complete; Slice 6 is next. The operator route, executable onboarding, creation/maintenance proofs, corrected/rechecked handoff and bounded failure/recovery evidence are in place. The final gate removes superseded scaffolding, including this roadmap and the milestone itself, after testing the retained operator-only path. CI remediation, npm publication, release tagging, and new advanced features are outside scope.

## Completed in the Scaffold

- Node.js ESM package and ESLint flat configuration.
- Framework/website ownership boundary and clone-based starting model.
- Assistant entry points, architecture, and workflows.
- Mandatory llms.txt and llms-full.txt contracts.
- Help command that describes the actual implementation status.
- MIT license metadata, contribution standards, and an unreleased changelog.
- Executable CLI contract tests and cross-platform CI configuration.

## First Website: Local Acceptance Complete

Follow [First Successful Website](first-website-milestone.md) for the ordered slices and acceptance criteria. Slices 0 through 8 have local technical evidence, including the real bilingual demo, browser review, independent en/fr consumer, and fresh-checkout reproduction with locked dependencies. See [Milestone Acceptance](milestone-acceptance.md) and [Demo Review](demo-review.md). Human editorial approval, failed/deferred hosted CI, host-policy follow-ups, and production promotion remain outstanding. Hosting deployment remains external; this is not a release or production-readiness announcement.

This milestone connects the information model and publishing engine to a real consumer rather than postponing all consumer work until the broader framework is complete.

## Capability Track: Inspectable Information Model

Implement focused schemas, project loading, page discovery, route/locale rules, inventory, inspection with provenance, and structured diagnostics. Test minimal pages, nested containers, invalid relationships, and complete locale requirements.

## Capability Track: Static Publishing

Implement simple HTML rendering, unchanged Markdown copies, assets, sitemap, robots, llms.txt, and llms-full.txt. Add rendered-link validation, staged output, ownership manifests, recovery, and explicit cleanup. Test deterministic bytes and output preservation.

## Later Milestone: Assistant Maintenance

Implement freshness metadata, impact reports, handoff guidance, and a human review summary. Keep editorial concerns nonblocking and structural errors blocking.

## First Consumer and Reuse Proof

Implement the selected Wragsite introduction/demo within the active milestone. Demonstrate clone-to-website operation and an independent synthetic consumer without core customization, then review performance, accessibility, translations, and hosting assumptions. A complete documentation website and OpenMAS migration remain later possibilities.

## Future Capability: Sitemap Scaling

Support configurable sitemap organization across Wragsite consumers, automatic splitting when protocol limits require it, and sitemap_index.xml whenever multiple sitemaps are emitted. An explicit index-from-start option may be useful; an extra index is not mandatory for every small website. Preserve complete canonical/locale coverage, deterministic output, validated index references, origin/basePath handling, and discovery references to the selected entry point. This is planned, not implemented; current single-file overflow fails rather than silently omitting URLs. No new configuration keys are accepted until the contract is implemented and tested.

An index does not repair HTTP/www redirects, a checker's unknown discovery assumptions, or browser XML presentation. Host-root coordination across independent websites stays under host-owner control. This capability is deferred beyond the first-website milestone, not a Slice 7 or Slice 8 prerequisite.

## Other Deferred Decisions

Package distribution, stable naming, release update mechanics, optional semantic retrieval, domain extensions, advanced templates, and deployment integration. None should be disguised as an implemented capability.
