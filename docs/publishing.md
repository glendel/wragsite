# Publishing and Maintenance

Audience: Website operators. Build creates a local copyable artifact, not a remote deployment. Review source, URLs, translations, and hosting policy with the human; never treat a successful build as permission to upload, commit, push, release, or enable production indexing.

## Layout and Ownership

The selected source root has sibling dist/ (public files) and .build/wragsite/ (private ownership/locks/journals/stages/backups). Keep projects in separate parent directories: sibling source folders cannot silently share output/private state. There is no arbitrary destination override. Do not copy another website's private state to acquire its files.

Only generated HTML/Markdown/discovery and copy-owned declared assets enter the ownership manifest. Manually maintained .htaccess, unreferenced assets, and explicit existing-public assets remain unowned. The builder never wipes dist/. Source-managed assets are reproducible; existing-public dependencies require their existing bytes. Source content and private .ai/ notes are not automatically public outputs.

Use a trusted local filesystem supporting the staged same-filesystem operations. Avoid concurrent unrelated edits to output/state. Symlinks/junctions, unsafe/case-alias paths, invalid state, and file/directory conflicts fail conservatively. Locks/hash checks are not protection against a hostile process deliberately changing filesystem objects between checks.

## Inspect, Validate, Plan, Build

```bash
npm run --silent validate -- --rendered --json
npm run --silent build -- --dry-run --json
npm run build
```

Use the same --project/--origin selection throughout when not using defaults. Review the dry-run's per-path actions, effective origin/basePath, warnings, ownership conflicts and obsolete files before authorizing writes. Dry-runs write nothing and reserve nothing. Applying build acquires a lock, validates the complete publication, stages privately, rechecks hashes, and promotes generated paths with a recovery journal.

A failed source/output validation does not change dist/. Ordinary promotion failures attempt verified rollback; interrupted/failed rollback may require explicit recovery. This is file-by-file local promotion, not whole-site atomic deployment or a guarantee against every storage/power failure. Success reports deployed=false and reviewStatus=not-assessed. Identical builds leave public bytes unchanged. A .invalid origin is a placeholder, not production-ready output.

## Conflicts and Adoption

An existing unowned target conflicts even when its bytes equal generated content (E_BUILD_CONFLICT). Inspect its purpose/content and preserve unrelated files. With applicable human approval, use the exact relative path and current lowercase SHA-256 from the reviewed conflict, through repeatable --adopt path=sha256 on build. Unknown, stale, duplicate, unnecessary or already-owned approvals fail. The diagnostic supplies evidence, not permission. Never invent an adoption approval just to get a passing build.

Missing/edited manifest-owned files fail with E_OUTPUT_CHANGED instead of being silently overwritten. Do not erase the manifest, hand-edit private records, or delete public files to bypass this protection. Restore/reconcile the intended content with the human. Losing private state loses ownership evidence; existing outputs then require explicit adoption. Switching an owned asset to preserve-only ownership also requires a deliberate ownership decision, not an automatic conversion.

## Maintain Pages and Locales

Change source JSON, rich Markdown, complete translations, and explicit publication dates together when appropriate. Shared copy/navigation belongs in shared locale files; page-specific content belongs in its page. Review facts and HTML/Markdown agreement, not only parser success. Record accepted decisions, source revisions reviewed, pending translations/reviews, command results, and next actions in private website notes for handoff. The framework does not calculate semantic impact or certify freshness automatically.

Adding a page requires its marker and every declared locale pair, supported templates/assets, relationships, and reachable localized navigation. Renaming/removing pages requires updating page references, authored prose/Markdown links, and all language variants. Containers are not pages. Old public URL continuity needs a separately reviewed hosting redirect decision; build does not install redirects. Changing origin/basePath requires deliberate authored-link/canonical review; unchanged Markdown copies are not secretly rebased.

### Change Checklist

Before editing, inspect the current inventory and affected pages/locales, record the intended final map and URL/default-language decisions, and identify unrelated files to preserve. Agree separately on local build, obsolete cleanup and hosting redirects; one permission does not imply another.

Keep the selected website's AGENTS.md synchronized when accepted facts, page map, languages/default, publishing URL or review/permission boundaries change. A correct private handoff must not leave the operator entry file describing an obsolete website. Keep historical evidence clearly marked as history, not competing current instructions. If authority is unclear, ask the human rather than choosing a contradictory note or inferring new permission.

