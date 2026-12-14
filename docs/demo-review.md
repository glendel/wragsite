# Slice 7 Review Evidence

Audience: Explicit framework-development work only. This retained historical/engineering reference is not website-operator authority and may contain outdated stage descriptions or future proposals. Use the [Operator Manual](README.md) for current supported website behavior. Transfer any remaining durable knowledge before removing this source under the maintainer migration plan; do not require it for website administration.

Status: The first real bilingual demonstration is built and locally reviewed. Human editorial/translation approval and production promotion remain pending. Slice 8's independent-consumer proof and final milestone acceptance are not claimed complete.

## Artifact and Reproduction

```bash
npm ci
npm run check
npm run --silent validate -- --rendered --json
npm run --silent build -- --dry-run --json
npm run build
npm run preview
```

The default local preview URLs are http://127.0.0.1:4173/wragsite/en/ and http://127.0.0.1:4173/wragsite/es/. Use --port 4174 if 4173 is occupied; the mounted follow-up review used port 4174. The configured origin is https://todoenunico.com with basePath /wragsite/. The human uploaded the artifact to that public preview target; this is not production approval. No root index page is generated. Website-owned Apache configuration redirects only the mount entry to its English directory.

The builder owns ten public files: two HTML pages, two byte-identical Markdown companions, two shared assets, robots.txt, sitemap.xml, llms.txt, and llms-full.txt. The upload artifact additionally includes an explicitly synchronized, unowned .htaccess, for eleven files total. Generated dist/ and private .build/ are ignored by Git. Authoritative website sources, assets, templates, hosting rules, checks, and maintenance notes are versioned. The initial demo required no core customization; the subsequent generic basePath enhancement supports any consuming website, not just this domain.

The actual builder dry-run and applying build passed. A subsequent dry-run reported all ten generated paths unchanged and no obsolete paths. The expected W_SUBDIRECTORY_ROBOTS warning explains that only the host-root policy is authoritative. Standalone Markdown bytes match sources. The actual website's acceptance checks validate deterministic generation and ensure its private review marker does not appear in public output. Builds preserve the separately managed .htaccess.

## Local Automated Checks

On Windows / Node.js v24.11.1, the subdirectory follow-up passed npm run check: ESLint and all 254 tests with no skips. This includes four website-owned acceptance tests, basePath regressions, and root/mounted preview HTTP tests. The initial Slice 7 checkpoint passed 233 tests; that historical count is not the current total.

The initial checkpoint checked UTF-8/LF/final newlines and JSON across 119 text files, 42 local documentation links, package/lock agreement, and Git whitespace. Subsequent modified text remains subject to LF/UTF-8 and whitespace checks; those historical counts are not an inventory of the expanded repository. Both HTML pages, both companions, CSS, WebP, both AI guides, and sitemap.xml returned HTTP 200 with the expected content types in the mounted loopback follow-up.

Website-owned gates cover the complete actual publication, unchanged companions, deterministic bytes, no client scripts or external runtime assets, valid preview policy, declared byte budgets, meaningful image alt text/dimensions, keyboard-focusable main, and private-review exclusion. Framework tests continue to use isolated synthetic projects. No new dependencies were added for the demo or preview server.

## Measured Bytes

These are actual uncompressed UTF-8/static-file lengths, not Lighthouse scores or simulated browser timing. The preview server does not apply compression.

| File or Resource | Bytes | Review Budget |
|---|---:|---:|
| English HTML | 9,289 | 32,768 per page |
| Spanish HTML | 9,930 | 32,768 per page |
| Shared CSS | 6,443 | 16,384 |
| Shared WebP | 21,726 | 102,400 |
| Client JavaScript | 0 | 0 |
| Full AI guide | 18,744 | 131,072 |
| English Markdown | 8,254 | No truncation budget |
| Spanish Markdown | 9,299 | No truncation budget |

English HTML + CSS + image total 37,458 bytes; Spanish totals 38,099 bytes. These measurements describe the subdirectory preview artifact. All declared budgets pass without exceptions. System fonts add no font downloads. Essential page content remains present without JavaScript. These observations do not establish real-world hosting performance, crawler behavior, or a full accessibility audit.

## Browser Review

Both languages were checked at 320x740, 390x844, 768x1024, 1280x720, 1440x900, 1920x1080, and 2560x1440. The selected browser was the local in-app browser through the available alternate control connection after the preferred connection failed. No other browser engines or physical devices are claimed as tested.

