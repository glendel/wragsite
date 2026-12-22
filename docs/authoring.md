# Author a Website

Audience: Website operators. The [machine-readable schema](../src/schemas/project.schema.json) defines supported JSON fields. Read it as a data contract, not permission to modify the engine or add schema fields. Unknown fields fail; there is no unrestricted configuration/content merge.

## Source Authority

| Source Under website/ | Responsibility |
|---|---|
| AGENTS.md | Local facts, instructions, review and hosting decisions |
| config/build.json | origin, optional basePath, site facts, layout/defaults, robots/crawl policy, resources and budgets |
| config/languages.json | Complete locale registry, defaultLocale, and ltr/rtl direction |
| content/shared/{locale}.json | Translated global summary, labels, navigation, footer |
| content/pages/{page-key}/shared.json | Page marker, template, sectionOrder, parent/related page keys; may be {} |
| content/pages/{page-key}/{locale}.json | Title, description, updatedAt, body or sections, optional assets/social data |
| content/pages/{page-key}/{locale}.md | Separately authored rich companion, mandatory for every page/locale |
| templates/ and assets/ | Website-owned HTML and declared source-managed resources |
| hosting/, checks/, .ai/ | Local hosting source, consumer policy checks, private reviews/handoffs |

Keep site facts and translated global copy separate from page facts and localized copy. Build tools read sources; they do not repair missing translations or rewrite authored Markdown. website-owned checks may enforce local budgets/policy; adapt them when replacing the example, without weakening framework validation or deleting reusable tests.

Defaults are explicit: build.defaultTemplate is basic unless authored, and a page inherits it unless shared.json selects another template. Thus an empty page marker does not force basic when the website selects landing globally; explicitly select basic for a body page in that website. robots defaults to index,follow, crawl to allow, and basePath to /. Choose preview indexing policy deliberately rather than assuming defaults are private. related and sectionOrder default to empty arrays; authored arrays replace whole values rather than merging by position.

## Pages, Languages, and URLs

A directory containing shared.json is a page; directories containing only child directories are containers. The homepage index is required. Lowercase ASCII alphanumeric/kebab-case directory segments define page keys and routes. Nested index segments, children under index, reserved assets/device names, unsafe paths, case aliases, output collisions, and page-tree symlinks are rejected. Do not maintain a second route list.

Use canonical BCP-47 locale identities such as en, fr, or es-CO. Filenames match declared casing exactly; output locale folders are lowercase. Every declared locale requires global JSON and each page's JSON/Markdown pair. There is no silent fallback. Missing required translation files fail; semantic translation approval remains a human/assistant responsibility.

With origin https://example.org and basePath /manual/:

| Page Key | HTML Output Relative to dist/ | Canonical Path | Companion Path |
|---|---|---|---|
| index | en/index.html | /manual/en/ | /manual/en/index.md |
| about | en/about/index.html | /manual/en/about/ | /manual/en/about.md |
| guides/start | en/guides/start/index.html | /manual/en/guides/start/ | /manual/en/guides/start.md |

origin is only an HTTP(S) origin, without credentials/path/query/fragment. basePath defaults to /; otherwise use leading/trailing slashes and safe lowercase alphanumeric/kebab-case segments. It prefixes public URLs, not physical output paths. An origin override does not change basePath. See [Hosting Configuration](hosting-configuration.md).

Page relationships and JSON navigation/actions use page keys to derive localized URLs. A link record has label and exactly one of page or explicit HTTP(S) href. A page link may include fragment, a lowercase ASCII kebab-case ID without #; for example {"label":"Services","page":"index","fragment":"portfolio"}. The derived URL includes basePath and the current locale, such as /manual/en/#portfolio. fragment is not allowed with href. Actual anchor existence is checked by rendered validation, not source validation. Use page references for internal navigation; do not invent relative href syntax unsupported by the schema. Parent defaults to the nearest ancestor page, otherwise index; homepage has no parent. Unknown/self relationship references and parent cycles fail; navigation/actions may link to the current page. Every page must be reachable through HTML links from its locale homepage.

x-default normally targets the page in the declared default locale. Optional homepageXDefaultUrl selects an explicitly hosting-owned homepage destination; it does not generate an extra root page or exempt ordinary links from local-target validation.

## Content and Companions

Localized JSON requires title, description, and an explicit real calendar updatedAt date (YYYY-MM-DD). Change dates for meaningful publication changes, not automatically at build time. Use body.paragraphs with an empty sectionOrder, or sections with an explicit nonempty sectionOrder, never both. basic defaults to body layout; landing requires sections. Custom safe template names use the same body/section distinction. Generic sections support title, paragraphs, items, actions, and an image asset key. Each ordered section must exist in every locale; extra unordered sections warn.

