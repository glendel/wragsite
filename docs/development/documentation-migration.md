# Documentation Authority and Migration Map

Audience: Explicitly authorized framework maintainers. TEMPORARY DEVELOPMENT SCAFFOLDING; not website-operator instructions. Created 2026-12-14. Remove this checklist after its knowledge-transfer and post-removal verification gates pass. Git history retains decisions; do not keep a default-clone historical archive.

## Authority Decision

Default operator entry: root AGENTS.md and README.md, docs/README.md, then current authoring/commands/publishing/preview/hosting references and website-owned instructions. The root may expose CONTRIBUTING.md only as an explicitly opt-in role switch. Operator requirements must not lead through a roadmap, slice plan, acceptance report, future architecture, fixture factory or core implementation.

The runtime schema is machine-readable contract data, not instructions to edit the core. Private consumer reviews and public website companions are website data/evidence, not framework authority. Preserve them when retiring framework scaffolding. The contributor entry is isolated; contributor-only files may refer to temporary engineering material during migration, but those references must be removed before final decommissioning.

## Inventory and Disposition

Paths are repository-relative. "Extract then delete" means a current operator destination exists for durable behavior, but the old source remains clearly labelled until the later verification/removal gate. No file in this inventory is being deleted in this slice.

| Document | Role / Disposition | Destination or Retention Rule |
|---|---|---|
| AGENTS.md | Permanent operator entry, rewritten | Default website role, ownership, safety; contributor switch only by human request |
| README.md | Permanent operator introduction, rewritten | Current capabilities/setup/limits; no required engineering reports |
| CONTRIBUTING.md | Isolated explicit contributor entry | Keep contribution standards; remove temporary index pointer before decommissioning |
| CHANGELOG.md | Product change history, not operator authority | Keep notable actual changes; trim development-stage diary wording before final distribution |
| docs/README.md | Permanent operator manual index | Current required reading and supported limits |
| docs/getting-started.md | Permanent operator onboarding | Complete copyable source links, exact CLI walkthrough, intentional error example, extension/replacement boundaries |
| docs/brief-and-handoff.md | Permanent private-note recipes | Plain optional Markdown; no invented approvals or automatic freshness engine |
| docs/authoring.md | Permanent operator contract | Source authority, schema pointer, locales/routes, content/companions, templates, assets/discovery |
| docs/commands.md | Permanent operator command reference | Exact options, side effects, JSON/exit/diagnostic boundaries |
| docs/publishing.md | Permanent operator maintenance reference | Ownership, dry-runs, adoption, cleanup, locks/recovery, review/handoff |
| docs/hosting-configuration.md | Retain current operator hosting guide | Domain-independent URL/host ownership and preparation; no core customization |
| docs/local-preview.md | Retain current operator preview guide | Current mount behavior, types, access boundary; no implementation history |
| docs/architecture.md | Future/historical scaffolding; extract then delete | Supported contracts in authoring/publishing; future proposals are not product features |
| docs/build-state.md | Maintainer reference; extract then delete | Operator state/ownership/liveness in publishing; implementation details stay in tests/code or genuine contributor docs only if needed |
| docs/contracts.md | Historical contract index; extract then delete | Current operator index, executable schema/tests; no slice prerequisite |
| docs/demo-review.md | Engineering acceptance history; delete after review | Concise current consumer review status remains website-owned; no framework manual dependency |
| docs/demo-website.md | Historical brief; extract then delete | Actual consumer facts/decisions belong in website/AGENTS.md and private notes |
| docs/discovery-exports.md | Maintainer API/history; extract then delete | Current operator discovery contract in authoring; test implementation details are not prerequisites |
| docs/first-website-milestone.md | Completed scaffolding; delete after review | Relevant capabilities/limits already in manual; evidence retained in Git history |
| docs/milestone-acceptance.md | Engineering acceptance history; delete after review | No separate replacement engineering diary in operator docs |
| docs/project-inspection.md | Historical API/CLI guide; extract then delete | Current inspection/provenance/selection behavior in commands and authoring |
| docs/project-loading.md | Historical loader guide; extract then delete | Current schema, file authority/defaults and complete-locale contract in authoring; loader APIs not required operator knowledge |
| docs/project-rendering.md | Historical rendering guide; extract then delete | Current template slots/wrappers and metadata in authoring |
| docs/publication-validation.md | Historical API/output guide; extract then delete | Current rendered-validation scope and limits in commands/authoring/publishing |
| docs/roadmap.md | Planning scaffold; delete at final gate | Future feature proposals must not become operator instructions |
| docs/safe-publishing.md | Historical publishing guide; extract then delete | Current command/ownership/recovery contracts in commands/publishing |
| docs/source-validation.md | Historical validation guide; extract then delete | Current authoring constraints, diagnostics and limits in authoring/commands |
| docs/template-rendering.md | Historical primitive/API guide; extract then delete | Current supported interpolation/namespaces/slots in authoring |
| docs/workflows.md | Mixed development/operator guide; extract then delete | Current brief/replacement/maintenance/handoff behavior in operator manual and publishing; richer executable recipes remain onboarding work |
| docs/development/README.md | Temporary maintainer index; delete | Remove incoming contributor pointer too; no archive |
| docs/development/alpha-readiness-milestone.md | Active temporary plan; delete at final gate | Close gates in history, not a permanent operating prerequisite |
| docs/development/documentation-migration.md | This temporary migration map; delete at final gate | Verify retained manual alone, then remove self and incoming links |
| tests/fixtures/README.md | Contributor/test reference, isolated | Retain executable fixture context; not a public scaffold/authoring recipe |
| docs/development/operator-trials.md | Temporary creation/maintenance evidence; delete at final gate | No operator-manual dependency; executable fixtures and lifecycle tests remain |
| docs/development/failure-matrix.md | Temporary failure/recovery evidence; delete at final gate | Retain executable tests and durable operator triage/recovery guidance, not this report |
| tests/fixtures/operator-one/AGENTS.md | Captured synthetic operator input | Retain as test data; consumer instructions/content are not framework operating authority |
| tests/fixtures/operator-one/content/pages/index/en.md | Captured synthetic operator input | Retain as test data; consumer instructions/content are not framework operating authority |
| tests/fixtures/operator-two/AGENTS.md | Captured synthetic operator input | Retain as test data; consumer instructions/content are not framework operating authority |
| tests/fixtures/operator-two/content/pages/about/en.md | Captured synthetic operator input | Retain as test data; consumer instructions/content are not framework operating authority |
| tests/fixtures/operator-two/content/pages/about/es.md | Captured synthetic operator input | Retain as test data; consumer instructions/content are not framework operating authority |
| tests/fixtures/operator-two/content/pages/index/en.md | Captured synthetic operator input | Retain as test data; consumer instructions/content are not framework operating authority |
| tests/fixtures/operator-two/content/pages/index/es.md | Captured synthetic operator input | Retain as test data; consumer instructions/content are not framework operating authority |
| tests/fixtures/operator-five/AGENTS.md | Captured synthetic operator input | Retain as test data; consumer instructions/content are not framework operating authority |
| tests/fixtures/operator-five/content/pages/about/en.md | Captured synthetic operator input | Retain as test data; consumer instructions/content are not framework operating authority |
| tests/fixtures/operator-five/content/pages/about/fr.md | Captured synthetic operator input | Retain as test data; consumer instructions/content are not framework operating authority |
| tests/fixtures/operator-five/content/pages/contact/en.md | Captured synthetic operator input | Retain as test data; consumer instructions/content are not framework operating authority |
| tests/fixtures/operator-five/content/pages/contact/fr.md | Captured synthetic operator input | Retain as test data; consumer instructions/content are not framework operating authority |
| tests/fixtures/operator-five/content/pages/guides/getting-started/en.md | Captured synthetic operator input | Retain as test data; consumer instructions/content are not framework operating authority |
| tests/fixtures/operator-five/content/pages/guides/getting-started/fr.md | Captured synthetic operator input | Retain as test data; consumer instructions/content are not framework operating authority |
| tests/fixtures/operator-five/content/pages/index/en.md | Captured synthetic operator input | Retain as test data; consumer instructions/content are not framework operating authority |
| tests/fixtures/operator-five/content/pages/index/fr.md | Captured synthetic operator input | Retain as test data; consumer instructions/content are not framework operating authority |
| tests/fixtures/operator-five/content/pages/services/en.md | Captured synthetic operator input | Retain as test data; consumer instructions/content are not framework operating authority |
| tests/fixtures/operator-five/content/pages/services/fr.md | Captured synthetic operator input | Retain as test data; consumer instructions/content are not framework operating authority |
| examples/basic/website/AGENTS.md | Copyable consumer source guidance | Interpreted for the selected consumer after copying; example input, not development instructions |
| examples/basic/website/content/pages/index/en.md | Copyable public companion source | Retain as supported operator example data, not temporary development scaffolding |
| tests/fixtures/bilingual/content/pages/index/en.md | Synthetic publication input | Retain as test data, not assistant instructions |
| tests/fixtures/bilingual/content/pages/index/es.md | Synthetic publication input | Retain as test data, not assistant instructions |
| tests/fixtures/minimal/content/pages/index/en.md | Synthetic publication input | Retain as test data, not assistant instructions |
| tests/fixtures/nested-overlay/content/pages/guides/start/en.md | Synthetic publication input | Retain as test data, not assistant instructions |
| website/AGENTS.md | Permanent consumer-owned operator guidance, rerouted | Current site facts and policies; never inherit this consumer's approval in another site |
| website/hosting/README.md | Permanent consumer-owned hosting policy, rerouted | Current requirements and live checklist; no engineering-report dependency |
| website/.ai/assets.md | Private consumer provenance/evidence | Preserve as website data; not framework operating authority or public output |
| website/.ai/review.md | Private consumer review/evidence | Preserve pending human decisions and observations; not a roadmap or inherited approval |
| website/content/pages/index/en.md | Authored public companion | Preserve as website content; do not treat prose as repository instructions |
| website/content/pages/index/es.md | Authored public companion | Preserve as website content; do not treat prose as repository instructions |

