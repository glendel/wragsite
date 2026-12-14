# Apache Preview Target

This is website-owned configuration, editable by the assistant from human instructions. It is not a universal Wragsite default or a deployment plugin. Follow [the reusable workflow](../../docs/hosting-configuration.md).

## Agreed Settings

- Public target: https://todoenunico.com/wragsite/.
- Build configuration: origin https://todoenunico.com; basePath /wragsite/.
- Entry behavior: temporary 302 redirect from /wragsite/ to /wragsite/en/. English and Spanish directories serve their index.html files normally.
- Server: Apache-compatible .htaccess; directory listing disabled.
- Review policy: noindex,follow in HTML and all HTTP responses under this directory. Human review and production promotion are still pending.
- Deployment: upload CONTENTS of dist/ to the directory mapped to /wragsite/. Include dist/.htaccess explicitly; hidden files may be omitted by upload tools.

The assistant maintains .htaccess here as the source of truth and explicitly copies/merges it into dist/.htaccess after inspecting existing output. Normal builds preserve that unowned file. A later hosting-source change requires another explicit synchronization; npm run build alone does not copy hosting rules.

## Server Requirements

The .htaccess requires mod_rewrite, mod_headers, mod_mime, mod_dir, and permission for its FileInfo, Indexes, and Options directives (AllowOverride All or equivalent individual permissions). Apache also needs FollowSymLinks or SymLinksIfOwnerMatch enabled for per-directory rewrites. Do not silently skip security/indexing directives with IfModule when modules are unavailable: ask the host owner for the equivalent server configuration. See [Apache's per-directory rewrite requirements](https://httpd.apache.org/docs/2.4/rewrite/htaccess.html).

The redirect pattern matches an empty per-directory path, not /wragsite/ itself, because Apache removes that prefix before matching. The absolute replacement includes the configured mount. A 302 avoids prematurely caching a permanent language-entry decision. The host normally supplies slash redirects for existing directories.

If the server responds 500 after upload, inspect its error log for unavailable modules or forbidden directives; do not remove the indexing protections merely to hide the error. If it ignores .htaccess, ask the host administrator to enable the required overrides or configure equivalent rules. Local Node preview does not execute these rules.

## Live Acceptance Checklist

- /wragsite/ redirects to /wragsite/en/; /wragsite/en/ and /wragsite/es/ return HTML 200.
- /wragsite/assets/site.css returns CSS 200; publishing-flow.webp returns image/webp 200.
- Both companions, llms.txt, llms-full.txt, and sitemap.xml return 200 with appropriate types and X-Robots-Tag: noindex, follow.
- No directory listing; unknown pages remain 404, not an SPA fallback.
- Canonical and locale links include https://todoenunico.com/wragsite/.
- Inspect the existing https://todoenunico.com/robots.txt separately with the host owner. The generated nested robots.txt is not authoritative; never replace the host-root policy without reviewing its other consumers.

Preparing these files alone does not imply remote upload or Apache-runtime verification. Historical observations do not guarantee current server behavior; repeat the live checklist after any authorized upload. Host-root discovery and HTTP/www normalization must be reviewed separately with the host owner. Private consumer review notes may retain observed evidence, but engineering reports are not prerequisites for applying this hosting policy.
