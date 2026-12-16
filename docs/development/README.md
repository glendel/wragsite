# Temporary Maintainer Index

Audience: Framework contributors with an explicit human development request. This directory and its planning/migration records are TEMPORARY DEVELOPMENT SCAFFOLDING. They are not required operator reading and must be removed after their durable knowledge is transferred and the clean operator path is verified. Git history is the archive; do not create a default-clone archive of obsolete instructions.

Website operators use the [Operator Manual](../README.md) and website-owned guidance, not this index. Contributor work begins with [CONTRIBUTING.md](../../CONTRIBUTING.md).

## Current Work

- [Alpha readiness milestone](alpha-readiness-milestone.md): execution scope and gates.
- [Documentation migration map](documentation-migration.md): authority inventory, permanent destinations, retained sources, and removal conditions.
- [Operator creation and maintenance trials](operator-trials.md): temporary evidence for documentation-only workflows, handoff review and bounded verification; remove with the other scaffolding.
- [Failure/recovery matrix](failure-matrix.md): temporary coverage and operator exercise evidence; remove with the other scaffolding.

The permanent reading route is root AGENTS/README, docs/README, authoring, commands, publishing, local preview, hosting configuration, and website-owned guidance/hosting policy. The migration map identifies the older documents that still preserve implementation history or details for later review; do not treat their outdated stage descriptions as current product limits.

Keep runtime contract changes grounded in schemas/code/tests and then update the permanent manual. A maintainer-only historical document must never be used as a reason for an operator to implement a future feature. Final removal must also remove incoming pointers here from CONTRIBUTING and other retained documents.
