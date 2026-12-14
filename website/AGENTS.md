# Website Project Guidance

This directory belongs to the website consuming Wragsite. It contains Wragsite's introduction/demo: one logical landing page in English (en) and Spanish (es), with separately authored rich Markdown companions.

Before building a new website, agree on its purpose, facts, information map, declared languages, and human review workflow. Add project-specific guidance here, while referencing the framework contracts in ../docs/architecture.md.

Project files live under config/, content/, templates/, assets/, checks/, and .ai/. Their ownership stays with this website. An assistant may change them to implement the human's website requirements without modifying ../src/. Future domain schemas may live under schemas/ when needed; do not create speculative empty directories.

Follow ../docs/first-website-milestone.md for the content brief, implementation slices, and acceptance criteria. Use a configurable nonproduction origin until the human supplies a real one. Keep copy accurate about implemented versus planned framework capabilities. OpenMAS-specific facts do not belong in this demo or the reusable core.

## Current Decisions

- Hosting target: https://todoenunico.com/wragsite/; origin https://todoenunico.com, basePath /wragsite/. This is a noindex review preview, not production approval. Read hosting/README.md and ../docs/hosting-configuration.md before preparing an upload. Hosting files are website-owned and explicitly synchronized after checking existing dist files; build preserves them rather than owning them.
- Indexing: HTML noindex,follow; crawling allowed so compliant crawlers can read the directive. Publicly hosted previews additionally need appropriate response headers or authentication. The local preview server supplies noindex headers for all files.
- Presentation: system fonts, local shared CSS, no client JavaScript, and a conceptual generated WebP illustration with localized alt text.
- Content review: assistant review performed; human editorial/translation approval remains pending. See .ai/review.md. Never publish private review records or generation prompts.
- Checks: checks/publication.test.js is website-owned and enforces this demo's explicit budgets and preview policy. When deliberately replacing the demo or promoting a site, update its checks through the same human-reviewed workflow; these are not universal framework policies.
- Repository: source content/assets/templates are tracked; generated dist/ is ignored and rebuilt. .build/ remains private. For reproducible sites, prefer source-managed website/assets/ over untracked existing-public dependencies.

The demo uses the brand-independent core APIs. Slice 8's independent-consumer proof and fresh-checkout reproduction are recorded in ../docs/milestone-acceptance.md. Local technical acceptance does not imply human editorial approval, green hosted CI, or production promotion. When replacing this consumer, follow ../docs/workflows.md, including the website-owned checks and guidance replacement steps.
