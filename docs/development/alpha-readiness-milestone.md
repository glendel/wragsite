# Milestone: Basic Website Alpha Readiness

Status: Slices 0 through 5 are complete; Slice 6 is in progress. Knowledge-transfer and clean-baseline gates passed; removal and post-removal verification are pending. Created 2026-12-14.

Audience: Framework maintainers working under explicit human authorization. This document is TEMPORARY DEVELOPMENT SCAFFOLDING, not instructions for an assistant administering a website. Website operators must not interpret this backlog as permission to implement framework features. Remove this document and its incoming links when the milestone's decommissioning gate passes; Git history preserves the plan.

## 1. Outcome

Make Wragsite dependable and understandable for an AI assistant creating and maintaining a basic one-to-five-page informational website. Human intent and authoritative information drive sitemap, content, complete translations, semantic HTML, rich Markdown, and machine discovery. Presentation remains useful and accessible without turning Wragsite into a visual CMS or request-time application.

The deliverable is a locally verified alpha candidate with a self-contained operator manual. It is not a GitHub/npm release, tag, production deployment, universal compatibility certification, or promise that every AI model will perform equally. CI and npm publishing are explicitly outside this milestone at the human's direction.

## 2. Starting Evidence

The first-website milestone has local technical acceptance: 258 passing tests plus lint in the working checkout and a fresh local checkout, independent en/fr consumer proof, deterministic outputs, invalid-change preservation, and byte-identical demo reproduction. Those results are a baseline, not evidence for the new exercises below. The last inspected hosted CI failed; no new investigation is required here and no green result is inferred.

Current friction: root guidance mixes operator and contributor instructions; technical documentation contains historical slice terminology and future architectural requirements; replacing the example consumer requires deliberate replacement of its guidance and policy checks. An operator must not need this plan, historical reports, chat context, or private test-factory knowledge to succeed.

## 3. Two Review Roles

| Role | Questions to Answer | Evidence |
|---|---|---|
| Senior architect/engineer | Are contracts explicit, deterministic, portable, safe, and covered against regressions? | Focused tests, parsed output checks, source/output hashes, and reproduction |
| AI website operator | Can I find authority, create supported content, diagnose failure, maintain the site, and hand it off without developing the framework? | Documentation-only task walkthroughs, recorded friction, and independent operator review |

During operator trials, use only the permanent operator entry points, declared schemas/examples, and public commands. Do not consult development reports or inspect core implementation to complete authoring tasks. Existing automated tests may call APIs as engineering evidence, but that does not replace the operator trial. If a task requires undocumented knowledge, record a failed onboarding step, improve the manual, and repeat it.

An explicitly authorized maintainer may fix a demonstrated core bug with a failing regression test. The operator must stop at unsupported requirements and explain/propose them, not silently change src/. Documentation and workflow problems should first be fixed at their actual ownership boundary.

## 4. Scope and Non-Goals

In scope: existing CLI/contracts, current JSON/Markdown/template authoring, page relationships, complete locales, declared assets, metadata/discovery, configurable origin/basePath, local preview, safe build/clean/recover, private website brief/review/handoff records, and small verified improvements needed for the exercises.

Out of scope: CI remediation, npm distribution, version/tag/release publication, live-host administration, domain-wide policy changes, sitemap indexes/splitting, plugins, RAG databases, visual editors, automatic translations, advanced domain schemas, revision-aware impact engines, deployment integrations, forms requiring a backend, and automatic framework upgrades. Static email/telephone contact links are sufficient.

One-to-five pages is the acceptance workload, not a new hard framework limit. Do not silently limit larger existing sites or add configuration fields/features merely because they appear in this plan.

## 5. Documentation Contract

Root AGENTS.md defaults to operating a website. It should route to a small, current manual and website/AGENTS.md, explain ownership and command side effects, and prohibit unsolicited core development. README.md explains the clone-to-website path and actual limits. Harness-specific tools or this conversation must not be prerequisites.

Permanent operator documentation must cover:

- Initial human brief: purpose, authoritative facts, proposed page map, declared languages, public URL, preview/indexing intent, and review decisions. Unknown facts remain unknown.
- File authority and valid, complete examples for configuration, shared/page content, rich Markdown, templates, assets, and page relationships. Reference the actual schemas, not a second contradictory schema description.
- Exact supported commands and options, JSON diagnostics, read-only/write boundaries, source inspection, rendered validation, local preview, and preparation of a copyable public artifact.
- Routine maintenance, review of HTML/Markdown agreement and translations, safe obsolete-output cleanup, output conflicts, interrupted-build recovery, and handoffs.
- Hosting assumptions and ownership boundaries, supported limitations, and how to propose an unsupported requirement without changing core code.

