# First Website Milestone Acceptance

Audience: Explicit framework-development work only. This retained historical/engineering reference is not website-operator authority and may contain outdated stage descriptions or future proposals. Use the [Operator Manual](README.md) for current supported website behavior. Transfer any remaining durable knowledge before removing this source under the maintainer migration plan; do not require it for website administration.

Review date: 2026-12-14. Status: Slice 8 technical verification and local milestone acceptance complete. Human editorial acceptance, hosted CI, and production promotion remain separate outstanding evidence/decisions.

## Independent Consumer

tests/fixtures/library.js authors a synthetic Fieldnote Library, independent of website/. It has English/French content, default English, two logical pages (index and guides/reading), two ordered landing sections (catalog before welcome), distinct system/page/section templates, shared CSS, and a catalog CSV. It is a test factory, not a new production website, domain-specific core module, or supported scaffolding command.

tests/consumer-independence.test.js exercises the real CLI from isolated directories and the public APIs:

- inventory, inspect, validate --rendered, build --dry-run, and build work without editing src/ or the real demo.
- Root / and nested /collections/library/ mounts produce complete locale URLs while keeping the physical dist layout unchanged.
- Each case produces fourteen builder-owned files: four HTML, four unchanged Markdown companions, four discovery files, and two assets. A separately authored .htaccess is preserved, bringing that test's output to fifteen files.
- Sitemap XML contains four canonical entries and twelve language-alternate declarations; both AI guides cover every page/locale. Full exports retain the companions' additional context.
- Repeated builds and builds in separate source directories produce identical public bytes. Source hashes remain unchanged; an origin override preserves the mount and validates successfully.
- Removing required French Markdown or introducing an invalid rendered local link fails without changing the previous public files or ownership manifest.
- Private source markers do not enter output. Public text is valid UTF-8/LF with final newlines. Hash checks protect src/, website/, and the actual dist/ from incidental test writes.

All four new acceptance tests passed in isolation. The first fixture draft incorrectly requested nonexistent breadcrumb/child helpers; it was corrected to use the existing contract, not accommodated by a core change. Rendering guidance now explains automatic breadcrumbs/relationship links and section wrappers, helping assistants avoid duplicate IDs and invented placeholders.

## AI Operator Review

The engineering review checks deterministic contracts, output safety, locale/discovery coverage, and regression tests. The operator review asks whether an assistant can find the authoritative files, understand the available commands and template helpers, interpret failures, and hand the project to another assistant without this chat.

The consumer was authored from the framework's JSON/Markdown/template contracts, not copied from the branded demo. Inventory exposed page/locale relationships and output URLs; inspection exposed the French nested route; validation diagnosed the fixture author's unsupported helper rather than silently dropping it. The correction belongs in consumer templates and reusable guidance, not brand-specific core behavior. Explicit root/mounted links and complete locale files remain deliberate authoring responsibilities.

The clone still contains an example consumer, including demo-specific checks and local instructions. [Assistant Workflows](workflows.md#replace-the-included-consumer) now makes that replacement boundary explicit: adapt website-owned guidance, policies, checks, private reviews, and hosting together, without deleting framework tests or inheriting another site's editorial approval. There is no public scaffolding command yet. This is a known ergonomic boundary, not a hidden prerequisite supplied by the original conversation.

## Reproduction

From a fresh clone, install the committed dependency lock and run:

```bash
npm ci
npm run check
node --test tests/consumer-independence.test.js
npm run --silent validate -- --rendered --json
npm run --silent build -- --dry-run --json
npm run build
```

The tests create temporary source/output trees and remove their own temporary directories afterward. Never build directly inside the committed minimal/bilingual fixture directories. A normal build targets the selected website's sibling dist/; it does not authorize upload, production promotion, or blind adoption of existing files. Source-managed assets make the included demo reproducible without the original untracked dist/ or dist.zip.

## Verification Record

Windows / Node.js v24.11.1. The working checkout passed npm run check: ESLint and all 258 tests, with no failures or skips. The four new tests also passed alone. No src/, dependency, or lockfile changes were needed. Public demo content/configuration/templates/assets and the original dist/ remain unchanged; the website's assistant entry point only links to this updated acceptance status.

A fresh local Git clone at test checkpoint 1c738e2 was created under ignored .build/acceptance-checkout, without copying node_modules, dist/, dist.zip, or previous private build state. npm ci --offline --no-audit --no-fund installed all 140 locked packages from the local cache. That clone independently passed ESLint and all 258 tests. This proves a fresh checkout with cached locked dependencies on this machine, not a cold network install, a dependency security audit, or Linux/hosted CI.

The clone's help accurately listed the implemented commands. Its CLI inventoried, rendered-validated, and built a separate library at .build/library-consumer/website with /reference/ URLs and fourteen generated files in that isolated consumer's sibling dist/. The expected scoped-robots warning remained visible; it was not suppressed to make validation appear clean.

A normal npm run build in the clone then generated the included demo from tracked source alone. SHA-256 comparisons confirmed all ten files match the original demo artifact byte-for-byte. The clone's tracked worktree remained clean. The original project's final build dry-run reported all ten generated files unchanged, with no obsolete output. Original .htaccess bytes still match the reviewed website-owned source; no server upload, original artifact rewrite, or dist.zip modification was performed.

The real demo's prior responsive/keyboard/image review and live-preview observations are recorded in [Demo Review](demo-review.md). This independent consumer proof is structural/CLI evidence, not a new browser accessibility or performance certification. No production content or translation approval is inferred from synthetic fixture success.

Final hygiene checks verified 126 tracked/new text files for valid UTF-8, LF/final newlines, JSON syntax where applicable, and 61 local Markdown file links using the existing Markdown parser. Root-relative public URLs were excluded from filesystem-link lookup because source/publication validation checks those against the output inventory. Git whitespace checks passed. After the final guidance updates, the eight independent-consumer and actual-website acceptance tests passed again.

## Outstanding Boundaries

- Human editorial/translation approval and production indexing/promotion remain pending for the real consumer.
- The last inspected hosted CI run failed at Slice 6. Investigation remains deferred at the human's request; local checks, including a fresh checkout, do not certify Windows/Linux hosted jobs.
- The demo host's HTTP/www normalization, origin-root sitemap discovery, and external checker's unknown discovery behavior remain deployment follow-ups. They are not resolved by a sitemap index or by hiding the report.
- Sitemap indexes/splitting, revision-aware freshness tracking, impact analysis, semantic retrieval, plugins, and deployment integrations remain future capabilities. See [Roadmap](roadmap.md).
- Core reuse is demonstrated on this runtime with synthetic inputs, not certified for every business domain, browser, host, or operating system. Optional advanced contracts remain explicit future work.

Slices 0 through 8 now have local technical acceptance evidence. The next work should be selected deliberately with the human from the outstanding reviews or a new framework milestone, rather than silently treating deferred architecture capabilities as implemented. Production approval and a claim of green hosted CI remain separate decisions/evidence.