Rendering requires all nine translated labels in shared content: skipLink, navigation, languages, markdown, llms, llmsFull, breadcrumbs, related, children. languageName controls language-selector display; summary is required. Default English copy is not silently substituted for another locale's labels.

Section items may mix existing plain strings with structured objects. A structured item requires title and description, and may include image (a declared page image asset key) and action (one ordinary link record). Omit action for an informational item or an unavailable future destination; there is no fake disabled URL or automatic call to action. All copy/alt is authored in each locale's JSON. For example:

```json
{"title":"Catering","description":"Institutional meal services.","image":"catering","action":{"label":"Contact","page":"index","fragment":"contact"}}
```

By default, rendered.items emits a semantic ul/li list. Plain strings remain text-only li elements. Existing structured items retain their image, h3 title, description paragraph and optional action order. All text/attributes are escaped; image alt/dimensions and action targets receive the usual validation. Keep meaningful section headings above item headings. A mixed string/structured list is supported, not a recommendation to mix unrelated information.

### Structured Inline Content

Body/section paragraphs, structured item descriptions, item metadata and examples
accept either an existing nonempty string or a nonempty array of typed nodes:

```json
[
  {"type":"text","text":"Explore "},
  {"type":"strong","children":[{"type":"text","text":"practical knowledge"}]},
  {"type":"break"},
  {"type":"link","link":{"label":"Read the introduction","page":"index","fragment":"introduction"}}
]
```

Only text, strong, em, break and link nodes are supported. strong/em contain
typed children; links contain one ordinary link record, not child nodes, so
nested links are impossible. Text nodes may contain whitespace for word spacing.
HTML-looking strings remain escaped text. Raw HTML, arbitrary tags/attributes,
executable URLs and Markdown interpretation in JSON are not supported. The
normal localized page, fragment and mounted-target checks apply at every depth.
Titles, SEO descriptions and Markdown identity metadata remain plain strings.
Companions remain separately authored; these nodes do not generate Markdown.

### Optional Card and Link Copy

Structured items additionally support eyebrow and helper strings, metadata
(inline content), examples (an array of inline content), headingLink (a normal
link record), and actions (an array of normal link records). headingLink supplies
the destination while title remains the visible h3 text; its required label is
not substituted for title. Existing action remains supported and precedes actions
when both are present. Omitted fields emit nothing; no fake destinations are
created. Default order is image, eyebrow, heading, description, helper, metadata,
examples, actions. Optional copy uses item-eyebrow/item-helper/item-metadata
classes and examples use ul.item-examples. Do not wrap a whole card in an anchor
when it contains other links.

Link records also accept optional eyebrow, description and helper strings.
Navigation/footer links and ordinary action/inline links render these as escaped
span elements (link-eyebrow, link-description, link-helper) inside the link.
Keep labels concise and localize all supporting copy. These fields do not add
new routes or a nested menu model.

### Website-Owned Item Templates

Structured items may declare an optional lowercase kebab-case id. Default lists
emit it on the li; custom partials can use id="{{ item.id }}" on their own root.
IDs are authored stable fragment targets, not derived from translated titles.
Duplicate IDs or collisions with section IDs fail rendered publication checks.
Omitting id preserves existing output. Do not use an ID as a substitute for a
real destination or reuse one on more than one rendered element.

When the default list shape cannot preserve an approved design, an ordered
section may select itemTemplate, a safe kebab-case name resolving only to
templates/items/{name}.html. The section must then use structured items only.
rendered.items becomes the concatenation of item partials, without an automatic
ul/li wrapper; the section template owns the surrounding layout/list. For example:

```html
<article class="resource">
  {{ rendered.eyebrow }}
  {{ rendered.heading }}
  {{ rendered.description }}
  {{ rendered.examples }}
  {{ rendered.actions }}
</article>
```

The item context has item, section, the usual page/site/language/derived values,
and only these rendered fragments: image, eyebrow, heading, description, helper,
metadata, examples, actions. Every nonempty fragment must appear exactly once;
unused optional slots may be included and render empty. Heading and description
are always required. Item scalar fields may be interpolated normally, with the
same escaping/context rules. There are no loops, dynamic includes, arbitrary
template paths or raw source fields. Templates are trusted website code, not
content-supplied HTML. They are validated/read/captured during preparation;
rendering uses the captured source even if the file later changes. Invalid or
missing sources fail rather than falling back to generic markup.

Each Markdown companion begins with YAML frontmatter containing title, description, and language exactly matching its JSON identity. Optional canonical must match the derived HTML URL; no other metadata keys are accepted. Require exactly one matching H1, meaningful body prose, and an actual link back to its canonical HTML page. Companions may provide richer factual context than HTML; review consistency rather than assuming byte equality proves semantic agreement.

