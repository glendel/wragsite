# Wragsite Architecture

Audience: Explicit framework-development work only. This retained historical/engineering reference is not website-operator authority and may contain outdated stage descriptions or future proposals. Use the [Operator Manual](README.md) for current supported website behavior. Transfer any remaining durable knowledge before removing this source under the maintainer migration plan; do not require it for website administration.

Status: Working foundation draft. This incorporates the accepted reusable-framework direction after the OpenMAS V3 draft. Contracts here describe intended behavior, not implemented features.

## 1. Product and Distribution

Wragsite equips AI assistants to create and administer structured multilingual information websites. The human communicates intent and reviews the website. The assistant manages source content through documented guidance and deterministic tools.

Information architecture, facts, relationships, and translations drive HTML presentation. The system remains small: Node.js ESM, JSON, separately authored Markdown, simple HTML templates, and static files. No embedded LLM, database, visual editor, or RAG service is initially required.

Initially, clone this repository for each independent website. src/ remains the shared, versioned core; website/ is project-owned. Website tasks must not modify core code. Framework releases are adopted deliberately, preserving project files. Selective core updates must be documented; blindly pulling upstream over a customized clone is not the update strategy. A separately distributed package can be introduced later without changing the ownership boundary.

## 2. Layout and Source Authority

```text
src/                          reusable engine and CLI
docs/                         reusable assistant workflows and architecture
website/
  AGENTS.md                   local entry point and website-specific guidance
  config/build.json           origin, site facts, defaults, budgets
  config/languages.json       complete locale registry
  content/shared/en.json      global translated copy
  content/pages/index/        homepage
    shared.json               mandatory; may be {}
    en.json                   localized HTML data
    en.md                     rich, separately authored companion
  content/pages/guides/start/ nested page example
  templates/                  project-owned page and section HTML
  schemas/                    project-owned content extensions
  assets/shared/              universal assets
  assets/en/                  localized assets
  .ai/                        private reviews, dependency metadata, handoffs
.build/                       generated private indexes, staging, manifest
dist/                         public deployable output
```

Private guidance and review records are never copied wholesale to dist/. Domain-specific schemas and templates remain project-owned. Core base schemas validate common contracts without embedding a business domain.

## 3. Pages, Locales, and Routes

A directory with shared.json is a page; directories with only child directories are containers. Locale files without shared.json signal an incomplete page and fail validation. The relative folder path is the page key. Require the top-level index page; reserve nested index segments to avoid ambiguous outputs.

Use lowercase ASCII route segments containing letters, digits, and internal hyphens. Reject traversal, unsafe symlinks, reserved assets paths, and output collisions. The filename supplies the locale, using BCP-47 identities such as en and es-CO; derive output locale folders in lowercase.

| Page key | HTML file | Canonical path | Markdown file |
|---|---|---|---|
| index | dist/en/index.html | /en/ | dist/en/index.md |
| hello-world | dist/en/hello-world/index.html | /en/hello-world/ | dist/en/hello-world.md |
| guides/start | dist/en/guides/start/index.html | /en/guides/start/ | dist/en/guides/start.md |

Every declared locale requires shared content and each page's JSON/Markdown pair. Missing required content fails. No silent fallback translates or substitutes English under another language URL. Review-needed but structurally complete content can build for human review.

Only global artifacts live at the dist root: assets/, sitemap.xml, robots.txt, llms.txt, llms-full.txt, and manually maintained server configuration. Localized artifacts live under dist/{locale}/.

## 4. Information Model and Composition

Origin and universal site facts belong in build configuration. Locale identities belong in languages configuration. Global translated copy belongs in content/shared/{locale}.json. Page shared.json selects structure, parent/related relationships, and nontranslated facts. Page locale JSON holds title, description, updatedAt, body or sections, localized alt text, and optional social copy.

Keep separate resolved namespaces: site.config, site.content, language, page.key, page.config, page.content, derived, and rendered. No unrestricted deep merging. URLs and output paths are derived rather than repeated across files. Define field-specific defaults; arrays are complete values, not positional merges.

With empty shared.json, use the basic template and localized body.paragraphs. A landing template requires an explicit sectionOrder and matching localized sections. Reject ambiguous body-plus-sections content for the chosen layout. Website templates are owned by the website; rendering and escaping belong to the core.

Relationships use page keys. Reject missing references, parent cycles, and self-relations. Default the parent to the nearest ancestor page or index. Navigation and related links resolve to the current locale. Containers do not imply pages or breadcrumb destinations. Every page must be reachable through the site's link graph.

## 5. HTML, Metadata, and Structured Facts

Render essential content as static semantic HTML with real links, meaningful headings, language/direction, canonical, locale alternates, social metadata, and appropriate JSON-LD. Simple dotted placeholders and small rendering helpers are sufficient. Escape content; allow raw fragments only from trusted rendering helpers. Reject missing placeholders, unsafe URL schemes, and arbitrary template execution.

Generate common organization/site/page/breadcrumb graphs from factual inputs. Specialized domain entities require explicit facts and schema support. No hardcoded product identities or invented claims in core. Metadata and structured facts must agree with public content.

Pretty URLs are a consistency choice, not a guarantee of ranking. SEO/GEO support means clear, useful, accessible information and discovery paths. External crawlers decide what to index, interpret, or cite.

## 6. Markdown and AI Discovery

Every page/locale has a separately authored Markdown companion that may expand on the HTML with definitions, examples, limitations, and references. Require frontmatter title, description, and language, matching the page identity. If canonical is authored, validate it against the derived HTML URL. Require a meaningful body and canonical HTML backlink. Copy source bytes unchanged after validation.

