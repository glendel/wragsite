# Foundation Roadmap

## Completed in the Scaffold

- Node.js ESM package and ESLint flat configuration.
- Framework/website ownership boundary and clone-based starting model.
- Assistant entry points, architecture, and workflows.
- Mandatory llms.txt and llms-full.txt contracts.
- Help command that describes the actual implementation status.
- MIT license metadata, contribution standards, and an unreleased changelog.
- Executable CLI contract tests and cross-platform CI configuration.

## Active Milestone: First Successful Website

Follow [First Successful Website](first-website-milestone.md) for the ordered slices and acceptance criteria. The selected first scenario is Wragsite's own introduction/demo, one logical landing page in en and es. Slices 0 through 5 are complete, including discovery exports and in-memory publication validation. Slice 6 (safe staged publishing, ownership, recovery, and cleanup) is next. See [Publication Validation](publication-validation.md), [Discovery Exports](discovery-exports.md), [Project Rendering](project-rendering.md), and [Source Validation](source-validation.md) for contracts and evidence.

This milestone connects the information model and publishing engine to a real consumer rather than postponing all consumer work until the broader framework is complete.

## Capability Track: Inspectable Information Model

Implement focused schemas, project loading, page discovery, route/locale rules, inventory, inspection with provenance, and structured diagnostics. Test minimal pages, nested containers, invalid relationships, and complete locale requirements.

## Capability Track: Static Publishing

Implement simple HTML rendering, unchanged Markdown copies, assets, sitemap, robots, llms.txt, and llms-full.txt. Add rendered-link validation, staged output, ownership manifests, recovery, and explicit cleanup. Test deterministic bytes and output preservation.

## Later Milestone: Assistant Maintenance

Implement freshness metadata, impact reports, handoff guidance, and a human review summary. Keep editorial concerns nonblocking and structural errors blocking.

## First Consumer and Reuse Proof

Implement the selected Wragsite introduction/demo within the active milestone. Demonstrate clone-to-website operation and an independent synthetic consumer without core customization, then review performance, accessibility, translations, and hosting assumptions. A complete documentation website and OpenMAS migration remain later possibilities.

## Deferred Decisions

Package distribution, stable naming, release update mechanics, optional semantic retrieval, domain extensions, advanced templates, and deployment integration. None should be disguised as an implemented capability.