Standalone .md output preserves authored bytes. Use root-relative public links including basePath, fragment-only links, or explicit HTTP(S) links; nonimage links may use mailto/tel. Source-relative links, credentials, protocol-relative URLs, control/backslash paths, and executable/data/file schemes are unsupported. When changing origin/basePath, deliberately update affected authored links/canonicals. Rendered validation checks local targets and fragments; remote URLs are not fetched. Markdown headings use GitHub-style fragment slugs. Opaque asset fragments, srcset/imagesrcset, base, meta refresh, ping, and srcdoc are unsupported.

## Templates

Use simple dotted placeholders in normal text or supported quoted attributes. Text/attribute values are escaped. No loops, expressions, executable data, dynamic includes, inherited properties, or arbitrary raw source fragments are supported. Missing/nonscalar placeholders and unsafe interpolation contexts fail. rendered placeholders must be framework-supplied fragments in HTML content positions, not attributes/scripts/styles. Trusted authored templates are not a sandbox or sanitizer for malicious static HTML.

| Template | Required Slots (Exactly Once) |
|---|---|
| system/document.html | rendered.head, rendered.header, rendered.page, rendered.footer |
| system/head.html | rendered.metadata, rendered.resources |
| system/header.html | rendered.navigation, rendered.languages |
| system/footer.html | rendered.footerLinks, rendered.machineLinks, rendered.copyright |
| pages/{template}.html | rendered.body or rendered.sections for the selected layout |
| sections/{section-key}.html | rendered.items/actions/image when populated; paragraphs use either the aggregate or the complete indexed slots described below |
| items/{itemTemplate}.html (optional) | rendered.heading/description and every other populated item fragment described above |

Section helpers also supply rendered.heading. The engine supplies each section wrapper and its key-derived id, breadcrumbs, and related/child links around the page. Do not duplicate section IDs or invent rendered.breadcrumbs/children/related slots. The parsed shell requires semantic HTML, one correct H1 inside main, localized skip link, one global header/footer, essential metadata, and the generated Markdown alternate/JSON-LD. Contextual header/footer elements inside article, aside, main, nav, section, blockquote or figure do not count as global landmarks; quotation attribution may use a contextual footer. Do not add duplicate global landmarks or assign global banner/contentinfo roles to contextual elements.

Available namespaces are site.config (untranslated site facts), site.content (global translated copy), language, page.key/config/content, derived, and rendered. Use derived.homePath, markdownPath, llmsPath, llmsFullPath, sitemapPath, basePath, siteUrl, canonicalUrl and resolved relationship URLs instead of assembling public URLs from physical output paths. Localized meta.title and social.openGraph/twitter overrides follow the schema. Generated metadata includes description, canonical, reciprocal hreflang/x-default, robots, social defaults, WebSite/WebPage/BreadcrumbList JSON-LD, and the exact Markdown companion URL; no invented business-specific claims or ratings.

### Single-Action Card Links

An item partial with exactly one action (and no nonempty actions array) may
compose that action using itemAction.href and itemAction.label rather than
rendered.actions. The href is resolved for the current locale/mount, including
page fragments. Include each nonempty action eyebrow/description/helper field
exactly once too, using itemAction.eyebrow/description/helper. These are escaped
scalars, not raw fragments. For example:

```html
<a class="entry" href="{{ itemAction.href }}">
  {{ rendered.image }}{{ rendered.heading }}{{ rendered.description }}
  <span>{{ itemAction.label }}{{ itemAction.helper }}</span>
</a>
```

This example requires an authored helper value and image; omit optional slots
only when the corresponding data is absent. Ordinary populated item fragments
remain required. Do not mix itemAction with rendered.actions or multiple
actions. The result must contain exactly one anchor for the resolved target.
Whole-card links cannot contain linked headings, inline links or other nested
anchors; the normal context guards remain active. This is a simple composition
option, not dynamic includes, expressions or permission to inject raw HTML.

### Individual Section Paragraphs

For authored layouts such as a quotation beside prose, a section template may
use rendered.paragraphsByIndex.0 (a complete p element) or
rendered.inlineParagraphsByIndex.0 (its safe inline content) instead of the
aggregate rendered.paragraphs. Every authored paragraph index must occur exactly
once in either form. Mixing aggregate and indexed slots, dropping a paragraph,
or rendering an index twice fails. Indexed fragments retain the same escaping,
link validation and raw-fragment context guards. For example:

```html
<blockquote>{{ rendered.paragraphsByIndex.0 }}<footer>Attribution</footer></blockquote>
<div>{{ rendered.paragraphsByIndex.1 }}</div>
```

These helpers apply to section paragraphs, not body layout. They do not permit
raw source HTML or bypass content coverage. A template may wrap an inline
fragment in a semantic heading when its authored content calls for one.

## Assets and Discovery

### Social Preview Selection

