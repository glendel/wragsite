# Milestone: First Successful Website

Audience: Explicit framework-development work only. This retained historical/engineering reference is not website-operator authority and may contain outdated stage descriptions or future proposals. Use the [Operator Manual](README.md) for current supported website behavior. Transfer any remaining durable knowledge before removing this source under the maintainer migration plan; do not require it for website administration.

Status: Technical implementation and local acceptance complete for Slices 0 through 8. See [Milestone Acceptance](milestone-acceptance.md) for independent-consumer/fresh-checkout evidence and [Demo Review](demo-review.md) for browser evidence. Human editorial approval, deferred hosted CI, and production promotion remain separate outstanding items.

Slice 7 closeout includes generic basePath support, the website-owned Apache preview configuration, and live response/sitemap observations. Host-root sitemap discovery, HTTP/www normalization, human editorial approval, and deferred CI remain explicit follow-ups, not completed work. Sitemap indexes/splitting are a later framework capability; see [Roadmap](roadmap.md). Slice 8 proves independent reuse and locked-dependency reproduction without core customization.

## 1. Outcome

Build Wragsite's introduction/demo as one logical landing page, fully published in English (en) and Spanish (es), using reusable framework code and website-owned content, templates, and assets.

An assistant must be able to load the project, understand its pages, inspect resolved content, validate it, and build a copyable static website. Humans must be able to review both language versions in a browser. Bots and AI systems receive HTML, rich Markdown, sitemap.xml, llms.txt, and llms-full.txt.

The milestone proves the publishing workflow. It does not claim that every capability in the architecture is implemented or that external systems will index or cite the result.

## 2. Scope and Decisions

- The demonstration is Wragsite's own introduction, not an OpenMAS-specific website.
- Default locale: en. Declared locales: en and es. Each page requires both complete JSON/Markdown pairs.
- One public logical page: index. Nested routes are exercised by synthetic integration fixtures, not extra public demo pages.
- Website source lives under website/. Reusable implementation lives under src/.
- Content, templates, and configuration can be replaced without editing framework code.
- Simple HTML partials, explicit placeholders, and focused rendering helpers remain the template strategy.
- Structural errors block the build. Editorial review concerns can be reported without blocking generation.
- Both AI guide exports are mandatory. No truncation of llms-full.txt.
- Deployment and production promotion remain outside the framework.
- No domain, production URL, logo, testimonials, or product capability may be invented as an established fact.

Use https://example.invalid as an explicit nonproduction fixture/demo origin until a real origin is supplied. The build must accept an explicit origin override without rewriting content. Do not describe a placeholder-origin artifact as ready for production; the summary identifies its origin and the need to rebuild before production use.

## 3. Demonstration Content Brief

The landing page should explain what Wragsite is, how the human/assistant/framework responsibilities fit together, what artifacts it produces, and how someone can begin exploring the repository.

Initial sections:

1. Introduction: Wragsite name, literal purpose, concise summary, and repository link.
2. Workflow: human direction, assistant administration, validation, and static output.
3. Information model: pages, relationships, translated content, and templates.
4. Machine access: Markdown companions, sitemap, llms.txt, and llms-full.txt.
5. Project status and resources: distinguish demonstrated behavior from planned features.

Markdown expands the same information with terminology, examples, boundaries, and limitations. It is separately authored, copied unchanged, and reviewed for factual agreement with HTML. Copy must not advertise planned functionality as delivered.

Use generic section structures such as text, lists, and links; avoid framework helpers tied to Wragsite's section names or marketing copy. Provide a modest relevant visual asset, such as a project-owned publishing-flow illustration, with an accessible textual equivalent. Essential meaning must remain in HTML rather than text embedded only in an image.

Initial design is readable, restrained, responsive, and keyboard accessible. Presentation follows the information structure. Public Markdown and AI guide links remain accessible to humans too.

## 4. Expected Public Artifact

```text
dist/
  assets/
    ...shared CSS and visual assets...
  robots.txt
  sitemap.xml
  llms.txt
  llms-full.txt
  en/
    index.html
    index.md
  es/
    index.html
    index.md
```

Preserve any existing manually maintained hosting files and unowned assets. No root index.html is generated. Hosting owns root handling and directory indexes.

Private indexes, staging, manifests, recovery journals, and review reports stay outside public output. Do not copy website/.ai/ or assistant guidance into dist/.

