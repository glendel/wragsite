# Slice 7 Review Evidence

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

The local preview is available at http://127.0.0.1:4173/en/ and http://127.0.0.1:4173/es/. These are development URLs, not a deployed production site. The configured canonical origin remains https://example.invalid. Root / intentionally has no generated index page.

The artifact has ten public files: two HTML pages, two byte-identical Markdown companions, two shared assets, robots.txt, sitemap.xml, llms.txt, and llms-full.txt. Generated dist/ and private .build/ are ignored by Git. Authoritative website sources, assets, templates, checks, and maintenance notes are versioned. No source implementation under src/ was changed to customize the demo.

The actual builder dry-run and applying build passed. A subsequent build reported every public path unchanged, with no obsolete paths and no warnings. Standalone Markdown bytes match sources. The actual website's acceptance checks validate deterministic generation and ensure its private review marker does not appear in public output.

## Local Automated Checks

On Windows / Node.js v24.11.1, npm run check passes ESLint and all 233 tests with no skips. This includes three website-owned acceptance tests and the new preview-server regression test. The isolated website-source commit independently passes 232 tests before preview-tool integration.

Final hygiene checks validate UTF-8/LF/final newlines and JSON across 119 text files, 42 local documentation links, package/lock agreement, and Git whitespace. All ten public resources respond with HTTP 200 and the expected content types in the loopback preview.

Website-owned gates cover the complete actual publication, unchanged companions, deterministic bytes, no client scripts or external runtime assets, valid preview policy, declared byte budgets, meaningful image alt text/dimensions, keyboard-focusable main, and private-review exclusion. Framework tests continue to use isolated synthetic projects. No new dependencies were added for the demo or preview server.

## Measured Bytes

These are actual uncompressed UTF-8/static-file lengths, not Lighthouse scores or simulated browser timing. The preview server does not apply compression.

| File or Resource | Bytes | Review Budget |
|---|---:|---:|
| English HTML | 9,031 | 32,768 per page |
| Spanish HTML | 9,663 | 32,768 per page |
| Shared CSS | 6,443 | 16,384 |
| Shared WebP | 21,726 | 102,400 |
| Client JavaScript | 0 | 0 |
| Full AI guide | 18,269 | 131,072 |
| English Markdown | 8,060 | No truncation budget |
| Spanish Markdown | 9,099 | No truncation budget |

English HTML + CSS + image total 37,200 bytes; Spanish totals 37,832 bytes. All declared budgets pass without exceptions. System fonts add no font downloads. Essential page content remains present without JavaScript. These observations do not establish real-world hosting performance, crawler behavior, or a full accessibility audit.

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

HTML declares noindex,follow. robots.txt permits fetching so compliant crawlers can see that directive. The loopback preview server adds X-Robots-Tag: noindex, nofollow to every response, including Markdown/guides. A public staging host needs an explicit corresponding policy or authentication; a placeholder/staging hostname is not access control. Before production, choose a real origin, rebuild canonical/discovery URLs, and deliberately review indexing/access policy.

The assistant reviewed both languages and HTML/Markdown scope agreement. Human approval remains pending and is recorded in website/.ai/review.md. Production performance, formal accessibility certification, external-link availability, actual indexing/citation, and production deployment are not inferred from local success.

## CI Result and Follow-up

Slice 6 commits were pushed successfully through 346972230f3644be0095627c53e385a15155547d. Its [GitHub Actions run](https://github.com/glendel/wragsite/actions/runs/49026536503) completed with failure in all four Windows/Linux and Node.js 22.13/24 matrix jobs. Checkout, Node setup, and npm ci succeeded; npm run check failed. Detailed logs were unavailable without authentication. The human explicitly requested deferring further CI investigation, so no claim of a green hosted run is made and no CI workaround was introduced.

Resume CI diagnosis separately. Slice 8 should prove a second independent consumer without core customization, review available CI evidence, and assemble the final milestone acceptance report. This document records Slice 7 evidence only.