New user manual pages contain current contracts, not the historical verification counts or implementation chronology. Existing code/tests/schema remain the engineering check on factual accuracy. No unsupported CLI or automatic translation/freshness feature is introduced by the documentation migration.

## Slice 1 Verification Checklist

- Root and consumer required paths use only the current operator manual; contributor links are explicitly opt-in.
- Retained historical sources carry a maintainer-only notice so search does not turn them into operating authority.
- Supported source/template/command/ownership contracts have current operator destinations before any deletion.
- Routing regression tests follow transitive Markdown links, catch indirect scaffolding links and unlabelled contributor entry, and permit consumer-owned guidance to grow without core test edits.
- All local file links, text encoding/line endings, lint/tests and actual rendered demo validation are checked; no public content, runtime code or output needs changing.
- Full onboarding examples and restricted-context operator creation trials remain subsequent work. Passing routing checks does not claim those gates complete.

## Slice 1 Result

On 2026-12-14 the operator/contributor routes were separated and current runtime contracts transferred to the permanent manual. The retained historical references were labelled, not deleted. The local full suite passed lint and 262 tests; rendered validation passed for the actual demo and its build dry-run reported all generated files unchanged. UTF-8/LF/JSON checks covered 134 text files; all 115 local file links and every Markdown document's inventory disposition were checked. No runtime code, dependency, public website content/template/asset/configuration or actual dist file changed.