## 5. Slice Tracker

Update this table as work proceeds. Complete a slice only when its acceptance evidence exists.

| Slice | Outcome | Depends on | Status |
|---|---|---|---|
| 0 | Milestone, consumer, locales, and acceptance plan | Foundation | Complete |
| 1 | Loadable project contract and synthetic fixtures | 0 | Complete |
| 2 | Discovery, routes, inventory, and inspection | 1 | Complete |
| 3 | Source validation and Markdown identity | 2 | Complete |
| 4 | In-memory HTML and asset rendering | 3 | Complete |
| 5 | Discovery exports and rendered-link validation | 4 | Complete |
| 6 | Safe staged build, ownership, recovery, and cleanup | 5 | Complete |
| 7 | Real bilingual demo content and browser review | 6 | Complete |
| 8 | Consumer independence and final acceptance evidence | 7 | Complete (local) |

## 6. Slice 1: Project Contract and Fixtures

Define focused base schemas and load build configuration, language registry, shared translated content, page shared configuration, and locale data. Use maintained schema/frontmatter/content parsers as appropriate, with focused dependencies and a committed lockfile.

Introduce one shared pipeline/context rather than separate loaders in each command. Resolve filesystem inputs from an explicit project root, not assumptions about the current working directory. Validate origin configuration and keep page configuration separate from localized content.

Create small synthetic fixtures for a minimal page with empty shared.json, a two-locale landing page, and a container with a nested page. Filesystem tests operate on isolated temporary copies.

Acceptance: invalid configuration has actionable file/field diagnostics; defaults are documented; fixtures contain no real consumer-specific core behavior. Tests distinguish valid from invalid input rather than merely asserting that files exist.

## 7. Slice 2: Discover, Resolve, and Inspect

Discover page directories through shared.json. Diagnose orphan locale files. Derive page keys, canonical HTML URLs, companion URLs, and locale output directories. Reject invalid routes, nested index segments, duplicate locale identities, output collisions, and path escapes.

Resolve parent/related/navigation references and documented defaults. Containers do not become pages or breadcrumb links. Require complete declared locale coverage. Define deterministic ordering.

Introduce inventory and inspect commands with readable and JSON output. Inspection exposes effective values, derived paths, and source provenance. These commands never modify dist/.

Acceptance: index and nested fixture URLs match the architecture; regional locale casing is tested; unknown relationships and parent cycles fail; inspecting content does not depend on a real website brand or a particular shell.

## 8. Slice 3: Validate Sources and Companions

Require page titles, descriptions, explicit valid updatedAt dates, and content appropriate to the chosen basic/landing layout. Enforce matching required section content across locales. Validate template names and local asset references.

Parse required Markdown frontmatter, matching title, description, and language against page identity. Check optional canonical and required HTML backlink. Require a nonempty meaningful body; leave semantic quality to assistant/human review. Preserve original Markdown bytes for standalone publication.

Introduce validate with stable exit statuses and structured diagnostics. Validation loads the whole project and later incorporates rendered checks from Slice 5. Keep error reporting separate from valid JSON result output. Document supported local-link syntax and fragment semantics rather than silently accepting unsupported constructs.

Acceptance: missing Spanish JSON/Markdown, malformed frontmatter, inconsistent identity, invalid dates, and missing referenced local assets fail with page/locale/file/field context. Failures leave existing public output unchanged. Review-needed but structurally valid content is not classified as a structural failure.

## 9. Slice 4: Render HTML and Assets

Implement simple, escaped placeholders and reusable HTML partials. Website-owned basic and landing templates select the main layout; system partials supply the document shell. Repeated sections use generic data-driven helpers. Raw markup comes only from trusted rendering functions.

Render UTF-8 HTML with lang/dir, H1, description, canonical, reciprocal language links, social defaults, appropriate common JSON-LD, skip link, navigation/footer, and exact Markdown alternate links. Generate URLs from one resolved record. Reject script-breaking JSON-LD, unsafe URL schemes, unresolved placeholders, and missing templates.

Plan shared/localized asset destinations and distinguish source-managed assets from explicitly referenced existing public assets. Supply localized alt text and image dimensions where relevant. Keep essential content usable without JavaScript.

Acceptance: render both layouts and both languages into memory/private staging; test text/attribute escaping, URL safety, JSON-LD parseability, missing placeholders, and nested-page asset/companion links. Rendering never silently inserts absent content.