Use root-relative or absolute same-site Markdown links; source-relative paths differ from output locations. Parse links and frontmatter with maintained libraries. Mechanical checks verify identity and links; assistant review verifies factual consistency.

HTML announces its exact Markdown URL using a text/markdown alternate link. Use ordinary accessible links to the global guides, supplementing machine metadata. A link declaration cannot guarantee crawler adoption.

Mandatory generated global files:

- sitemap.xml: canonical HTML pages in all declared locales, reciprocal alternates, and explicit updatedAt-derived lastmod.
- robots.txt: configured public crawling policy and sitemap reference.
- llms.txt: concise default-locale overview, official resources, and language-grouped links to every Markdown companion and canonical HTML page.
- llms-full.txt: complete expanded public content export described below.

## 7. llms-full.txt Contract

Generate a UTF-8 Markdown-style text file from all published companions in every declared locale. Include a site title, concise overview, and linked table of contents, then one clearly bounded section per page/locale. Each section identifies page key, locale, canonical HTML URL, original Markdown URL, and updatedAt.

Preserve each companion body in full. Parse frontmatter into a labeled metadata block instead of embedding nested frontmatter delimiters as if they described the whole export. Keep standalone .md copies unchanged. The aggregate is derived output, not a second manually authored source.

Order locales by registry order and pages by stable page key, with index first. Boundaries and identifiers must make repeated headings and language changes understandable. Include every published page; do not silently truncate, summarize, or omit languages to satisfy a size budget. Warn on aggregate size growth. If consumers later need split exports, introduce explicit linked parts while retaining a clear global entry point.

Markdown-relative resources must not break in the root-level aggregate: same-site links are already absolute or root-relative by contract. Validate links in the aggregate too. Private review data, prompts, and internal guidance are excluded.

Both global files link to one another. Neither is an instruction hierarchy for the operating assistant, an access-control mechanism, or a guarantee that any AI service reads them.

## 8. Freshness and Assistant Knowledge

Maintain private review metadata for translations and HTML/Markdown agreement. Record which source revision was reviewed, not only a calendar date. Changed dependencies mark affected content for review. Hashes detect changes, not semantic correctness.

Use explicit per-locale updatedAt for meaningful publication changes; never fabricate modification dates from build time. Review status remains nonblocking for structurally valid output and appears in a report for staging/human review. Humans decide when to promote content to production outside the framework.

Provide generated inventories and indexes to explain pages, relationships, locales, assets, and dependencies. Inspection exposes effective values with provenance. Impact reports distinguish exact dependencies from possible prose references. Start with structured indexes and text search. Named shared facts are optional where actual duplication warrants them.

AGENTS.md links to framework guidance and local website guidance. Workflows are harness-neutral. Handoffs record objectives, decisions, affected files, checks, and remaining work without depending on a particular chat history.

## 9. Deterministic Tools and Output Protection

Implemented commands: inventory, inspect, validate, build, clean, and recover. Validation is source-only by default with opt-in --rendered publication checks. Build writes local output; clean/recover default to dry-run. In-memory APIs remain available. See publication-validation.md and safe-publishing.md. Impact analysis remains planned. Supply readable and JSON diagnostics with page, locale, file, field, and reason.

Validate all required sources and output relationships before promotion. Stage rendering outside dist/. Record generated paths and hashes in a private manifest. Preserve unowned files and manually maintained .htaccess/assets. Explicit adoption is required before claiming existing outputs. Detect modified generated files and concurrent builds.

Failed validation leaves previous output untouched. Promotion uses backups and a recovery journal; multi-file publishing is not claimed to be whole-site atomic. Report recovery failures. Obsolete owned files remain tracked until reviewed cleanup; never wipe dist/.

Determinism covers content, configuration, templates, assets, explicitly referenced existing public assets, builder version, dependency lockfile, and supported runtime. Public output excludes current timestamps and workstation-specific paths.

## 10. Static Portability and Review

Output is static HTML, Markdown, CSS, optional JavaScript, images, and discovery files. Deployment remains external. Configure origin for each build so staging and production URLs are consistent; review-required content remains buildable. Do not imply the staging origin itself prevents search indexing. Staging access/indexing policy belongs to explicit hosting/build configuration.

Hosts must serve directory indexes and appropriate content types. Redirects, compression, caching, and Apache-specific behavior remain hosting concerns. A copyable artifact still has hosting assumptions.

Measure HTML/CSS/JS/image bytes, require image dimensions and meaningful alt text, and test human layouts and keyboard navigation. Static generation alone does not prove a fast or accessible site. A useful human interface remains a core output.

## 11. Acceptance Gates

- A clone can configure a new website without changing src/.
- Empty page shared.json renders a minimal valid page through documented defaults.
- Nested pages and container folders produce correct routes and relationships.
- Every locale/page produces HTML, Markdown, and entries in both AI guides and the sitemap.
- llms-full.txt includes every companion body with explicit source identity and language.
- Missing required locale files fail; review-needed translations build with a visible report.
- Broken local links/assets, conflicting output ownership, and invalid data fail without destroying prior output.
- Identical declared inputs produce identical public output.
- Inventory, inspection, impact, and handoffs let another assistant continue work without the original conversation.

The first demonstration is Wragsite's own introduction/demo: one logical landing page in en and es. See first-website-milestone.md for implementation slices and acceptance criteria. OpenMAS remains a possible later consumer rather than a prerequisite.
