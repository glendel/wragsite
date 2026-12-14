# Local Static Preview

Audience: Website operators reviewing an already built artifact. Start with the [Operator Manual](README.md) and [Publishing and Maintenance](publishing.md); previewing is not framework development or deployment.

After building the website, run:

```bash
npm run preview
npm run preview -- --port 4174
```

Open http://127.0.0.1:4173/wragsite/en/ or http://127.0.0.1:4173/wragsite/es/ for the included demo. Choose another port when occupied. For the default dist root, the tool reads basePath from website/config/build.json. --base-path /sample/ overrides the preview mount explicitly; --root selects another artifact directory and defaults its mount to / unless overridden. The public files do not move into a physical mount subdirectory. This is a development-only static server, not a request-time builder or hosting deployment.

The server binds only to 127.0.0.1, supports GET/HEAD, and serves directory index.html files and direct resources under the mount only. It does not execute .htaccess, invent a root page, or emulate hosting redirects. The mount entry therefore returns 404 without an index file; use a declared locale path. Apache's separately configured entry redirect must be verified on the actual host.

Responses include no-store, nosniff, and X-Robots-Tag: noindex, nofollow, including Markdown, guides, and errors. These preview headers do not alter generated production bytes. The server does not authenticate users or provide TLS/compression/range requests; do not expose it as production hosting. Public preview hosting needs its own indexing/access policy.

Selected roots and files use the framework's guarded path boundary. Traversal, hidden paths, symlinks/junctions, nonregular files, and paths outside the public root are not served. A missing/unsafe resource returns a generic 404 without leaking filesystem paths. Other HTTP methods return 405. No source directory or private state is copied into the artifact.

The preview tool adds no client JavaScript to your artifact. Use the website's configured locale paths, confirm image/CSS loading and navigation, and review the machine-readable links. A successful local review does not certify remote hosting, editorial/translation quality, accessibility or performance.
