# Wragsite v0.1.0-alpha.1

Status: prepared, not tagged or published. Alpha scope and limitations were approved on 2026-12-17; Git tagging, pushing and publication require a separate step. Package version is 0.1.0-alpha.1 and npm publication remains disabled with private=true.

## Purpose

Wragsite is an AI-operated framework for information-first multilingual static websites. Humans provide direction, authoritative facts and approvals; their assistant maintains structured JSON, rich Markdown, HTML templates and assets through deterministic tools. Wragsite does not contain an LLM or replace the assistant's harness.

The intended Alpha workload is basic informational websites, particularly one-to-five pages with complete authored translations. Five is an exercised workload, not a hard page limit. This is a prerelease: contracts may change, and framework updates require deliberate compatibility review and adoption.

## Included

- Folder-derived pages, complete locale registries and mandatory separately authored Markdown companions; missing required translations fail rather than silently falling back.
- Simple context-checked HTML templates, structured section items, declared assets and locale-aware page/fragment links.
- Static HTML with canonical/hreflang/social metadata and generic JSON-LD, canonical multilingual sitemap, robots.txt, llms.txt and complete llms-full.txt.
- Read-only inventory, provenance inspection, source/rendered validation and exact build plans with structured diagnostics.
- Ownership-aware local builds, exact explicit adoption, edited-output protection, retained obsolete paths, bounded cleanup and interrupted-operation recovery.
- Permanent AI operator documentation, a copyable starter, consumer-owned guidance/checks, private brief/handoff recipes and loopback-only static preview.

## Getting Started

Tag-based installation becomes available only after the separately authorized tag and push. Until then, use an authorized local checkout; do not assume the remote already contains this prepared version.

After publication of the tag:

```bash
git clone --branch v0.1.0-alpha.1 git@github.com:glendel/wragsite.git my-website
cd my-website
npm ci
npm run help
npm run --silent inventory -- --json
npm run --silent validate -- --rendered --json
npm run --silent build -- --dry-run --json
```

Use a supported Node.js version from package.json: Node 22.13+ within Node 22, or Node 24+. Begin the assistant at [AGENTS.md](AGENTS.md) and the [Operator Manual](docs/README.md). The complete [starter walkthrough](docs/getting-started.md) is an isolated exercise, not permission to overwrite the included demonstration.

A clone includes an existing English/Spanish website, not a blank canvas. Agree on the human's scope and deliberately adapt website-owned guidance, facts, content, configuration, templates, assets, checks, hosting and review records. Do not inherit example approvals or change the engine for a brand. Review the plan before applying build. Follow the permanent preview and hosting procedures before preparing delivery. No npm publication or request-time Node application server is required.

## Verification Evidence

The readiness pass used a fresh independent clone of source revision 92f55387d91523b90af981c8257353ba76698c32 on Windows with Node v24.11.1/npm 11.6.2. Installing the committed lockfile from cached packages succeeded. ESLint and all 301 upstream tests passed, with no failures or skips.

The documented starter produced seven files with byte-preserved Markdown/CSS, deterministic repeated builds and no modification to the included demo. The bilingual demo produced ten deterministic generated files; manual hosting bytes survived repeat builds. Its hashes matched the original checkout's read-only build plan. The documented preview CLI served the starter's seven public paths with nonindexing/no-store headers, rejected sampled hidden/missing paths and supported HEAD without a body.

Synthetic one/two/five-page tests and the real SOSIP bilingual homepage pilot provide complementary evidence. These results do not certify every domain, scale, runtime, browser or hosting platform. Final prepared-version verification is reported separately from this historical readiness revision; a changed package version alone is not new verification evidence.

## Known Limitations

- No embedded assistant, automatic translation, semantic freshness/impact engine, retrieval database, visual CMS, backend forms, plugin system, deployment integration or automatic framework updater.
- No automatic asset fingerprinting. Existing contracts support operator-managed versioned source filenames. No sitemap splitting/index generation; overflow fails rather than emitting partial output.
- Standalone Markdown is byte-preserved. Assistants deliberately maintain factual/translation agreement and authored canonical/backlinks when changing the website's origin or basePath.
- Only the complete AI-guide byte limit has generic advisory enforcement; other configured byte budgets require meaningful website-owned checks.
- Validation does not certify facts, translation quality, media decoding, CSS/JS resource graphs, external availability, accessibility, performance scores, search ranking or AI indexing/citation/adoption.
- .htaccess synchronization is manual after inspection. Build does not copy it automatically; local preview does not execute Apache rules. Host-root robots, cache variants, error handlers, redirects and indexing need scoped host review. Noindex is not authentication.
- Cold-network installation, Linux/Node 22, hosted CI and a fresh full browser/accessibility audit were not reverified in this Windows/Node 24 readiness pass. No third-party security or legal certification is claimed.

## Pilot and Approval Boundaries

The SOSIP pilot exercises one real bilingual skeleton-based homepage and subdirectory staging, not a completed client-approved launch. Final facts, Spanish/English editorial review, official media/logo, manual acceptance and production promotion remain separate consumer decisions. Sampled hosting-header exceptions remain host-specific follow-ups, not a demonstrated framework defect or permission for a global CDN purge.

This Alpha scope accepts those documented framework limitations without claiming SOSIP acceptance. Preparing source metadata does not tag, push, publish, enable production indexing or authorize changes to a remote website. No additional feature or CI/npm project is a prerequisite added by these notes.

## License

The framework uses the [MIT License](LICENSE). Website content and media retain their separate ownership and permission requirements. Preserve framework and third-party notices.