Keep the permanent structure shallow and task-oriented under docs/, with a reference subdirectory only where useful. Decide exact names during Slice 1 after inventorying existing material; do not predeclare unimplemented tools or create speculative empty directories. Public website Markdown and llms exports are website content, not repository instruction authority.

Contributor guidance is separate and opt-in through CONTRIBUTING.md for explicit framework-development requests. It must not be a prerequisite for website use or point back to retired scaffolding. Standard contribution/testing rules may remain; brainstorming, milestones, status diaries, and implementation reports do not belong in the final operator manual.

For every existing document, record one disposition during migration: rewrite as operator guidance, extract a durable reference, isolate genuine contributor guidance, or delete after verification. Historical acceptance reports and this plan should not survive under an "archive" directory in the default clone just to avoid deletion. Git history is the development archive. Preserve concise current support limitations and notable changes in permanent documentation/CHANGELOG.md, without copying the development diary into them.

## 6. Slices and Gates

| Slice | Deliverable | Status |
|---|---|---|
| 0 | Scope, review roles, workload, and acceptance gates | Complete |
| 1 | Operator/contributor separation and documentation migration map | Complete |
| 2 | Self-contained onboarding, valid examples, brief/handoff recipes | Complete |
| 3 | Documentation-only one-, two-, and five-page creation proofs | Complete |
| 4 | Everyday maintenance and complete-locale lifecycle proofs | Complete |
| 5 | Failure, recovery, and public-artifact hardening | Complete |
| 6 | Clean-clone operator review and scaffolding removal | In progress |

### Slice 1: Separate Documentation Roles

Inventory all root/website instructions and docs; identify conflicting authority, historical claims, and links that send an operator toward framework development. Establish the permanent operator entry points and isolate contributor instructions. Extract supported runtime contracts before retiring their old sources. Add bounded documentation/link checks where they prevent real routing mistakes, rather than testing a particular writing style.

Gate: an operator's required reading path contains no roadmap, slice plan, brainstorming, or engineering acceptance report. It explains the supported product today and does not imply that planned architecture is implemented. The migration map distinguishes files still needed temporarily from operator authority; no necessary knowledge is deleted first.

### Slice 2: Make Onboarding Executable

Provide a concise clone-to-first-page walkthrough plus complete copyable source examples whose structure is exercised by tests or reproducible validation. Do not rely on private fixture generators as the documented public authoring workflow. Explain replacement of demo-specific AGENTS/content/hosting/checks/review records, exact locale filenames, namespaces/helpers, Markdown backlinks, explicit dates, and source-managed assets.

Provide small private brief and handoff recipes, not a speculative new metadata engine. They capture decisions, commands/checks, pending reviews, and next actions without claiming automatic freshness tracking. Verify a new assistant can discover available commands and interpret diagnostics without searching implementation history.

Gate: every documented example is valid or explicitly labeled a failing example, no nonexistent command/helper is suggested, and another assistant can begin from the operator entry point without needing maintainer context.

### Slice 3: Prove Website Creation

Run isolated authoring exercises from the permanent manual:

| Case | Page Map | Language Workload |
|---|---|---|
| One page | index | One complete declared locale |
| Two pages | index and about | Two complete declared locales |
| Five pages | index, about, services, guides/getting-started, contact | Two complete declared locales, including a default other than English in at least one exercise |

Use synthetic facts with a distinct consumer identity, not the real demo's inherited approval. Exercise shared navigation/footer, basic and section-based templates, shared and localized declared assets, all companions, sitemap, llms.txt, and llms-full.txt. Cover origin-root and nested basePath publishing. Validate canonical/hreflang/structured data and locale-local reachability through the existing pipeline. Review representative desktop/mobile output and keyboard navigation; make no performance or accessibility certification claim without measurement.

Record which operator instructions were sufficient and which failed. Use a separate assistant/reviewer without development-scaffold context when available; otherwise explicitly report the limitation and use a fresh-session-style restricted reading exercise rather than claiming an independent blind review.

Gate: all three cases build through documented commands without consumer-specific src/ edits, complete discovery coverage is parsed/verified, sources stay unchanged by builds, and required operator knowledge lives in the permanent manual.

