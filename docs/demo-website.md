# Wragsite Demonstration Website

Audience: Explicit framework-development work only. This retained historical/engineering reference is not website-operator authority and may contain outdated stage descriptions or future proposals. Use the [Operator Manual](README.md) for current supported website behavior. Transfer any remaining durable knowledge before removing this source under the maintainer migration plan; do not require it for website administration.

The first real consumer lives entirely under website/: one homepage in en and es, complete shared/localized JSON, rich Markdown companions, website-owned templates, shared CSS, a small generated workflow image, and private review notes. It uses the generic builder without changes to src/.

## Build and Review

```bash
npm run --silent validate -- --rendered --json
npm run --silent build -- --dry-run --json
npm run build
```

The artifact contains en/index.html, es/index.html, both unchanged Markdown companions, shared assets, robots.txt, sitemap.xml, llms.txt, and llms-full.txt. Root handling belongs to the host; no root index.html is generated. Run npm run preview after building; see [Local Preview](local-preview.md).

Source files are versioned; generated dist/ is ignored. A fresh clone rebuilds output rather than inheriting unowned generated files. Manually maintained public files are still preserved by the builder, but ignored output is not a substitute for versioning authoritative source assets. Consumers can make deliberate repository-specific hosting-file decisions without changing core behavior.

## Content and Policy

The page explains purpose, the human/assistant/framework workflow, information ownership, multilingual completeness, machine access, and implemented versus planned capabilities. Markdown expands on source authority, routes, commands, ownership/recovery limits, and production review. Both languages express the same scope; HTML/Markdown factual agreement still requires editorial judgment.

The current preview target is https://todoenunico.com/wragsite/, configured with a separate origin and basePath. HTML is noindex,follow; website-owned Apache rules apply the matching response header to Markdown/guides too. The origin-root robots.txt remains the host owner's responsibility; the nested generated policy is not authoritative. Neither a hostname nor robots.txt is access control. Human translation/editorial approval remains pending. See [Hosting Configuration](hosting-configuration.md) and website/hosting/README.md.

Website-owned checks validate the actual content through the complete publication API, byte-identical companions, deterministic output, no client scripts/external resources, budget adherence, and exclusion of the private review marker. Core tests remain synthetic and brand-independent. The checks do not imply production approval or hosted CI success.

## Visual Asset

website/assets/shared/publishing-flow.webp is a conceptual, generated paper-document workflow, not a logo or product screenshot. It is 1536x1024 and 21,726 bytes. The built-in image-generation tool produced the image; WebP encoding uses no dependency in the shipped website. Its prompt/provenance is recorded privately in website/.ai/assets.md. Essential meaning is also present in HTML and localized alternative text.

The website uses system fonts and local CSS, with no client JavaScript. Explicit per-site budgets are review gates, not performance scores. Measurements and browser observations are recorded separately from this content contract.