| Change | Source Review | Output Review |
|---|---|---|
| Shared fact or navigation | Every shared locale JSON; repeat the fact in page JSON/companions only where needed, with appropriate dates | Check affected pages in every locale; shared data does not automatically rewrite authored page prose |
| Add page | Marker, every locale JSON/Markdown pair, template/assets and reachable page-key links | New HTML/Markdown for every locale, sitemap and both AI guides |
| Rename route | Move its source directory; update parent/related keys, navigation/footer/actions, template literals and authored links/canonicals in all locales | New routes and discovery references; old generated paths remain until reviewed cleanup; decide old-URL continuity separately |
| Remove page | Remove its source and all active structural/prose references; review assets still needed by other pages | Surviving routes/discovery have no stale links; inspect obsolete paths before cleanup |
| Add locale | Agree code/direction/default, author global copy/labels, every page pair and required localized assets; do not claim completion while any are missing | Whole-site validation, complete reciprocal alternates/x-default, translated navigation and companion/discovery coverage |
| Change origin/basePath | Config plus explicit Markdown canonical/backlinks, prose links, template literals, assets/resource references and hosting source | Derived metadata/discovery use the new target; physical dist layout does not gain a basePath wrapper |

Search source for the old page key and its public URLs, not only JSON navigation. Include separately authored companions and manually maintained templates/CSS/JS/hosting files where present. Validation cannot infer the intent of prose or know that a link to a different HTTP(S) origin was formerly internal; external availability is not checked. An empty search is useful evidence, not an automatic semantic impact analysis.

After editing, run whole-site source/rendered validation and inspect the exact build dry-run using the same project/origin selection. Apply only the reviewed local build. Inspect obsolete output and a separate clean dry-run; apply cleanup only under its own authorization. A current valid publication does not prove old generated files have disappeared. Review the actual artifact, translations and HTML/Markdown agreement, then record decisions, commands, remaining obsolete paths and pending approvals in the [handoff](brief-and-handoff.md). Repeating a build with unchanged sources should report unchanged paths.

## Obsolete Cleanup

Build retains no-longer-generated owned paths as obsolete. They can remain publicly reachable until explicit cleanup; report them instead of assuming removal.

```bash
npm run --silent clean -- --dry-run --json
npm run --silent clean -- --apply --json
```

Review and authorize the bounded apply plan separately. Only unchanged manifest-obsolete paths absent from the current valid publication can be deleted; reintroduced pages/assets are protected. Changed obsolete files, unowned files, unsafe paths, or conflicting evidence fail without silent deletion. Successful cleanup may leave empty public directories. No recursive dist deletion is appropriate.

## Interrupted Builds and Recovery

On E_BUILD_LOCK, E_BUILD_PENDING or E_BUILD_RECOVERY, stop writing and inspect the read-only report:

```bash
npm run --silent recover -- --dry-run --json
```

Preserve the lock, journal, manifest and transaction evidence. Prepared operations roll back; committed/rolled-back operations finish private cleanup. Recovery does not load website content, so invalid content need not block it. Apply only after reviewing its action and relevant ownership/liveness evidence. --apply --token requires the exact reviewed lock token and a confirmed dead process on this host; age alone never expires a lock. If no lock exists but a journal remains, reviewed apply may proceed without a token.

Never remove a live/uncertain/foreign-host lock or fabricate a token. There is no force-unlock command. Corrupt records, changed backups/output, mismatched ownership or unsupported filesystem behavior require explicit maintainer investigation, not deletion of evidence. Do not edit core code as part of routine recovery. If needed, request a separately authorized framework-development task.

## Framework Updates

Routine website work uses the existing framework; there is no automatic upgrade command. A human-authorized framework update is a separate task: review compatibility, preserve consumer sources/manual files and private ownership evidence, and verify the intended core/tooling changes and locked dependencies before applying them. Do not blindly pull upstream over a customized consumer or copy another site's build state. Revalidate and inspect the actual build/obsolete plan after an approved update; framework version changes do not grant new publishing or editorial approval.

## Review and Deliver

Use [Local Preview](local-preview.md) to check languages, navigation, keyboard behavior, readable desktop/mobile layout, images, and machine links. Validation checks planned metadata/links/fragments and discovery coverage, not intrinsic media decoding, CSS/JS resource graphs, remote availability, factual correctness, translations or a performance score.

Prepare only dist contents for upload, including explicitly synchronized hosting files. Never upload .build/, repository instructions, private reviews or credentials. Source-owned hosting files are not copied by build automatically; inspect/merge existing unowned destination rules before synchronizing. Follow [Hosting Configuration](hosting-configuration.md) for the chosen server, root redirects, response types/indexing headers, host-root robots responsibilities and live verification. Noindex/robots policy is not access control, and changing it requires an explicit decision.
