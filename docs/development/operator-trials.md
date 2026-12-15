# Operator Creation Trials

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
