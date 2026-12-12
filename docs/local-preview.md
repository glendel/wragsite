# Local Static Preview

After building the website, run:

```bash
npm run preview
npm run preview -- --port 4174
```

Open http://127.0.0.1:4173/en/ or http://127.0.0.1:4173/es/ for the included demo. Choose another port when occupied. --root selects a different existing public artifact directory; it defaults to dist/. This is a development-only static file server, not a request-time builder or hosting deployment.

The server binds only to 127.0.0.1, supports GET/HEAD, and serves directory index.html files and direct resources. It does not invent a root page or redirect to a hard-coded default language. The included artifact therefore returns 404 at /; use a declared locale path.

Responses include no-store, nosniff, and X-Robots-Tag: noindex, nofollow, including Markdown, guides, and errors. These preview headers do not alter generated production bytes. The server does not authenticate users or provide TLS/compression/range requests; do not expose it as production hosting. Public preview hosting needs its own indexing/access policy.

Selected roots and files use the framework's guarded path boundary. Traversal, hidden paths, symlinks/junctions, nonregular files, and paths outside the public root are not served. A missing/unsafe resource returns a generic 404 without leaking filesystem paths. Other HTTP methods return 405. No source directory or private state is copied into the artifact.

scripts/preview.js is a portable Node.js ESM development tool using built-in modules and the existing path guard; it introduces no dependencies or client JavaScript. Tests exercise HTML/Markdown content types, HEAD behavior, headers, missing root handling, traversal, junctions/symlinks, and method rejection. The test server runs on an ephemeral loopback port and is closed afterward.
