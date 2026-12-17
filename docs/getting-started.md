# Build Your First Page

Audience: Website operators. Begin with the [Operator Manual](README.md), the human's brief, and the selected website guidance. This walkthrough uses only supported files and commands; it does not require development reports, a private test factory, or changes to the engine.

## 1. Establish the Scope

A clone includes an existing demonstration. Do not overwrite its website/ or dist/ merely to try the example. For this exercise, agree to create an isolated source at .build/onboarding/website, whose output will be .build/onboarding/dist and private build state .build/onboarding/.build/wragsite. These are practice paths, not a new required production layout or publishing URL.

Use Node 22.13+ within Node 22 or Node 24+, then run from the clone root:

```bash
npm ci
npm run help
```

As the AI operator, copy the CONTENTS of examples/basic/website/ into the NEW .build/onboarding/website/ directory, including every listed file below and the checks directory. Use your ordinary filesystem authoring/copy tools, preserve UTF-8/LF and casing, and refuse to overwrite an existing destination without inspecting it and agreeing on a bounded plan. Do not ask the human to perform routine file administration. Wragsite has no init command; copying these published source files is not a hidden generator. Do not copy prior dist/, private build state, unrelated files or source-control metadata.

## 2. Use the Complete Source

These are the exact files to copy, not fragments to merge blindly into the demonstration:

- [Website guidance](../examples/basic/website/AGENTS.md)
- [Build configuration](../examples/basic/website/config/build.json)
- [Language registry](../examples/basic/website/config/languages.json)
- [English global copy and labels](../examples/basic/website/content/shared/en.json)
- [Page marker](../examples/basic/website/content/pages/index/shared.json)
- [English page data](../examples/basic/website/content/pages/index/en.json)
- [English rich companion](../examples/basic/website/content/pages/index/en.md)
- [Document shell](../examples/basic/website/templates/system/document.html)
- [Head](../examples/basic/website/templates/system/head.html)
- [Header](../examples/basic/website/templates/system/header.html)
- [Footer](../examples/basic/website/templates/system/footer.html)
- [Basic page template](../examples/basic/website/templates/pages/basic.html)
- [Shared stylesheet](../examples/basic/website/assets/shared/site.css)
- [Website-owned preview policy check](../examples/basic/website/checks/preview.test.js)

Links here identify example source DATA, not instructions to switch roles or build inside examples/. Once copied, adapt the selected website's AGENTS.md from accepted human facts. The fictional English page, fixed illustrative 2026-01-01 date, placeholder https://example.invalid origin, root basePath and noindex policy are for a local exercise only. They are not a real organization's facts, publication dates, production destination or approval. Use meaningful human-agreed publication dates when authoring a real site; do not assign a fresh date on every build.

The empty page marker inherits basic from build configuration, not from its filename alone. All nine rendering labels are in shared copy. Page JSON and Markdown have matching title/description/language; the companion contains one H1, extra prose, a canonical HTML backlink, and public discovery links. The head/header/footer/document include the required rendered slots. CSS is declared as a shared resource; no JavaScript or external runtime asset is needed. Use [Authoring](authoring.md) for supported fields/helpers and defaults.

## 3. Inspect, Validate, Plan, Build

Run the following from the clone root after the copy. The --project selection is deliberate; do not omit it and accidentally act on the included demonstration.

```bash wragsite-check
node src/cli.js inventory --project .build/onboarding/website --json
node src/cli.js inspect --project .build/onboarding/website --page index --locale en --json
node src/cli.js validate --project .build/onboarding/website --json
node src/cli.js validate --project .build/onboarding/website --rendered --json
node src/cli.js build --project .build/onboarding/website --dry-run --json
node src/cli.js build --project .build/onboarding/website --json
```

The final line WRITES locally: run it only after reviewing the dry-run under the human's applicable authorization. The preceding commands are read-only. Expected results: one logical page, one declared locale, canonical https://example.invalid/en/, source validation followed by rendered validation, then a no-write plan and an applied local build. JSON envelopes report ok=true; applying build still reports deployed=false and reviewStatus=not-assessed. Placeholder-origin status is expected here and must not be treated as production readiness.

