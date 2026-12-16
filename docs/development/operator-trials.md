# Operator Creation and Maintenance Trials

Audience: explicitly authorized framework maintainers. TEMPORARY DEVELOPMENT SCAFFOLDING, not website-operator instructions. Remove with the alpha-readiness plan at the final decommissioning gate; Git history retains this evidence.

## Method and Boundaries

Three separate assistants started with fresh, non-forked contexts. Each received one synthetic brief, an isolated source/output directory and permission to apply the reviewed local build plan. Their permitted reading was root AGENTS/README, docs/README, getting-started, brief-and-handoff, authoring, commands, publishing, hosting-configuration, local-preview, the project JSON schema as data, and every public basic example source. They were forbidden from reading development/history documents, contributor instructions, private fixtures, core implementation or the real consumer's sources/instructions.

Executing the documented CLI was allowed; inspecting its implementation was not. For the five-page case only, the supplied brief explicitly permitted copying the existing conceptual WebP as data, with dimensions 1536 by 1024 and translated alt text. No other demo context was supplied. All assistants reported no forbidden reading, no manual blocker and no framework customization. This is a context-restricted authoring exercise with reported boundaries, not an operating-system-enforced sandbox, universal model evaluation or an independent security audit.

No publishing, remote access, dependency installation, Git operation or production approval was delegated. The sources live outside the actual consumer. All facts are synthetic; the fixed updatedAt date 2026-12-15 came from the brief rather than an inferred content update. All three retain noindex preview intent and pending human editorial/translation approval.

## Workload and Results

| Consumer | Pages / Locales | Origin / Mount | Public Files |
|---|---|---|---|
| Brook Notes | index; en, default en | https://brook.example.invalid / | 7 |
| Harbor Ledger | index, about; en/es, default es | https://harbor.example.invalid /ledger/ | 15 |
| Lumen Workshop | index, about, services, guides/getting-started, contact; en/fr, default fr | https://lumen.example.invalid /reference/workshop/ | 28 |

Each assistant used inventory, inspect, source validation, rendered validation, a reviewed build dry-run, build and unchanged rebuild. All commands completed successfully. Brook Notes had no warnings. Both nested mounts reported the expected W_SUBDIRECTORY_ROBOTS: only the host-root policy is authoritative; publishing would require host-owner coordination, not overwriting another website's policy. The local preview does not emulate Apache or root redirects.

The source examples use basic bodies, shared navigation/footer and stylesheet. Harbor Ledger adds localized welcome.txt downloads. Lumen Workshop adds two ordered homepage sections, a nested guide action, localized notes.txt, the shared illustration and literal mailto:notes@example.invalid in a consumer-owned contact template. No backend/contact form or invented helper is used.

Each assistant recorded a rejected patch-format attempt and its corrected retry; these were editing-tool mistakes, not CLI or documentation failures. The five-page author also found misleading labels for llms.txt and llms-full.txt in its Markdown companions and corrected them before the final validation/build cycle. Structural validation had accepted those links: semantic label accuracy still needs review. No undocumented maintainer intervention or manual repair of the authored sources was required.

Private briefs, handoffs and raw command evidence remain in the local operator-trials/run-1 artifact directories, outside the repository. They are not required documentation. Agent identities/context restrictions are reported for bounded provenance, not as proof of human review.

## Reproduction and Regression Coverage

Captured tests/fixtures/operator-one, operator-two and operator-five contain all 83 authored source files byte-for-byte, excluding only private .ai/ records. These include source configurations, content, companions, templates, assets, consumer AGENTS and copied preview-policy checks. The image is copied without conversion. A byte comparison against every original authored source passed. In-memory publication from each capture also matched every originally built generated file exactly. No second generator recreated the content.

operator-creation.test.js copies those concrete sources into fresh temporary directories. It checks page/locale/default/mount identity, complete output inventories, no-write dry-runs, preservation of an unowned .htaccess, active HTML language/canonical/x-default, JSON-LD WebPage identity, byte-identical standalone companions, full-guide text coverage, compact-guide coverage, parsed sitemap/alternate counts, shared/localized assets, sections/contact, private-note exclusion, unchanged rebuilds and unchanged source/output hashes. The three copied preview-policy checks also run in the full suite.

