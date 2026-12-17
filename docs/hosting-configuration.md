# AI-Operated Hosting Configuration

Audience: Website operators. Use the [Operator Manual](README.md), [Authoring](authoring.md) and [Publishing and Maintenance](publishing.md) for the surrounding workflow. Hosting choices remain website-owned, not permission to develop the framework.

Hosting is website-owned configuration, not brand-specific builder logic. A human can say "publish at https://example.org/catalog/ using Apache and .htaccess"; the assistant translates this into explicit source changes, validates them, and prepares a static artifact. No Node.js server is required on hosting.

## URL Contract

Set website/config/build.json:

```json
{
  "origin": "https://example.org",
  "basePath": "/catalog/",
  "site": { "name": "Example" }
}
```

origin contains only the HTTP(S) origin. basePath defaults to / and is either / or slash-delimited lowercase alphanumeric/kebab-case segments, with leading and trailing slashes. Invalid paths fail schema validation rather than being normalized silently.

basePath prefixes public URLs, not physical output directories. dist/en/index.html is served at /catalog/en/; dist/assets/site.css is served at /catalog/assets/site.css. Copy the CONTENTS of dist into the server directory mapped to /catalog/, not into an extra nested catalog folder.

The same mount applies to routes, asset URLs, canonical/hreflang/social metadata, WebSite JSON-LD identity, sitemap references, both AI guides, and Markdown discovery. Templates use derived.homePath, derived.markdownPath, derived.llmsPath, derived.llmsFullPath, derived.sitemapPath, derived.basePath, and derived.siteUrl. Never construct URLs from physical output paths.

Standalone Markdown remains byte-identical to its authored source. When changing a mount, the assistant deliberately updates root-relative links in Markdown and any authored same-site content links. Validation rejects links missing the mount; it does not rewrite source content secretly. Origin overrides change the origin only, not basePath.

## Assistant Workflow

1. Confirm the full public URL, server family, default language entry route, and preview-versus-production indexing intent. Use established website guidance when these decisions already exist. Do not invent access credentials.
2. Configure origin/basePath and project-owned templates, content links, and hosting files together. Keep server-specific configuration under website/hosting/. For hosts without Apache, use that host's supported configuration instead; never change src/ to recognize a domain or server.
3. Run npm run check, npm run validate -- --rendered, and a build dry-run. Build locally after approval. No command implies remote deployment or production promotion.
4. Prepare hosting files explicitly: inspect any existing dist/.htaccess before copying website/hosting/.htaccess. If absent, copy it; if present, compare it and preserve/merge existing human rules with approval. Do not blindly overwrite unrelated redirects, security, or access policies. The builder deliberately does not own or overwrite .htaccess.
5. Preview at the configured mount, check both languages, images/CSS, canonical/alternate links, Markdown and AI guides. The loopback tool does not interpret Apache rules; a local preview cannot certify a remote server.
6. Prepare an upload package containing only public dist contents, including hidden hosting files. Never include website/, .build/, private reviews, credentials, or this repository's AGENTS.md. Preserve unrelated remote files; do not instruct a whole-server wipe.
7. After an authorized upload, check live HTTP status, entry redirect, resource types, headers, crawl policy, and machine links. Report configuration readiness separately from observed server behavior.

## Deployment Diagnostics

Inspect response status and Location without following redirects first. A rule for the exact mount entry is different from a catch-all rule: sitemap.xml, llms.txt, llms-full.txt, robots.txt, and assets should return directly at their configured paths. Serve localized content at its canonical URL; changing a redirect to an internal rewrite is an intentional URL-policy decision, not an automatic remedy for sitemap discovery.

Check HTTP/HTTPS and configured host aliases separately. A canonical HTML tag does not redirect traffic. Configure redirects at the appropriate server/CDN boundary after confirming TLS termination and proxy behavior; do not trust arbitrary forwarded headers or alter unrelated websites. This is website/host policy, not a domain-specific core branch.

Separate XML parsing/coverage, browser presentation, and discovery. A browser's unstyled sitemap display or a third-party checker saying "not found" does not establish a fetch or parse failure. Request the exact sitemap URL, verify content type and bytes, parse its XML, check listed URLs, and identify the checker's lookup method before changing outputs. Keep correct language alternates. Use a host-root robots declaration or explicit sitemap submission when appropriate, with host-owner approval. Preview noindex policy is intentional until production approval; passing a checker is not authorization to remove it.

## Asset Caching and Versioned Sources

A successful HTTP status does not prove that every client receives the current asset bytes. Inspect actual browser-selected stylesheet/script responses as well as native HTTP requests; compare decoded body hashes and response cache/encoding/variant headers with the reviewed local artifact. A cached or transformed response may differ. Confirm the cause before editing source, replacing a human-managed server file or claiming deployment failure. Record byte differences separately from decoded-image/visual equivalence.

The builder does not automatically fingerprint assets. Existing file contracts support operator-managed versioned source filenames, such as `site-20261217.css` or `site-<content-hash>.css`. When changing a versioned file's bytes, choose a new name, update the corresponding build resource or page asset descriptor, and run source/rendered checks and the exact build dry-run. CSS relative URLs resolve from the emitted stylesheet directory; review those references too. Website-owned checks may enforce a selected hash convention, but it is not a generic engine requirement.

Upload new assets before the HTML that references them, and retain previous assets until a reviewed cleanup/retention decision. Build reports old owned files as obsolete; it does not delete them automatically or authorize remote deletion. Cached older HTML can still reference older assets. Coordinate staging revalidation/no-store settings or narrowly scoped cache invalidation with the actual host owner; do not purge unrelated sites or infer server support from a local preview. Verify ordinary browser responses again after the authorized upload. Versioned names do not replace content/translation review or prove CDN behavior.

## Host-Root Responsibilities

Only the origin-root robots.txt is authoritative for crawling. A subdirectory build emits a scoped policy artifact and W_SUBDIRECTORY_ROBOTS; the host owner must merge the appropriate path rules and sitemap reference into the existing root policy. Do not overwrite other websites' rules. See [Google's location/range specification](https://developers.google.com/crawling/docs/robots-txt/robots-txt-spec).

Subdirectory llms.txt and llms-full.txt remain directly discoverable through HTML and companion links, but automatic lookup at an origin root is not guaranteed. An optional root-level guide can link to them if the host owner agrees; do not replace another site's guide. Neither file guarantees AI adoption.

Indexing directives do not provide authentication. Keep preview HTML and HTTP headers aligned, including Markdown and guide responses. For production, change both intentionally after human approval. Do not disallow crawling as a substitute for a readable noindex directive.

## Verification Boundary

Rendered validation checks the configured URL inventory and declared local resources, not a remote server's configuration. Local preview verifies static access under the mount but does not interpret Apache rules. Website-owned checks may enforce the selected hosting policy. After an authorized upload, verify the actual response statuses, redirects, resource types and indexing headers; do not infer remote success from a local build.