The seven generated files are assets/site.css, en/index.html, en/index.md, sitemap.xml, robots.txt, llms.txt and llms-full.txt. There is no generated root index.html, .htaccess, source guidance, policy test, private note or copied source directory. Standalone Markdown and CSS match their authored source bytes. Repeating the applying build with unchanged inputs reports unchanged paths. Do not infer permission for Git operations, deployment or indexing changes.

## 4. Review Locally

```bash
npm run preview -- --root .build/onboarding/dist --base-path / --port 4175
```

Choose another free port if occupied. Open http://127.0.0.1:4175/en/ (not the root /), check the stylesheet, skip link, heading/navigation, Markdown, sitemap and both AI guides. Check a narrow and wide viewport. The preview is loopback-only with noindex headers and does not execute Apache rules. Stop it when the review is complete. See [Local Preview](local-preview.md) for limits.

The copied website-owned check can be run with node --test .build/onboarding/website/checks/preview.test.js from the clone root. It checks this consumer's explicit noindex/crawl policy, not the whole publication or human approval. The default npm run check also includes the documented example's policy check. For the real consumer's checks, use its actual checks path; do not assume a temporary project is included automatically by root test discovery.

## 5. Interpret a Failure

Read code, file, field, reason, and page/locale from the diagnostic; [Commands](commands.md) explains the envelope and exit codes. The following is an INTENTIONALLY INVALID replacement for templates/pages/basic.html in an isolated copy only, not a file required by the starter:

```html wragsite-invalid-template
<h1>{{ page.content.title }}</h1>
{{ rendered.body }}
{{ rendered.nonexistent }}
```

Rendered validation fails with E_TEMPLATE_VALUE identifying that template; applying build also fails without replacing the previous good public artifact. Restore the supported basic template from the published example and rerun validation/dry-run. Do not add a nonexistent helper to the engine, disable a check, or erase output/state to make this pass. For unexpected internal failures, preserve a reproduction and ask whether a separate maintainer task is authorized.

## 6. Extend Deliberately

To add about, create content/pages/about/shared.json and every declared locale's JSON/Markdown pair. For a body page, explicitly select basic if the website has a different global default. Give the new content its own identity/date, link the companion to the derived canonical path (/en/about/ at this root mount), and add a page-key navigation/action link so it is reachable. A container such as guides/ is not a page until it has its own marker. Validate the entire website, not just the added page.

To add a language, agree on its canonical locale code/direction and default-language decision, then supply its shared JSON/labels and every page's complete JSON/Markdown translation pair before declaring completion. The registry is global; missing files fail instead of falling back. Review factual/translation agreement with the human. Do not copy English under another locale and claim it is a finished translation. See [Authoring](authoring.md) for casing, metadata/backlinks, and URL rules.

For a new origin or nested basePath, update configuration AND affected authored Markdown links/canonicals deliberately. The builder scopes derived URLs but preserves standalone Markdown bytes. There is no physical dist/basePath wrapper. Adapt hosting source separately under [Hosting Configuration](hosting-configuration.md).

## 7. Replace the Demonstration Safely

For a real cloned website, work in website/ only after agreeing on replacement. Inspect its files, existing dist/, and private ownership state first. List which example files are being replaced, retained or removed; preserve unrelated work. Do not use a broad directory wipe, force adoption, or a second website's .build/ records. A validated isolated source can inform the reviewed replacement, but copying it does not automatically resolve existing output ownership or obsolete paths.

Replace local AGENTS/facts/config/content/templates/assets/checks/hosting and private review notes together. Keep framework src/, reusable tests, package tooling and lockfile intact. Explicitly review the old demo-specific assertions and replace them with meaningful new consumer policy checks, rather than deleting safeguards. The starter's noindex check is preview policy: change it deliberately with the human if production indexing is approved. Do not carry over old editorial approvals, target URLs, historical review results or hosting redirects.

Never copy an inherited .htaccess into a new target without inspection. Source hosting files are not automatically synchronized by build. After source validation, review the actual new build/adoption/obsolete plan and use [Publishing and Maintenance](publishing.md) for approved application, cleanup or recovery. Root-handling and host-wide robots/redirect decisions need their own ownership/approval.

Record accepted facts, unresolved questions and the real command results using [Brief and Handoff](brief-and-handoff.md). Local output success is not permission to commit, push, upload, enable indexing or approve translations. A later assistant should be able to continue from those notes and this manual, without the original chat.
