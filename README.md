# Wragsite

An AI-operated framework for information-first multilingual static websites. Clone the repository for an independent website, connect an assistant, and begin with [AGENTS.md](AGENTS.md) and the [Operator Manual](docs/README.md).

For a complete, isolated source example and executable walkthrough, use [Build Your First Page](docs/getting-started.md). Record the human's facts, review status and scope with [Brief and Handoff](docs/brief-and-handoff.md), without inheriting the included demonstration's approvals.

The human directs and reviews the website; the assistant maintains structured JSON, rich Markdown, templates, and assets. Wragsite inspects, validates, and builds static HTML, Markdown, assets, sitemap.xml, robots.txt, llms.txt and llms-full.txt. It needs no Node.js application server at request time.

## Start

Use Node.js 22.13+ within Node 22 or Node.js 24+ and install the locked dependencies:

```bash
npm ci
npm run help
npm run --silent inventory -- --json
npm run --silent validate -- --rendered --json
npm run --silent build -- --dry-run --json
```

The clone contains a complete English/Spanish example, not an empty scaffold. Its current website-owned settings target a noindex preview at https://todoenunico.com/wragsite/. Before creating another site, agree on facts, page map, languages, URL and review policy, then deliberately replace the example's instructions, configuration, content, templates, assets, checks, private reviews and hosting source. See [Authoring](docs/authoring.md). Do not modify the framework to recognize the new brand.

After source/output validation and a reviewed plan, npm run build writes local dist/. npm run preview serves the built artifact on loopback; see [Local Preview](docs/local-preview.md). The source project defaults to website/ relative to the working directory. [Commands](docs/commands.md) describes project selection, options, diagnostics and side effects.

## Keep the Boundaries

website/ is consumer-owned; src/ and reusable tooling are framework-owned. dist/ is public output; .build/ is private state. Never wipe dist/, copy private state into a new website, or automatically adopt existing files. Use [Publishing and Maintenance](docs/publishing.md) before applying output changes, cleanup or recovery, and [Hosting Configuration](docs/hosting-configuration.md) before preparing an upload. Generation does not deploy, commit, push, or approve production indexing.

Missing required locale data fails rather than silently falling back. Standalone Markdown is copied byte-for-byte and may be richer than HTML. Both AI guides cover all declared pages/locales; they are discovery conventions, not instructions overriding the operator or guarantees of AI adoption.

## Current Limits

The framework has no embedded assistant, database, backend form handling, deployment integration, public scaffolding command, automatic translation/impact/freshness engine, plugin system or sitemap splitting/index generation. Structural validation does not certify facts, translation quality, media decoding, CSS/JS resource graphs, remote links, accessibility or search rankings. Keep human review and hosting verification explicit. Local success is not universal platform certification or a claim of green hosted CI.

Run npm run check for lint and tests. Website-specific checks express that consumer's policy and must be adapted intentionally when replacing the example, without weakening reusable validation.

Current status: v0.1.0-alpha.1 metadata and release notes are prepared for basic informational websites; tagging, pushing and publication remain separate unperformed steps. Human editorial/translation review and target-host verification remain explicit requirements. A package version does not establish a published release; npm publication remains disabled.

## License and Contribution

The framework uses the [MIT License](LICENSE). Independently authored website content has its own licensing decisions; using Wragsite does not automatically license that content under MIT. For an explicit framework-development request only, use [Framework development (explicit opt-in)](CONTRIBUTING.md); it is not required reading for website administration.