### Slice 4: Prove Maintenance

Exercise editing a shared fact/navigation, adding a page, renaming a route, removing a page, adding a complete locale, and changing origin/basePath. Update authored Markdown deliberately; do not silently rewrite byte-preserved companions. Rename/remove must update all affected page references, prose links, language variants, and discovery entries. Review the build plan and explicit obsolete cleanup; preserve unowned hosting files/assets and refuse to erase modified owned output.

Clarify a reference is structural or prose-based without claiming an unimplemented impact analyzer. Old public URLs need an explicit hosting redirect decision where continuity matters; route renaming does not silently install redirects. Editorial/translation agreement remains assistant/human review, not a hash or parser guarantee.

Gate: the final output has no stale active references or unnoticed obsolete generated files in each controlled exercise, the procedure is documented, and a handoff lets another operator identify accepted decisions and pending review.

### Slice 5: Harden Failures and Recovery

Build an acceptance matrix from concrete operator mistakes and existing tests: missing locale JSON/Markdown, invalid fields/frontmatter, template-slot/context mistakes, broken local links/fragments/assets, duplicate/conflicting routes or IDs, invalid dates, unsafe paths/symlinks, ownership conflicts, interrupted writes, and attempted cleanup of modified files. Reuse existing coverage where it proves the behavior; add focused tests for uncovered workflow combinations and every actual bug fix.

Check actionable relative file/field/page/locale diagnostics and safe command exits. Ensure no private prompts/reviews/credentials/development instructions leak into public output. Verify recovery/cleanup recipes against isolated failures, with dry-run defaults and explicit token/hash ownership where required. Private source is not automatically confidential if the operator deliberately quotes it into public content; guidance must state this boundary honestly.

Gate: known structural failures are nonzero/actionable, previous output and unrelated files are preserved as contracted, recovery succeeds in the supported cases, and documentation never encourages disabling safeguards to pass a check.

### Slice 6: Decommission Scaffolding and Assess the Candidate

Use a fresh local clone and locked dependencies, with no inherited dist/ or private state, to repeat the supported operator path and tests. Record runtime/platform and cache/network assumptions; CI is not required for this milestone, and local success does not establish cross-platform results.

Before removal, ensure every durable contract has a permanent destination. Remove superseded development plans/reports/brainstorming, incoming links, and instruction references, including this milestone file and its temporary roadmap pointer. Do not replace removal with a large historical archive visible to operators. Preserve executable tests/fixtures and legitimate contribution rules, which are not disposable development diaries.

Run link/authority checks and an operator onboarding trial AGAIN after removal. Close the migration checklist before deleting it; its committed history preserves completion evidence. Keep concise current capabilities, limitations, and relevant test commands in the permanent manual, not a new replacement milestone report. No consumer-specific local website review/handoff is deleted merely because framework scaffolding is being removed.

Gate: a fresh operator can create/maintain the accepted workloads using only retained docs; the default clone's documentation has no prerequisite on removed scaffolding; tests/lint/rendered validation pass locally; the human can assess a clearly bounded alpha candidate. Release versioning/tagging/pushing/publishing remains a separate explicit decision.

## 7. Working Rules

Explain edits first, preserve unrelated work, and use focused Conventional Commits. Keep framework changes distinct from consumer changes, and fix actual bugs test-first when practical. Update slice status incrementally; do not mark a gate complete because documents exist. Do not change the real demo or its dist/ for synthetic exercises without an explicit reason and approval.

A missing useful core feature is a proposal first: name the user task, current failure, alternatives, contract/compatibility implications, and minimal acceptance tests. Scaffolding commands, preflight tools, richer content primitives, or new schemas are not authorized merely by being plausible conveniences. Prefer established APIs/parsers and existing safeguards; do not weaken them to make onboarding appear effortless.

## 8. Next Step

Execute Slice 6: fresh locked-dependency checkout, verify durable knowledge transfer, remove superseded scaffolding/incoming references, then repeat the retained operator-only path and checks before assessing an alpha candidate. Creation/maintenance [operator trials](operator-trials.md) and the [failure/recovery matrix](failure-matrix.md) have bounded local evidence. The current suite passes ESLint and 295 tests; failure/recovery exercises preserve output/state and approvals without core changes. Actual demo source/output remain byte-identical. Human editorial/translation approval, post-removal verification and alpha-candidate assessment remain outstanding; CI/npm/release/deployment work is still outside this milestone.
