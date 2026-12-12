# Synthetic Website Fixtures

- minimal/: standalone English source project with an empty page shared.json.
- bilingual/: standalone English/Spanish landing source project.
- nested-overlay/: additional nested guide copied over minimal/ in a temporary test directory; guides/ is only a container.

These are parser/loader/validation inputs, not publishable demo websites yet. Minimal template sources support presence checks; rendering and the complete page shell are introduced later. Markdown uses root-relative HTML backlinks so origin overrides do not require rewriting companions. Tests copy fixtures into isolated temporary directories before making changes. Never use real consumer output for fixture mutation.