Implemented evidence: renderProject and renderPreparedProject produce in-memory UTF-8/LF HTML and explicit asset plans without writing dist/. Synthetic tests cover both layouts, both locales, nested routes, metadata, captured-input determinism, hostile interpolation, active document-head requirements, and conflicting asset destinations. See [Project Rendering](project-rendering.md). No public demo or publishing command is claimed at this stage.

## 10. Slice 5: Discovery Exports and Output Validation

Generate sitemap.xml, robots.txt, llms.txt, and llms-full.txt from the same resolved publication inventory. Include only canonical HTML in the sitemap, with reciprocal alternates and explicit lastmod. Ensure default-locale/x-default behavior is explicit and does not invent an unmanaged root page.

llms.txt links to every locale/page companion and canonical HTML. llms-full.txt includes every complete companion body with page key, locale, source URLs, update date, clear boundaries, and deterministic linked contents. Aggregate frontmatter becomes labeled metadata; standalone companions remain unchanged.

Parse generated HTML/XML/Markdown as appropriate to verify local pages, assets, fragments, metadata, and discovery coverage. Resolve same-origin absolute links against the planned artifact. Remote third-party link checks are optional and separate from deterministic offline validation.

Acceptance: no page/locale is omitted from discovery; special characters are serialized correctly; full exports never truncate; nested fixture links resolve correctly; private metadata stays private; HTML and companion bytes are checked without claiming semantic equivalence of their prose.

Implemented evidence: preparePublication assembles the full in-memory inventory; validate --rendered checks exports, local links, fragments, metadata, and locale-local reachability. Standalone companions remain unchanged; aggregate bodies use structured serialization and scoped links/anchors. Synthetic tests cover malformed XML, missing coverage, private output paths, corrupted metadata, deterministic output, and unchanged dist/ files. See [Discovery Exports](discovery-exports.md) and [Publication Validation](publication-validation.md). Disk promotion remains Slice 6.

## 11. Slice 6: Safe Build and Cleanup

Introduce build only after the full pipeline can validate and prepare all outputs. Stage privately, compare hashes, and promote only after successful validation. Record a private generated-file manifest and explicit source ownership.

Protect unowned files and detect manually edited generated outputs. Require explicit adoption before replacing existing unowned outputs. Add a build lock, backup/recovery journal, and deterministic output ordering. Expose recovery guidance; do not claim a collection of file replacements is a whole-site atomic deployment.

Track obsolete files until explicit cleanup. Provide a dry-run cleanup plan and a separate apply operation restricted to unchanged manifest-owned obsolete files. Never recursively wipe dist/. Build summaries report origin, outputs, conflicts, review concerns, and stale public files awaiting cleanup.

Acceptance: invalid builds preserve a byte-identical previous dist/; successful rebuilds preserve manual .htaccess/assets; identical inputs produce identical public bytes; simulated promotion errors exercise restoration; manifest/lock/path escapes and changed generated files fail safely; removing a page yields a visible, bounded cleanup plan.

Implemented evidence: build/clean/recover APIs and commands enforce explicit ownership and path/hash adoption. Tests cover guarded paths, exclusive locks, private stages/backups, manifest/journal consistency, ordinary rollback, interrupted processes and rollback, post-commit finalization, modified evidence, preserved manual assets, obsolete cleanup, and reintroduced-page protection. Dry-runs perform no filesystem writes. See [Safe Local Publishing](safe-publishing.md). No real consumer output or hosting deployment is produced during these tests.

## 12. Slice 7: Bilingual Landing Demo

Populate website/ with the content brief, en/es configuration, rich companions, templates, shared CSS, and relevant visual assets. Replace earlier wording that implied no consumer was selected. No changes to framework behavior may be necessary merely to customize the demo's copy, branding, or section order.

Review English and Spanish prose and update explicit publication dates when meaningful content changes. Use a configurable placeholder origin until a real one is supplied. Add explicit staging indexing guidance; do not assume a staging hostname prevents indexing.

Build and preview using a simple static server. Check desktop and mobile screenshots, keyboard navigation, heading hierarchy, readable text, missing assets, language navigation, and public machine-readable links. Measure file sizes and report any agreed budget exceptions. Do not invent performance scores without measuring them.

