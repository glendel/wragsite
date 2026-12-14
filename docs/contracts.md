# Implemented Foundation Contracts

Audience: Explicit framework-development work only. This retained historical/engineering reference is not website-operator authority and may contain outdated stage descriptions or future proposals. Use the [Operator Manual](README.md) for current supported website behavior. Transfer any remaining durable knowledge before removing this source under the maintainer migration plan; do not require it for website administration.

Status: Executable foundation behavior, including local publishing, the real bilingual demo, and independent-consumer proof. Local milestone acceptance is recorded in [Milestone Acceptance](milestone-acceptance.md); human review, hosted CI, and production promotion remain separate. Hosting deployment is not implemented.

## CLI

Invoke the entry point with node src/cli.js. File paths in this example assume the repository root; the entry point itself must also work when invoked by absolute path from another working directory.

| Arguments | Exit status | Standard output | Standard error |
|---|---|---|---|
| None | 0 | Foundation help and implementation status | Empty |
| --help alone | 0 | Foundation help and implementation status | Empty |
| Valid inventory/inspect invocation | 0 | Readable result or JSON envelope | Empty |
| Successful validation | 0 | Source or opt-in rendered-output report/JSON envelope | Warnings only in human mode |
| Successful build/clean/recover | 0 | Local operation/plan summary or JSON envelope | Warnings only in human mode |
| Project or selection failure | 1 | JSON error envelope in --json mode | Human diagnostics otherwise |
| Invalid argument sequence | 2 | JSON error envelope in --json mode | Human diagnostics otherwise |

Help must identify Wragsite and describe inventory, inspect, validate, build, clean, and recover. It must distinguish read-only modes from local writes, describe adoption/recovery safeguards, and state that deployment is not implemented. Exact help wording is not a compatibility promise; these behavioral facts are.

tests/cli.test.js checks this contract against real child processes. Future feature work updates this contract and the tests together. The architecture's acceptance gates become executable tests as the corresponding engine behavior is introduced.

## Project Loading

Public deployment paths support an optional validated basePath (default /) independently of origin and physical output paths. See [AI-Operated Hosting Configuration](hosting-configuration.md) for URL, template, Markdown, preview, robots, and hosting ownership contracts.

Slice 1 adds a read-only loadProject API, base schemas, structured ProjectLoadError diagnostics, and isolated fixtures. See [Project Loading](project-loading.md) for exact inputs, defaults, return values, error codes, and current limitations. tests/project-loader.test.js exercises the source-loading contract.

## Discovery and Inspection

Slice 2 adds openProject, inventoryProject, inspectPage, and inventory/inspect CLI commands. See [Project Inspection](project-inspection.md) for discovery, casing, routes, relationships, provenance, JSON envelopes, and command options. tests/project-resolution.test.js and tests/commands.test.js exercise the contract. These APIs and commands remain read-only and do not constitute full content or output validation.

## Source Validation

Slice 3 adds the read-only validateProject API and validate CLI, source semantic checks, parsed Markdown identity/backlinks, and explicit asset references. See [Source Validation](source-validation.md) for rules, diagnostic codes, and deferred checks. tests/source-validation.test.js and validation cases in tests/commands.test.js exercise this contract. A successful source report does not certify rendered HTML or editorial accuracy.

## Template Preparation

Slice 4 introduces context-checked template primitives, framework-branded fragments, render-ready source snapshots, localized labels, and explicit stylesheet/script resources. See [Template Rendering](template-rendering.md) for the boundary and limitations. tests/template-rendering.test.js and tests/preparation.test.js cover these building blocks.

## In-memory Rendering

Slice 4 also adds renderProject and renderPreparedProject, localized system/page/section assembly, common metadata and JSON-LD, and deterministic asset plans. See [Project Rendering](project-rendering.md) for required slots, artifact ownership, diagnostics, and deferred checks. tests/project-rendering.test.js exercises this contract. Rendering does not write public files or certify complete link reachability.

## Discovery Exports

Slice 5 adds publicationInventory and discoveryExports over captured inputs. See [Discovery Exports](discovery-exports.md) for sitemap, robots, unchanged companions, full-guide transformations, deterministic ordering, and limits. tests/discovery-exports.test.js exercises this contract. Generation alone does not validate every rendered link or authorize publication.

## Publication Validation

Slice 5 also adds preparePublication, preparePublicationFromSnapshot, validatePublication, validateRenderedProject, and validate --rendered. See [Publication Validation](publication-validation.md) for complete planned files, local links/fragments, metadata, sitemap coverage, reachability, reports, and explicit limits. tests/publication-validation.test.js and tests/commands.test.js exercise the contract. No API or command in this slice writes dist/ or authorizes deployment.

## Guarded Build State

Slice 6 introduces fixed output/private-state layout, strict manifest/lock/journal schemas, guarded filesystem access, and exclusive identity-checked locks. See [Guarded Build State](build-state.md). tests/build-state.test.js exercises this foundation independently of the publishing commands.

## Local Publishing APIs

Slice 6 adds buildProject, cleanProject, and recoverProject with ownership planning, exact path/hash adoption, private stages/backups, journaled promotion/rollback, dead-owner recovery, and explicit obsolete cleanup. See [Safe Local Publishing](safe-publishing.md) and tests/build-project.test.js. Local artifact creation never implies hosting deployment or editorial approval.

## Publishing Commands

Slice 6 exposes build, clean, and recover through the existing CLI and npm scripts. See safe-publishing.md for exact flags, dry-run defaults, JSON envelopes, exit codes, and limits. tests/build-commands.test.js checks real subprocesses, silent npm output, argument rejection, adoption, and refusal to unlock live writers.

## Static Preview

Slice 7 adds the separate npm run preview development tool, with a loopback-only read-only static server, nonindexing headers, guarded paths, and correct text/media types. See [Local Preview](local-preview.md) and tests/preview.test.js. This tool is not a deployment service and does not change build ownership or public bytes.

## Real Demonstration

Slice 7 supplies the actual website-owned en/es demonstration and acceptance checks under website/checks/. See [Demo Website](demo-website.md) and [Demo Review](demo-review.md). The core remains brand-independent and unchanged; website customization, preview policy, and byte budgets are consumer-owned. Local structural/browser evidence does not imply human approval or green hosted CI.