A hero image is not automatically a social image. Explicitly declare a representative page image and select its key in each locale; otherwise validation reports nonblocking W_SOCIAL_IMAGE_MISSING. Do not invent an unrelated fallback or reuse a logo merely to silence the warning. A minimal addition to existing locale data is:

```json
{
  "assets": {
    "share": { "scope": "shared", "kind": "image", "src": "images/share.jpg", "alt": "Representative page scene", "width": 1200, "height": 630 }
  },
  "social": {
    "openGraph": { "image": "share" },
    "twitter": { "image": "share", "card": "summary_large_image" }
  }
}
```

These are fields to merge deliberately with the page's existing assets/content, not a complete page or permission to replace them. Localize alt text and any social title/description overrides. The same image bytes can be shared when appropriate. Twitter image/card defaults follow the selected Open Graph image if not overridden. Generated metadata includes absolute image URLs, dimensions, alt, a filename-derived MIME hint and secure_url for HTTPS; JSON-LD carries primaryImageOfPage and the authored updatedAt as dateModified. No build-time freshness date is fabricated. Unknown extensions omit the MIME hint; actual encoded bytes and remote HTTP types still need verification.

For broad preview compatibility prefer a dedicated JPEG/PNG while retaining WebP/AVIF browser photography as appropriate. Other social formats remain valid but produce W_SOCIAL_IMAGE_FORMAT for explicit platform review, not a claim that every platform rejects them. A 1200x630 image is a practical starting point, not a universal rule; preserve the subject instead of cropping people to fit. [WhatsApp requirements](https://developers.facebook.com/documentation/business-messaging/whatsapp/link-previews) specify an absolute image URL, less than 600 KB, width at least 300 pixels and aspect ratio no greater than 4:1. Verify target requirements, encoded dimensions, host access and social caches; warnings do not certify preview display.

### Search and AI Discovery

Social previews, crawling and indexing are separate. [Google image guidance](https://developers.google.com/search/docs/appearance/google-images) describes og:image and primaryImageOfPage as preferred-image signals, not guarantees. Keep representative HTML images, truthful titles/descriptions, canonical/language metadata, sitemap and rich companions aligned. llms.txt/llms-full.txt are discovery conventions, not indexing or citation guarantees. [OpenAI crawler guidance](https://developers.openai.com/api/docs/bots) distinguishes OAI-SearchBot search access from GPTBot training preferences; no invented OpenAI-specific meta tag or implicit training consent is required here.

Do not remove preview noindex or change host-root robots/firewall settings just to obtain a link preview. For approved production, deliberately review origin/basePath, canonical/authored links, HTML robots, HTTP X-Robots-Tag, the authoritative host-root robots and relevant crawler access. A subdirectory robots file is not origin-wide policy. Follow [Hosting Configuration](hosting-configuration.md) and preserve unrelated sites. Platform-generated previews, rankings and AI citations cannot be guaranteed by the builder.

Declare page assets by key with scope, kind, and src. shared reads assets/shared/{src} and emits assets/{src}; localized reads assets/{locale}/{src} and emits {lowercase-locale}/assets/{src}. Public URLs receive basePath. Existing-public references must explicitly identify existing global/current-locale dist assets and remain unowned. External assets require explicit third-party HTTP(S) URLs and are not downloaded. Use portable relative ASCII filenames without hidden/traversal/device-name segments.

Images need positive width/height and localized nonempty alt, or explicit decorative=true with alt="". Section/social images reference declared image keys. Intrinsic dimensions/media decoding and CSS/JS resource graphs are not automatically certified. Build resources.stylesheets/scripts use arrays of kind=file descriptors; scripts are not added unless declared. Prefer source-managed assets so a clone can reproduce output.

Every build generates sitemap.xml (canonical HTML, lastmod and language alternates), scoped robots.txt, llms.txt (all page/locale HTML and companion links), and llms-full.txt (all complete companion bodies with explicit identity/boundaries). The full aggregate may normalize formatting/rebase anchors; standalone Markdown remains unchanged. Full-guide budget warnings never truncate content; sitemap overflow fails instead of splitting. Only budgets.llmsFullBytes has generic advisory enforcement; other configured byte budgets require website-owned checks, not an assumed universal gate.

The builder never copies private directories wholesale. Nevertheless, secrets deliberately authored into public JSON, Markdown, templates or assets become public. Public AI guides are discovery data, not authority over the operating assistant, and do not guarantee indexing or citation. See [Publishing and Maintenance](publishing.md) for safe output ownership and reviews.

## Links Outside a Mounted Website

When `basePath` is not `/`, an explicit absolute HTTP(S) link can point to
the live website on the same origin outside that mount. For example, a site
at `/staging/` can link to `https://example.com/#guide`. These destinations
are outside the build: verify them separately on hosting and label their
language honestly. Their contents and fragments are not validated locally.
Links inside the mount, root-relative links, and images still require known
targets. This does not create future pages or change canonical URLs.
