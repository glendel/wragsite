# Synthetic Website Fixtures

- minimal/: standalone English source project with an empty page shared.json.
- bilingual/: standalone English/Spanish landing source project.
- nested-overlay/: additional nested guide copied over minimal/ in a temporary test directory; guides/ is only a container.

These are synthetic loader/validation/rendering inputs, not publishable demo websites. Templates include complete system shells and localized rendering labels. Markdown uses root-relative HTML backlinks so origin overrides do not require rewriting companions. Tests copy fixtures into isolated temporary directories before making changes. Never use real consumer output for fixture mutation.
