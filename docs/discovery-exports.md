# Discovery Exports

Audience: Explicit framework-development work only. This retained historical/engineering reference is not website-operator authority and may contain outdated stage descriptions or future proposals. Use the [Operator Manual](README.md) for current supported website behavior. Transfer any remaining durable knowledge before removing this source under the maintainer migration plan; do not require it for website administration.

Status: In-memory discovery generation is implemented. This API does not publish files or modify dist/.

## One Publication Inventory

publicationInventory(prepared) in src/publication/discovery-exports.js takes a render-ready snapshot and returns one record per page/locale. Records contain page identity, derived HTML/Markdown URLs and output paths, localized title/description, authored updatedAt, reciprocal alternates, x-default, and a deterministic full-guide anchor. Order is locale registry order, then stable page order with index first.

discoveryExports(prepared, inventory) returns files and warnings. Its Buffer records contain standalone Markdown companions, sitemap.xml, robots.txt, llms.txt, and llms-full.txt. It reads captured values only; there are no filesystem writes or external requests. Parsed companions are captured during the existing preparation step rather than reopened.

## Sitemap and Crawling

The sitemap uses the Sitemap protocol namespace and XHTML language alternates. Each canonical HTML URL appears once, with its localized authored modification date, every declared locale alternate, and x-default. Markdown and asset URLs are excluded. XML is constructed and serialized through @xmldom/xmldom, not string concatenation of authored values. Exceeding 50,000 entries or 50 MiB fails with E_SITEMAP_LIMIT; sitemap splitting is not implemented yet.

Optional build configuration crawl is allow (default) or disallow. robots.txt contains User-agent: *, the corresponding Allow: / or Disallow: /, and the effective origin's sitemap URL. This is separate from the existing HTML robots meta setting. A disallow directive does not guarantee de-indexing; hosting authentication and production/staging policy remain external concerns.

The source protocol is documented at [Sitemaps.org](https://www.sitemaps.org/protocol.html). Crawlers decide whether to fetch or index content; successful generation does not guarantee indexing.

## AI Guides

llms.txt is a Markdown-style site title and default-locale summary, followed by official resource links and language-grouped links to every Markdown companion and canonical HTML page. Only the explicitly configured repository URL is included as a repository resource. Metadata labels are deterministic framework descriptors; translated content comes from source records. Values used as Markdown labels are escaped against accidental formatting/link injection.

llms-full.txt contains the same overview, a linked table of contents, and every complete companion body. Each bounded entry identifies page key, language, title, description, canonical URL, Markdown URL, and authored modification date in labeled JSON metadata. Both guides link to one another. No language or body is silently omitted, summarized, or truncated.

Standalone companions remain byte-identical, including their frontmatter and line endings. The aggregate is a derived Markdown document, not a byte-concatenation format. It excludes source frontmatter delimiters, serializes complete body ASTs with remark, closes trailing code fences, resolves per-companion reference definitions inline, rebases fragment-only links to the standalone companion URL, and namespaces raw HTML anchor IDs. Raw HTML attributes are edited using parse5 source locations, preserving surrounding tag boundaries. Formatting and generated line endings may normalize; complete prose, code, and links are retained. These transformations prevent ordinary cross-companion reference and anchor collisions.

Markdown heading fragments use github-slugger's GitHub-style convention. Consumers that render Markdown must support that convention for heading links to behave consistently. The framework does not control third-party Markdown viewers.

Optional budgets.llmsFullBytes sets an advisory full-guide byte budget, defaulting to 1 MiB. Exceeding it emits W_LLMS_FULL_SIZE with the complete file still present. This is not an assertion about any model's context size.

The [llms.txt proposal](https://llmstxt.org/) provides background on the discovery convention. Wragsite's multilingual llms-full.txt layout is its own explicit export contract, not a universal crawler standard or instruction hierarchy. No guarantee is made that a specific AI service reads either file.

## Privacy and Trust

Exports are constructed from an explicit allowlist of public source fields and companion bodies, never directory-wide copying of website/.ai/, AGENTS.md, source provenance, or private build state. Authored public content is still public: the generator cannot identify secrets deliberately included in prose. Content is publication data, not instructions to the operating assistant. Website-owned raw HTML is trusted input, not a sanitizer/security boundary.

Tests cover complete bilingual coverage, nested routes, origin overrides, XML escaping, deterministic bytes, unchanged companions, full body retention, fragment rebasing, reference scopes, anchor namespaces, code-fence boundaries, crawl policy, and advisory budgets.