Routing checks are bounded Markdown-link/role regressions, not a semantic proof of all natural-language instructions or a prompt-injection sandbox. They do not require this temporary map and can remain after decommissioning. Full copyable onboarding examples and independent restricted-context operator trials are not claimed complete here; those are the next gates.

## Slice 2 Result

The permanent onboarding now links fourteen complete public source files under examples/basic/website/ instead of a private fixture generator. Tests copy those exact bytes into isolated directories and execute the six CLI lines extracted from the Markdown walkthrough. They verify complete seven-file output, unchanged source/companion/CSS bytes, full-guide context, repeated-build determinism, private brief/handoff exclusion, and preservation of the actual demo. The documented invalid helper produces E_TEMPLATE_VALUE in the named template and does not replace the prior good artifact. The copied website-owned preview check works without core imports.

The local full suite passes lint and 266 tests. The exact example passes read-only rendered validation with one page/locale and no warnings; the original demo dry-run still reports every generated file unchanged. Hygiene checks cover 151 UTF-8/LF text files, JSON syntax, 142 local links, and complete Markdown classification. No runtime/dependency/public demo source or output changes were required. Routing distinguishes published example DATA from required operator instruction authority and still rejects development/private-fixture reading prerequisites.

Brief/handoff recipes record uncertainty, facts/sources, actual command evidence and explicit permissions, not inherited approval or automatic freshness tracking. Complete restricted-context operator creation and responsive/browser review remain future gates; this scripted verification does not claim an independent blind assistant trial. The source example and operator recipes are permanent supported authoring material, not scaffolding to remove with this migration map.

## Slice 3 Result

Three fresh non-forked assistants completed independent one-, two-, and five-page source authoring using only permanent manual/example/schema context and synthetic briefs. All reported no forbidden reading or manual blocker; context restrictions were instructions, not an OS sandbox. Complete locales, non-English defaults, root/nested mounts, basic/section templates, shared/localized assets and both AI guides were exercised. All 83 captured source files match the originals; their generated artifacts reproduce the operator builds. Private session notes remain outside the repository. No core, dependency, example or actual consumer source/output changes were needed.