- No horizontal document overflow at the checked dimensions; long Spanish text wraps within its containers.
- Literal Wragsite H1 appears in the first viewport; the following section begins within each checked viewport.
- The shared image decodes at its declared 1536x1024 dimensions; localized alt text and static text carry its meaning.
- Corrected the initial mobile illustration inset overflow and the desktop image's proximity to the introduction copy using website CSS only.
- Language navigation switches from English to Spanish with the expected document language and current-language link.
- Tab reaches the visible skip link; Enter focuses main and changes the fragment to #main.
- Section navigation works; visiting llms.txt confirms English/Spanish companion URLs and the full-guide reference.
- Browser inspection found no empty links, client scripts, or observed console warning/error entries during final review.
- Saved English desktop and Spanish mobile first-viewport/full-page screenshots as local review artifacts; temporary viewport overrides were reset.

Screenshot files are named wragsite-desktop-first-screen.jpg, wragsite-mobile-first-screen.jpg, wragsite-desktop.jpg, and wragsite-mobile.jpg in the local review artifact directory. They are evidence, not public website assets or a replacement for human review.

## Indexing and Review Boundaries

HTML declares noindex,follow. The generated scoped robots.txt permits fetching, but only the domain-root robots.txt controls crawler policy. The loopback preview server adds X-Robots-Tag: noindex, nofollow to every response, including Markdown/guides. The website-owned Apache configuration uses noindex, follow for the public preview. Neither noindex nor a staging hostname provides access control. Before production, confirm the final origin/mount, rebuild if changed, and deliberately approve indexing/access policy.

The assistant reviewed both languages and HTML/Markdown scope agreement. Human approval remains pending and is recorded in website/.ai/review.md. Production performance, formal accessibility certification, external-link availability, actual indexing/citation, and production deployment are not inferred from local success.

## Live Preview Follow-Up

Observed on 2026-12-12 after the human's upload; these are time-bounded checks, not permanent server guarantees:

- https://todoenunico.com/wragsite/ returned 302 to /wragsite/en/. Both listed locale pages returned 200; the redirect does not catch all requests.
- sitemap.xml, llms.txt, llms-full.txt, and robots.txt under /wragsite/ returned 200 directly with appropriate content types and noindex, follow response headers.
- The live sitemap was byte-identical to local dist/sitemap.xml. The project XML parser accepted its namespace and two URL entries; all six en/es/x-default alternate declarations were present.
- The browser displayed concatenated XML text rather than its XML tree. This is a presentation observation, not evidence of malformed XML or a reason to remove multilingual alternates. Optional styling is not implemented or required for Slice 7.
- The domain-root /robots.txt returned 404. The external checker's sitemap-not-found report is unresolved: its lookup behavior has not been established. A host-root sitemap declaration or explicit sitemap submission is a deployment follow-up, not proof the existing sitemap is unavailable.
- HTTP and www variants returned 200 rather than redirecting to the configured HTTPS/non-www URL. Canonical metadata does not implement server redirects; normalization remains a hosting follow-up.

No remote server rules or domain-root files were changed by the assistant. See [Hosting Configuration](hosting-configuration.md) for ownership boundaries and checks that apply to every Wragsite consumer, and website/hosting/README.md for this target's policy.

## Slice 7 Closeout

Slice 7 is technically complete. Human editorial/translation approval and production promotion remain pending, not inferred from the user's general approval of engineering work. Deployment follow-ups above and deferred hosted CI remain visible; no green CI or production readiness is claimed. Sitemap indexes and automatic splitting belong to a future framework capability, recorded in [Roadmap](roadmap.md), not this slice or the demo's private customization.

## CI Result and Follow-up

Slice 6 commits were pushed successfully through 346972230f3644be0095627c53e385a15155547d. Its [GitHub Actions run](https://github.com/glendel/wragsite/actions/runs/49026536503) completed with failure in all four Windows/Linux and Node.js 22.13/24 matrix jobs. Checkout, Node setup, and npm ci succeeded; npm run check failed. Detailed logs were unavailable without authentication. The human explicitly requested deferring further CI investigation, so no claim of a green hosted run is made and no CI workaround was introduced.

Resume CI diagnosis separately. Slice 8 should prove a second independent consumer without core customization, review available CI evidence, and assemble the final milestone acceptance report. This document records Slice 7 evidence only.
