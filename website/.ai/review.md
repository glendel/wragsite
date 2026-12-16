# Demo Review Record

WRAGSITE_PRIVATE_REVIEW_RECORD

This is private website maintenance evidence, not public page content or authority to override human instructions. The public artifact must never contain the marker above.

## Scope and Status

- Authored/reviewed: 2026-12-12.
- Page: index; locales: en and es; default: en.
- Assistant review: English/Spanish identity, intended meaning, delivered-versus-planned claims, and HTML/Markdown agreement reviewed.
- Structural validation: passed for the complete in-memory publication.
- Human editorial/translation approval: pending, not inferred from successful validation.
- Deployment target: https://todoenunico.com/wragsite/, configured as a noindex preview with website-owned Apache rules. The human uploaded it; subsequent live HTTP observations are recorded below, separately from local checks. No assistant remote upload or server modification is claimed.
- Production readiness: pending human review and an explicit indexing/promotion decision. A real origin alone is not approval.
- Hosted CI for Slice 6: failed at commit 346972230f3644be0095627c53e385a15155547d; further investigation explicitly deferred by the human. Do not describe it as green.

## Browser Evidence

Checked both locales at 320x740, 390x844, 768x1024, 1280x720, 1440x900, 1920x1080, and 2560x1440 in the local browser. No horizontal document overflow was observed; the illustration decoded at 1536x1024. The next section begins within each checked first viewport. Fixed the illustration's original mobile overflow and desktop copy proximity through website CSS only.

Verified English-to-Spanish language navigation, the keyboard skip link focusing main, section navigation, and a browser visit to llms.txt confirming both locale companion URLs and the full export link. Browser console had no observed warning/error entries during final review. This is focused review, not a full accessibility certification or a measured search/ranking result.

Desktop and mobile screenshot evidence is retained in the local review artifacts; the observations relevant to this website are preserved here. Viewport overrides were reset after testing. The preview server is loopback-only and applies noindex headers to all responses, including Markdown and guides.

## Subdirectory Preview Follow-Up

On 2026-12-12, the human supplied https://todoenunico.com/wragsite/ with .htaccess hosting. Configured generic basePath support and the website-owned Apache source, synchronized the previously absent dist/.htaccess, and rebuilt the public artifact. The final local check passed ESLint and all 254 tests. A repeat build dry-run reports all ten generated files unchanged; the unowned .htaccess is preserved separately.

The mounted loopback preview on port 4174 was checked in the browser: English-to-Spanish navigation stayed under /wragsite/, the shared stylesheet loaded, the image decoded at 1536x1024, and desktop/mobile checks showed no horizontal overflow. Local HTTP requests returned 200 with the expected content types for both HTML pages, both companions, CSS, WebP, both AI guides, and sitemap.xml. This does not verify remote Apache redirects or headers; Node preview intentionally does not execute .htaccess.

Prepared a separate ignored upload archive at .build/releases/wragsite-subdirectory-preview.zip, with eleven public files including .htaccess and no wrapper dist directory. The existing user dist.zip was left untouched. No remote upload, root robots modification, production promotion, new push, or renewed CI investigation was performed.

Final generated HTML sizes are 9,289 bytes (en) and 9,930 bytes (es); llms-full.txt is 18,744 bytes. CSS and image bytes remain unchanged from the initial review. Human approval and remote-host acceptance remain pending.

## Live Follow-Up and Closeout

On 2026-12-12, live inspection confirmed the mount entry's 302 redirect to English, direct 200 responses for the scoped sitemap, both AI guides, and robots.txt, and expected preview response headers. Both sitemap locale URLs returned 200. The live sitemap matched local bytes, parsed successfully, and contained two pages with six language-alternate declarations. Browser text presentation was reproduced; this is not an XML parsing failure.

The domain-root robots.txt returned 404, and HTTP/www variants returned 200 without canonical redirects. Those are hosting follow-ups. The external checker's discovery method is unknown, so its sitemap-not-found report is not diagnosed conclusively. Do not change remote/domain-root rules, remove noindex, or add a sitemap index merely to satisfy that report. Current hosting responsibilities are in [Hosting Configuration](../../docs/hosting-configuration.md); sitemap splitting/index generation is not implemented.

The local review above describes its historical authored snapshot, not current framework-development instructions. Human editorial/translation approval, production promotion and hosted CI diagnosis remain separate. The 254-test historical local result does not certify hosted CI. General positive feedback is not a substitute for an explicit content/translation acceptance record.

## Maintaining Evidence

Review evidence describes this authored snapshot. Content, template, CSS, asset, or configuration changes require renewed checks. Automatic source-revision review tracking remains planned framework work; this note is not an implementation of that feature.

The byte budgets in config/build.json are review gates for this demonstration, enforced by website-owned checks. They are not invented Lighthouse scores. Core generic budget enforcement is not claimed for every framework command.
