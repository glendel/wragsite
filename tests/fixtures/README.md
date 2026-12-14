# Synthetic Website Fixtures

Audience: Framework test contributors only. These sources and factories are test data, not a website-operator onboarding recipe. Operators use the [Operator Manual](../../docs/README.md) and their own website guidance.

- minimal/: standalone English source project with an empty page shared.json.
- bilingual/: standalone English/Spanish landing source project.
- nested-overlay/: additional nested guide copied over minimal/ in a temporary test directory; guides/ is only a container.
- library.js: independent English/French library factory with its own content, templates, ordered landing sections, nested guide, CSS/catalog assets, and private-source markers. createLibrary writes a new source tree with exclusive file creation at an explicitly supplied isolated path; it never copies or edits the real website. Used by consumer-independence.test.js for root/mounted CLI builds and acceptance checks.

These are synthetic loader/validation/rendering inputs, not publishable demo websites. Templates include complete system shells and localized rendering labels. Markdown uses root-relative HTML backlinks so origin overrides do not require rewriting companions. Tests copy fixtures into isolated temporary directories before making changes. Never use real consumer output for fixture mutation.
