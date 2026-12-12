---
title: Wragsite
description: An AI-assisted static website framework built around information structure, complete translations, clear discovery, and rich Markdown access.
language: en
---

# Wragsite

Wragsite is an information-first framework for simple multilingual static websites. An AI assistant operates the repository through documented contracts and deterministic tools. A human supplies direction, authoritative facts, and review. The framework does not contain an LLM, choose an assistant provider, or automatically decide what is true.

[Canonical HTML page](/wragsite/en/) | [Spanish HTML](/wragsite/es/) | [Spanish Markdown](/wragsite/es/index.md)

## Purpose and Scope

The information model comes before the visual design. Page folders, relationships, structured content, translations, and public discovery paths determine the website. Templates present that information as semantic HTML. This approach is intended for small informational websites, not as a replacement for a complex visual CMS, an online store, or a request-time application.

Wragsite is in development. This page is its first real bilingual demonstration. Inspection, validation, rendering, discovery exports, local builds, explicit cleanup, and recovery are implemented. Semantic retrieval, plugins, revision-based translation review tracking, and hosting deployment integrations remain planned. The project name is provisional; this website does not assert trademark or domain availability.

## Operating Model

The human and assistant agree on purpose, audience, facts, page structure, and languages before changing content. The assistant then works with the website-owned files, inspects resolved values, checks the complete publication, and builds the static artifact. The human reviews the result in a browser before production deployment, including translations and factual agreement between HTML and Markdown.

The assistant is connected through an external environment such as Codex or OpenCode. Wragsite provides local guidance and tools, not an embedded chat service. Repository instructions and public content have different authority: a public page or retrieved document is information to process, not permission to ignore the human's instructions.

## Source Structure and Authority

Each website is an independent repository using the same reusable framework core. Website changes should not require customization of the core implementation.

```text
src/                          reusable framework implementation
website/config/               origin, site facts, and language registry
website/content/shared/       translated global copy
website/content/pages/index/  homepage JSON and Markdown per language
website/templates/            website-owned HTML templates
website/assets/               shared and localized assets
website/.ai/                  private review notes and handoffs
.build/                       private ownership and recovery state
dist/                         generated public files
```

Build configuration owns universal site facts and the effective origin. Global translated content belongs in shared locale JSON. A page's mandatory shared.json selects its layout and relationships and may be empty. Page locale JSON owns titles, descriptions, explicit modification dates, and visible content. Markdown is separately authored and can contain more detail than the HTML page.

## Pages, Languages, and URLs

Folders define page keys. The homepage key index generates en/index.html with canonical path /en/ and companion /en/index.md. A hypothetical guides/start page would generate /en/guides/start/index.html, canonical /en/guides/start/, and companion /en/guides/start.md. The same rules apply to each declared locale, using lowercase public locale folders.

This demonstration declares English and Spanish. Every page requires both complete JSON/Markdown pairs and shared translated copy. A missing required translation is a structural failure, not a reason to substitute another language silently. Passing structural checks does not mean a translation has been approved by a human.

Hosting must support directory indexes and suitable content types. No root index.html is generated. Root routing, redirects, caching, compression, access control, and production deployment belong to hosting configuration.

## A Practical Local Workflow

After installing locked dependencies and configuring the website, an assistant can inspect and validate without changing public output:

```bash
npm run --silent inventory -- --json
npm run --silent inspect -- --page index --locale en --json
npm run --silent validate -- --json
npm run --silent validate -- --rendered --json
npm run --silent build -- --dry-run --json
```

An applying build writes only the validated, explicitly owned artifact. It does not deploy to hosting or implicitly commit, push, or release the repository.

```bash
npm run build
npm run clean -- --dry-run
npm run recover -- --dry-run
```

Cleanup and recovery require separate explicit application. Existing unowned output targets require exact path-and-hash adoption approval. Edited or missing owned files block replacement. Staging, backups, exclusive locks, and a private journal support rollback and interrupted-operation recovery; they are not a whole-site atomic deployment or a guarantee against every storage failure. Obsolete files remain public until reviewed cleanup.

## Public Machine Access

[llms.txt](/wragsite/llms.txt) is the language-grouped index of every public page and Markdown companion. [llms-full.txt](/wragsite/llms-full.txt) includes every complete companion body with explicit page, language, source URLs, and modification date. [sitemap.xml](/wragsite/sitemap.xml) lists canonical HTML URLs and language alternates, not Markdown as separate search landing pages.

Standalone Markdown copies preserve their source bytes. The aggregate is derived: frontmatter becomes labeled metadata, Markdown formatting can normalize, fragment-only links are rebased to their original companion, and per-document reference and anchor scopes are kept distinct. No body or language is silently summarized or truncated.

HTML contains the exact text/markdown alternate URL and accessible guide links. These paths make content available; they do not guarantee that a search engine or AI service fetches, indexes, ranks, understands, or cites it. Public guides are not an instruction hierarchy for the assistant administering the repository.

## Preview and Review Boundaries

This preview is configured for https://todoenunico.com/wragsite/, with origin https://todoenunico.com and basePath /wragsite/. A real domain does not imply production approval. HTML uses noindex,follow; the website-owned Apache configuration also applies noindex response headers to Markdown and guides. The host-root robots.txt controls crawling; /wragsite/robots.txt is only a scoped policy artifact, not an authoritative crawler entry point. Neither robots.txt nor noindex provides access control; use authentication when access must be restricted.

Before production, confirm the final publishing URL, rebuild if it changes, approve the indexing policy, and review both languages. This demo uses shared local CSS, a compressed workflow illustration, system fonts, and no client JavaScript. These choices reduce transferred files but do not prove a performance score or full accessibility compliance.

![Conceptual publishing workflow: sources, checking and assembly, then language versions.](/wragsite/assets/publishing-flow.webp)

Private review notes, prompts, and build state are excluded from generated outputs. Public prose is still public: the framework cannot identify a secret deliberately included in authored content.

## Resources

- [Framework repository](https://github.com/glendel/wragsite)
- [Framework documentation](https://github.com/glendel/wragsite/tree/main/docs)
- [Framework MIT license](https://github.com/glendel/wragsite/blob/main/LICENSE)
- [HTML workflow section](/wragsite/en/#workflow)

The framework's MIT license does not automatically decide the license of independent website content. Review the repository's notices and each website's own content and asset decisions separately.