Acceptance: both pages and companions are usable, complete, factually consistent, and accurately describe implemented capability. Review feedback is recorded; unresolved human approval is reported rather than assumed. The artifact needs no Node.js server at request time.

Implemented evidence: website/ contains the complete en/es landing source, rich companions, templates, CSS, and a compressed conceptual visual. The unchanged core produces the real ten-file artifact deterministically. Browser review across mobile/tablet/desktop widths, keyboard navigation, language switching, image loading, and discovery access is recorded in [Demo Review](demo-review.md), alongside byte measurements and local test results. Human editorial/translation approval is pending. Hosted Slice 6 CI failed; further investigation was explicitly deferred by the human. No production deployment or ranking/accessibility certification is claimed.

## 13. Slice 8: Prove Reuse and Close the Milestone

Create an isolated second synthetic website with different name, origin, page content, section order, and assets. Build it without modifying framework code. This is a test fixture, not another maintained production consumer.

Run the full check suite and inspect the generated artifact. Verify source guidance, implemented contracts, command help, roadmap, and changelog agree. Verify UTF-8/LF and no private project/build records in public output.

Record evidence in a milestone acceptance report: commands, runtime, test counts, output paths, determinism results, failure-preservation checks, and browser review observations. Distinguish local checks from actual GitHub CI results. Verify Windows/Linux jobs when available; report pending evidence honestly.

Acceptance: an assistant can follow repository instructions from project discovery through building both the demo and synthetic consumer. A fresh clone with locked dependencies can reproduce the workflow. Build success does not automatically authorize commit, push, release, or deployment.

## 14. Command Surface

Slice 8 evidence: tests/consumer-independence.test.js builds an independently authored en/fr library through CLI/API paths at root and nested mounts; validates complete discovery/unchanged companions; verifies deterministic bytes and failure preservation; and protects the real consumer/core from test writes. Both the working checkout and a fresh local clone passed 258 tests plus lint. The clone rebuilt all ten demo files identically. See [Milestone Acceptance](milestone-acceptance.md) for runtime, reproduction boundaries, and pending nonlocal/human evidence.

inventory, inspect, source-stage validate, opt-in validate --rendered, build, clean, and recover are implemented. A separate npm run preview tool serves the built static artifact on loopback. Build applies locally by default; clean/recover default to dry-run. Impact analysis remains planned. Current help distinguishes read-only inspection from local file-writing commands.

```bash
npm run --silent inventory -- --json
npm run --silent inspect -- --page index --locale es --json
npm run --silent validate -- --json
npm run --silent validate -- --rendered --json
npm run build -- --origin https://example.invalid
npm run clean -- --dry-run
npm run clean -- --apply
npm run recover -- --dry-run
npm run preview
npm run check
```

inventory, inspect, validate, build, and clean must share project selection and diagnostic conventions. Detailed argument contracts are written and tested in the slice introducing them. JSON output must remain machine-parseable without unrelated progress logs on stdout.

## 15. Definition of Done

- One logical landing page is published completely in en and es.
- All expected public artifacts exist, are linked correctly, and contain no private records.
- The source can be inspected and validated without publishing.
- Missing translations and broken references fail with useful diagnostics.
- Identical inputs produce identical public output.
- Validation/promotion failures and cleanup respect output ownership.
- Nested fixture routes and a second synthetic website prove generic behavior.
- Human pages are reviewed on desktop/mobile and with keyboard navigation.
- Automated tests, lint, documentation, and available CI evidence agree with delivered behavior.
- Remaining review concerns, placeholder origins, and deferred capabilities are explicitly reported.

## 16. Deferred Work

Full source-revision translation tracking, general impact analysis, shared fact/entity registries, semantic retrieval, plugins, rich domain schemas, imports, framework upgrade automation, draft publication policies, scheduling, and deployment integrations remain later milestones. The basic pipeline should leave clear extension points without building these systems speculatively.

## 17. Working Method

For each slice, define its observable contracts, write focused failing tests for core behavior, implement, run relevant checks, and update status/evidence. Keep all tests isolated from the real consumer's output. Share progress and explain decisions that affect the contract. Refine the plan when implementation reveals a concrete problem, recording the reason rather than silently changing agreed requirements.

The local technical milestone is complete. Agree on subsequent review work or a new milestone before expanding scope. Human editorial approval, deferred CI diagnosis, host-policy follow-ups, and production promotion remain explicitly separate; they are not silently waived by successful local checks.
