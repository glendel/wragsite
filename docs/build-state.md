# Guarded Build State

Audience: Explicit framework-development work only. This retained historical/engineering reference is not website-operator authority and may contain outdated stage descriptions or future proposals. Use the [Operator Manual](README.md) for current supported website behavior. Transfer any remaining durable knowledge before removing this source under the maintainer migration plan; do not require it for website administration.

Status: Slice 6 filesystem/state primitives. These helpers do not constitute a build or deployment command by themselves.

## Fixed Layout

For an explicit absolute source directory, the writer derives sibling dist/ and .build/wragsite/. The source directory name identifies the project within private state; another sibling source directory cannot silently reuse its ownership records. Arbitrary output-directory overrides are deliberately unsupported.

Private state comprises manifest.json, lock.json, journal.json, and transactions/{token}/ staging/backups. No private file belongs in dist/. The private directory is ignored by Git. Losing it also loses ownership evidence: existing public output then requires explicit adoption rather than being assumed safe to replace.

## Filesystem Boundary

src/build/state.js checks path containment, portable relative segments, Windows device names, exact spelling, regular-file types, and real directory ancestors. Links/junctions are rejected in selected source/output/state paths. Paths with traversal, hidden segments, absolute paths, backslashes, alternate data-stream syntax, and case aliases cannot become generated targets.

Filesystem operations use Node.js portable APIs. Source-managed output lives in known HTML/Markdown/discovery roles or global/localized asset folders. Manually maintained .htaccess and other unowned files are not claimed by scanning directories. An unexpected directory where a file is expected is an error, not a reason to recursively remove it.

Checks are deliberately conservative. Required ancestor inspection/canonicalization failures stop the operation rather than weakening containment. Cooperative writer locking and hash rechecks do not provide a sandbox against another process deliberately swapping filesystem objects between checks. Use a trusted local filesystem and prevent unrelated writers from editing output/private state during operations.

## State Contracts

Ajv validates strict versioned manifest, lock, and journal records. Unknown properties, invalid hashes/tokens, mismatched project identity, duplicate/case-folded paths, file/directory prefix conflicts, invalid public roles, and unsafe journal directories fail. Private records must contain valid UTF-8 JSON.

Manifest files record relative path, SHA-256, public kind, and active/obsolete status. They are trusted ownership evidence, not signed proof against a malicious local editor. Keep private state protected; manually fabricating ownership records can make otherwise unowned paths appear owned.

Lock creation uses exclusive file creation. A lock records a random token, process ID, host, project, and schema version. Its token must still match when releasing it; the framework never removes another writer's lock or expires locks based on age. A partial/corrupt lock fails safely and requires deliberate manual investigation, not an automatic force-unlock.

Journal records constrain transaction identity, operation, phase, before/after manifest hashes, per-file before/after hashes, and directories created by that transaction. Backups and stages are derived from the checked token and paths, never arbitrary paths supplied by a journal. Transaction/recovery behavior is specified with the publishing engine.

Tests cover read-only layout derivation, strict state validation, exclusive lock ownership, case aliases, directory junctions/symlinks, and malformed state. No real consumer output is used for these tests.