Local Node v24.11.1 on Windows: npm run check passes ESLint and 272 tests, with no failures or skips. This is not a measured Linux result or a hosted CI claim. Actual demo rendered validation succeeds with only the already known mount warning; its build dry-run reports all ten owned files unchanged. Aggregate hashes of src, website, dist, examples, package.json and package-lock.json exactly match their pre-slice values.

Repository hygiene checks pass for 235 text files (strict UTF-8, LF, final newline), JSON syntax, 144 local Markdown file links, and explicit migration dispositions for all 64 Markdown documents. git diff --check and the four operator-authority routing regressions also pass after the closeout documentation edits.

## Browser Review

Read-only loopback previews served each isolated dist at its declared mount. Representative homepage screenshots were reviewed at 1280x800 and 390x844, with an additional 320px-wide geometry check for all three and a lower-page narrow screenshot for Lumen Workshop. Viewport changes were followed by reloads to obtain settled screenshots after the browser initially returned stale-sized captures. Final screenshots show wrapped text/navigation without incoherent overlap. The document scroll width did not exceed the viewport; the declared image decoded at 1536x1024 and resized to 343px wide at the 390px viewport.

Keyboard Tab/Enter activated the localized skip link and focused main on each site. Visible links navigated Harbor Ledger's Spanish about page and switched to its English equivalent; Lumen Workshop's homepage action reached the French nested guide, whose English switch retained the nested route. Its contact link exposed the intended static mailto target without sending email. Metadata retained the declared public origin, not the loopback preview origin. Local screenshots remain with the trial artifacts, not the framework manual. Temporary preview processes are stopped after review.

These are representative browser observations, not an accessibility, performance, translation or semantic-content certification. No source changes were needed after review. Hosted CI, real hosting redirects/root policy, external availability and production promotion were not investigated.

## Gate

Slice 3's three creation proofs are complete: documentation-only operators produced complete workloads through existing commands, captured inputs reproduce their artifacts, and no consumer-specific core edits were needed. No operator-manual correction was required by these trials. Slice 4 must still prove everyday maintenance and complete-locale lifecycle behavior; later failure/recovery and post-scaffolding-removal trials remain necessary before assessing an alpha candidate.

## Maintenance Exercise

Slice 4 extends the evidence above with a fresh non-forked AI operator maintaining an isolated copy of the synthetic Harbor Ledger consumer. It received the accepted change sequence and only permanent operator-manual/source access; executing the public CLI was allowed, not reading core implementation or framework tests/development history. The approved input was the earlier consumer source outside the checkout, with private notes excluded, not a private fixture recipe. Scope included local application of exact reviewed build plans and separately reviewed unchanged obsolete cleanup, plus one explicitly disposable output edit/exact restoration experiment. No deployment, Git, dependency or live-host action was delegated.

| Stage | Accepted Change | Observed Local Result |
|---|---|---|
| Baseline | index/about, en/es, Spanish default, original /ledger/ target | 15 owned paths created; two unowned sentinel files preserved |
| Shared edit | Fictional self-directed-learning fact and Project/Proyecto label, consistent page prose/companions | 12 replaced, 3 unchanged |
| Add | Complete resources page in en/es with navigation/parent/related references | 4 created, 7 replaced, 8 unchanged |
| Rename | about to project; all active references/canonicals updated; no redirects for synthetic unpublished URLs | 4 created, 11 replaced, 4 unchanged; four old About outputs explicitly cleaned |
| Remove | resources and active references removed | 7 replaced, 8 unchanged; four obsolete paths retained until reviewed cleanup |
| Safety refusal | Append to owned obsolete en/resources.md, then restore only exact saved bytes | clean dry-run exits 1 with E_OUTPUT_CHANGED; modified output preserved; repaired dry-run then reviewed apply removes four unchanged files |
| Locale | Complete French global/page/companion/localized download sources before registry update; Spanish remains default | 5 created, 7 replaced, 8 unchanged; no fallback |
| URL migration | https://harbor-archive.example.invalid and /reference/notes/; deliberately rewrite authored canonical/backlinks/prose links | 16 replaced, 4 unchanged; physical paths unchanged; no obsolete output |
| Repeat | Reviewed dry-run then unchanged build | All 20 owned paths unchanged; empty default clean plan |