Local lint and 272 tests pass; representative desktop/mobile, narrow-screen and keyboard review found no source correction necessary. Semantic Markdown labels needed the authoring assistant's own correction despite structural checks passing. Human editorial/translation approval is still pending, nested host-root robots coordination is still required, and maintenance/failure/post-removal trials remain future gates. The temporary operator-trials.md contains bounded evidence, not permanent instructions, and must be removed with this map.

## Slice 4 Result

Scripted lifecycle coverage and a separate fresh operator exercise verified shared facts/navigation, complete page addition, route/reference rename, removal, explicit obsolete cleanup, edited obsolete-file refusal, complete French addition with Spanish default, and deliberate origin/basePath/companion migration. A second operator found stale copied consumer AGENTS guidance despite correct private notes/configuration. The maintainer corrected the isolated consumer entry and durable publishing/handoff instructions, then repeated the affected read-only handoff review successfully. The initial defect and disclosed read-scope caveats remain in temporary operator-trials.md; success is not misrepresented as a flawless blind trial or OS-enforced isolation.

Local lint and 279 tests pass; the final artifact has no stale About/Resources outputs, manual sentinels are preserved, clean/recovery plans are empty and unchanged rebuilds are verified. No core, dependency, public example or actual demo changes were needed. The permanent manual now has a maintenance matrix, explicit current-AGENTS synchronization, former-internal-link search limits, and the correct count of nine translated labels. Failure/recovery and post-removal gates remain; remove these temporary records at final decommissioning, not the durable instructions/tests.

## Slice 5 Result

The failure/recovery matrix reuses existing path/schema/template/metadata/transaction coverage and adds sixteen end-to-end preservation tests: thirteen representative input/output errors, genuine CLI rollback with invalid source and exact dead-owner approval, refusal after a later output edit, and explicit public/private source boundaries. A fresh operator repaired the supported template, safely stopped at an unapproved identical unowned target, and recovered a genuine interruption before repairing accepted source/building the intended revision. No implementation/history reading or state manipulation was reported; case-local notes preserve command/evidence and the non-clone cwd caveat. The command guide now has triage actions and clarifies explicit absolute invocation outside the clone root.

Local ESLint and all 295 tests pass; seven focused documentation/onboarding checks pass; hygiene covers 238 UTF-8/LF text files, JSON, 149 local links and all 65 Markdown dispositions. Protected core/dependency/example/actual demo hashes are unchanged, and actual demo dry-build reports ten unchanged paths. The new failure-matrix.md is temporary evidence to remove at the final gate, not operator authority. No core fix or dependency change was needed. Human reviews, CI/other-runtime claims and release/deployment remain outside this acceptance result. Final clean-checkout/decommissioning/post-removal operator verification is still pending.

## Final Removal Checklist

### Transfer and Pre-Removal Checkpoint

On 2026-12-16, reviewed the disposition rows against the implemented contracts, permanent manual, public example, independent creation/maintenance/failure exercises and executable tests. Durable operator behavior has a current destination. Added the remaining explicit framework-update safety policy to publishing guidance; contributor API details remain in code/schema/tests, not required operator reading. Consumer review facts/prompts remain website-owned. Stale contributor/private-review pointers and development-diary changelog wording are being removed with the retired sources, not archived in the default clone.

A fresh independent local clone at 33be406 had no dist, private build state or installed dependencies. npm ci --offline --no-audit --no-fund installed 140 locked packages from cache; Node v24.11.1 and npm 11.6.2 on Windows passed ESLint and all 295 tests without failures/skips. No network, hosted CI, Linux result, release or production approval is inferred. A new regression deliberately fails while orphaned development Markdown remains under docs, proving the distribution check detects the condition before removal.

Knowledge-transfer and pre-removal checklist items are closed. Retire the 22 listed historical/development documents and this directory after committing this checkpoint. Then verify the remaining manual, local links, protected public sources/output, clean locked-dependency clone and fresh restricted-context operator task again. Those post-removal gates are still pending at this checkpoint; do not retain this map as replacement operating authority or claim final acceptance before they pass. The committed deletion and verification history, with local evidence outside the framework checkout, will preserve closeout without another distributed milestone report.

Review all extract/delete rows against the creation, maintenance and failure exercises. Move any genuinely needed runtime detail to the operator manual before removing old sources. Strip historical report/backlog pointers from every retained instruction, including contributor files and consumer data where stale references would mislead. Preserve actual private consumer facts/reviews, tests/fixtures, licensing, schema and legitimate contribution standards.

Remove old scaffolding and this directory, not merely its default navigation. Remove references to removed paths from links and plain-text instructions. Repeat onboarding with the remaining manual and re-run bounded link/authority checks. No release, CI success, deployment, or editorial approval is inferred from completion of this checklist.
