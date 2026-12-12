# Synthetic Website Fixtures

- minimal/: standalone English source project with an empty page shared.json.
- bilingual/: standalone English/Spanish landing source project.
- nested-overlay/: additional nested guide copied over minimal/ in a temporary test directory; guides/ is only a container.

These are parser/loader inputs, not publishable demo websites yet. Templates and assets are introduced in rendering slices. Tests copy fixtures into isolated temporary directories before making changes. Never use real consumer output for fixture mutation.