Every one of the eight applied build cycles matched the reviewed per-path plan. Source/dist hashes and exact command/stdout/exit records are retained in local maintenance-trials/run-1 evidence, not published or required operator reading. All eight obsolete About/Resources HTML/Markdown paths are absent. Manual .htaccess and assets/manual.txt sentinel bytes survive every step. The operator did not attempt clean apply while output was modified; the independent scripted regression covers both dry-run and apply refusal, including unchanged public and private-state bytes.

The operator recorded two incidental retries: a final inventory wrapper accidentally passed an unsupported positional argument (E_CLI, exit 2) before a successful documented invocation, and its audit initially compared unordered hash records before using sorted path/hash pairs. Neither required a framework change. It also disclosed that a whole-source read displayed the copied consumer preview check: this was approved consumer input, not framework test/implementation context, but the broad prohibition on reading tests was ambiguous. Reading boundaries were instructed, not OS-enforced; do not claim an audited zero-context security isolation.

### Handoff Finding and Correction

A second fresh, read-only operator could reconstruct the final state and obtained successful inventory, inspect, rendered validation, build dry-run, clean dry-run and recovery dry-run. It found an important consistency defect: private notes/configuration had the new state but copied consumer AGENTS.md still described old pages, locales and target. The original authoring trial therefore did NOT pass handoff consistency without intervention.

The maintainer synchronized only that isolated consumer-owned entry file to accepted current facts and appended a transparent addendum preserving the original audit as historical evidence. No public content/output or private build state was changed. Permanent publishing and handoff guidance now explicitly requires keeping the selected consumer AGENTS.md current rather than burying new facts only in private notes. The maintenance guide also gains a source/output change checklist and warns that former internal HTTP links can look external after an origin migration. The authoring guide's label count was corrected from ten to the nine actual schema labels; no schema change was made.

The second operator disclosed an initial overbroad hash sweep of trial-parent helper/evidence bytes, outside its named source/output/state scope; it did not display or use those files' prose/code, or read framework implementation/tests/history. Preserve this limitation. Its assisted post-fix recheck passed: current instructions/configuration/handoff agree, rendered validation succeeds, all twenty owned paths are unchanged, clean is empty and recovery has no pending operation. Hashes/file sets across all 57 selected source/output/state files stayed unchanged during the read-only recheck, including manual sentinels. Recheck reads remained within the revised named boundaries. This is not a new blind trial; the initial trial was not flawless and the framework does not semantically validate natural-language instructions.

### Engineering Verification

website-maintenance.test.js adds one lifecycle test with six subtests, using only disposable copies. It checks shared propagation, complete page addition, explicit parent/related/nav/footer/prose maintenance on rename/removal, retained obsolete paths and explicit cleanup, edited-output refusal, source/private-state preservation, staged missing French source failures, a complete locale and localized asset, deliberate companion migration, parsed canonical sitemap/alternate counts, Spanish x-default, complete AI discovery, exclusion of private notes, no stale active URLs, exact final file set and deterministic rebuilds. Its generated small test prose/navigation exercise contracts, not semantic translation quality; this is distinct from the separately authored operator consumer.

Local npm run check passes ESLint and 279 tests, no failures/skips, on Node v24.11.1/Windows. The focused final lifecycle and operator documentation/onboarding checks also pass. In-memory preparation of the final operator source matches every generated public file byte-for-byte: six page/locale records, sixteen generated HTML/Markdown/discovery files, four copied assets and two unowned manual files, with no obsolete files. No new browser review, CI result, Linux execution, release, translation approval or remote deployment is claimed. The persistent mount warning still requires host-root robots coordination before hosting. No core/dependency/example/actual demo source or output changed.

Repository hygiene passes for 236 UTF-8/LF text files, JSON syntax, 145 local Markdown file links and all 64 Markdown migration dispositions; git diff --check is clean. Aggregate protected-tree hashes still match the pre-slice framework, dependency, example and actual demo baselines.

Slice 4 is complete after the disclosed handoff correction and successful recheck. Slice 5's broader failure/recovery matrix and the final post-scaffolding-removal review remain outstanding; this is not an alpha release.
