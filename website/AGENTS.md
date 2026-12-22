# Website Project Guidance

This directory belongs to the website consuming Wragsite. It contains Wragsite's introduction/demo: one logical landing page in English (en) and Spanish (es), with separately authored rich Markdown companions.

Before building a new website, agree on its purpose, facts, information map, declared languages, and human review workflow. Use the [Operator Manual](../docs/README.md) and [Authoring](../docs/authoring.md); replace this local guidance with the new consumer's accepted decisions. Website operation is not framework development.

Project files live under config/, content/, templates/, assets/, checks/, and .ai/. Their ownership stays with this website. An assistant may change them to implement the human's website requirements without modifying ../src/. Future domain schemas may live under schemas/ when needed; do not create speculative empty directories.

The current consumer introduces Wragsite, the human/assistant responsibilities, information structure, supported publishing workflow and machine-readable access. Keep claims accurate about current capabilities and limitations. A real domain does not imply production approval. Do not consult development plans as website requirements or add domain-specific behavior to the core.

## Current Decisions

- Hosting target: https://todoenunico.com/wragsite/; origin https://todoenunico.com, basePath /wragsite/. This is a noindex review preview, not production approval. Read the [local hosting policy](hosting/README.md) and [Hosting Configuration](../docs/hosting-configuration.md) before preparing an upload. Hosting files are website-owned and explicitly synchronized after checking existing dist files; build preserves them rather than owning them.
- Indexing: HTML noindex,follow; crawling allowed so compliant crawlers can read the directive. Publicly hosted previews additionally need appropriate response headers or authentication. The local preview server supplies noindex headers for all files.
- Presentation: system fonts, local shared CSS, no client JavaScript, and a conceptual generated WebP illustration with localized alt text.
- Content review: assistant review performed; human editorial/translation approval remains pending. Keep review records and asset-generation prompts locally under ignored .ai/; clones must not depend on another operator's private evidence or inherit their approval.
- Checks: checks/publication.test.js is website-owned and enforces this demo's explicit budgets and preview policy. When deliberately replacing the demo or promoting a site, update its checks through the same human-reviewed workflow; these are not universal framework policies.
- Repository: source content/assets/templates are tracked; generated dist/ is ignored and rebuilt. .build/ remains private. For reproducible sites, prefer source-managed website/assets/ over untracked existing-public dependencies.

Use [Commands](../docs/commands.md) and [Publishing and Maintenance](../docs/publishing.md) to inspect, validate, build and review safely. Private .ai/ records are consumer review evidence, not framework instructions or inherited approval for another website. Local verification does not imply human editorial approval, green hosted CI, or production promotion.
