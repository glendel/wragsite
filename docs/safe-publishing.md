# Safe Local Publishing

Audience: Explicit framework-development work only. This retained historical/engineering reference is not website-operator authority and may contain outdated stage descriptions or future proposals. Use the [Operator Manual](README.md) for current supported website behavior. Transfer any remaining durable knowledge before removing this source under the maintainer migration plan; do not require it for website administration.

Status: Slice 6 publishing APIs are implemented. They create a local static artifact, not a deployment to hosting. The real Wragsite demo and browser review remain Slice 7 work.

## API and Ownership

```js
import path from 'node:path';
import { buildProject, cleanProject, recoverProject } from './src/build/build-project.js';

const root = path.resolve('website');
const plan = await buildProject(root, { dryRun: true });
const build = await buildProject(root, { origin: 'https://example.invalid' });
const cleanup = await cleanProject(root); // Read-only by default.
const recovery = await recoverProject(root); // Read-only by default.
```

Configure a complete website before using these examples. Never run applying build/cleanup against the repository's committed test fixtures; tests copy them into isolated temporary projects.

The writer uses the fixed sibling dist/ and .build/wragsite/ layout described in [Guarded Build State](build-state.md). It has no custom destination or broad force option. buildProject accepts origin, dryRun, and adopt. cleanProject accepts origin and apply. recoverProject accepts apply and token and deliberately does not load source content, so invalid content cannot prevent recovery.

Every applying operation acquires the exclusive lock before reading mutable build state. Dry-runs create no directories, lock, stage, or output files; they are observations, not reservations. Normal build/cleanup refuses both existing locks and pending journals. Lock ownership is rechecked during promotion and recovery.

Only planned HTML, Markdown, discovery files, and copy-owned assets become manifest-owned outputs. Explicit existing-public assets remain preserve references and are hash-checked without granting overwrite ownership. Manually maintained hosting files and unreferenced assets remain untouched. An already owned asset cannot silently become an unowned preserve reference; E_BUILD_OWNERSHIP requires an explicit ownership decision outside this initial workflow.

## Planning and Adoption

Prepare and validate the entire in-memory publication before any public writes. A failed source/output validation may leave empty private directories but never changes dist/. Compare every prior manifest-owned file, including obsolete files, with its recorded hash. Missing or edited files fail with E_OUTPUT_CHANGED; the framework does not silently regenerate over them.

An existing unowned target blocks the build even if its bytes happen to equal generated output. Adoption approval is a list of exact records:

```js
await buildProject(root, {
  adopt: [{ path: 'en/index.html', sha256: '<64-character-current-sha256>' }],
});
```

Each approval must name a currently existing unowned file in this exact plan and match its current bytes. Unknown, repeated, stale, already-owned, or unnecessary approvals fail. The conflict diagnostic supplies the current hash for review; it is not an automatic approval. Never turn a conflict into adoption without the human's applicable authorization.

The next manifest records active generated targets and retains no-longer-generated paths as obsolete. Deterministic public bytes and a stable manifest are preserved on identical rebuilds; unchanged outputs are not rewritten. A file/directory transition that conflicts with retained ownership fails rather than implicitly deleting old paths. Resolve it through a deliberate intermediate build and cleanup.

## Transaction Protocol

1. Capture the ownership plan, before/after hashes, and directories that would be newly created.
2. Write private stages, backups, and both manifest snapshots under a unique transaction token. Flush written files and verify backup/stage identity.
3. Write the prepared journal before modifying public output.
4. Recheck lock and before hashes. Replace existing regular files by same-filesystem rename; create new public files with an exclusive hard-link operation followed by removal of the private stage link. New unowned targets are never blindly overwritten.
5. Recheck all expected owned files and preserve references, then replace the private manifest.
6. Persist a committed marker before removing transaction evidence. Finish by removing only the known private transaction tree and journal, then release the matching lock.

Only generated paths are modified. There is no recursive deletion of dist/. Private transaction cleanup uses checked file unlink and empty-directory removal, never a root-wide recursive wipe. File creation/rename requires filesystem support and same-filesystem staging; EXDEV or unsupported operations fail rather than falling back to unsafe in-place writes.

Before the committed marker, ordinary failures attempt rollback from verified backups. Initial-build rollback removes newly generated files and only newly created empty output directories. Prior content and ownership bytes are restored; permissions, timestamps, ACLs, and extended metadata are not promised to be byte-identical. Once committed, recovery finalizes rather than rolling the new artifact back.

If rollback cannot safely finish, E_BUILD_RECOVERY leaves evidence for inspection. A rollback terminal marker makes interrupted cleanup of recovery evidence resumable. A build lock is released on ordinary exception only when its token still matches; process termination leaves the lock for explicit recovery.

This is not a whole-site atomic deployment. A static server or reader can observe a mixed set during file-by-file promotion. File flushing and journals improve process-interruption recovery but do not guarantee survival of every power loss, storage failure, network-filesystem anomaly, or hostile concurrent filesystem mutation. Use a trusted local filesystem and separate hosting deployment controls.

## Recovery

Read-only recovery reports pending state, operation, action, journal entries, and lock identity/liveness. A prepared transaction rolls back; a committed or rolled-back transaction finalizes private cleanup. Backups must match hashes, mutations must agree with both ownership manifests, and outputs must match an expected before/after state. Otherwise recovery fails without clobbering changed evidence.

Applying recovery with a leftover lock requires its exact token and a confirmed dead process on the same host. Age is never used. Live processes, permission-denied/unknown liveness, another host, changed tokens, malformed records, or PID reuse block automatic unlocking. Preserve evidence and investigate manually; there is no force-unlock escape hatch.

```js
await recoverProject(root, { apply: true, token: '<reviewed-dead-owner-token>' });
```

If an ordinary failed operation released its lock but retained a journal, apply can recover without a token. A lock-only interrupted operation can be explicitly unlocked after the same dead-owner checks. Corrupt/partial state requires deliberate manual investigation. Unreferenced private transaction directories are not authoritative journals and are not adopted as recovery instructions.

## Cleanup

cleanProject defaults to a read-only plan; apply=true is a separate deliberate operation. It validates the current source publication and old ownership evidence. Only unchanged manifest-obsolete files absent from the current publication may be deleted. Reintroduced pages or currently referenced assets are protected even before the next build. Never infer cleanup permission by scanning dist/.

Cleanup backs up deleted bytes and updates ownership in the same journaled protocol. Failure restores deleted files and the old manifest. Unowned files, modified obsolete files, symlinks, unsafe paths, and conflicting state are never silently removed. Empty public directories are deliberately left after successful cleanup; they do not justify recursive deletion.

## Results and Testing

Build/cleanup summaries identify applied versus dry-run, deployed=false, output=dist, effective origin, placeholder-origin status, per-path actions and hashes, preserved/protected paths, obsolete files, warnings, and reviewStatus=not-assessed. Placeholder origins require rebuilding before production use. Success does not certify translations, accessibility, indexing, or editorial quality. Obsolete files may remain publicly reachable until explicit cleanup and must be reported.

Structured diagnostics include E_BUILD_PATH, E_BUILD_STATE, E_BUILD_LOCK, E_BUILD_PENDING, E_BUILD_CONFLICT, E_BUILD_ADOPTION, E_BUILD_OWNERSHIP, E_OUTPUT_CHANGED, E_BUILD_IO, and E_BUILD_RECOVERY. Ordinary source/rendering diagnostics retain their existing codes. Unexpected filesystem messages do not expose workstation paths in command diagnostics.

Tests use isolated websites and public directories. Internal JavaScript checkpoint hooks inject exceptions or terminate subprocesses at transaction boundaries; source JSON and CLI flags cannot request fault injection. Coverage includes initial builds, no-op rebuilds, manual assets/hosting files, adoption, invalid content, modified outputs, obsolete cleanup, reintroduced pages, write/delete/manifest failures, rollback failure, process interruption, interrupted rollback, terminal commit recovery, tampered backups/journals, and lock ownership. No production or real consumer files are used.

## Commands

```bash
npm run --silent build -- --dry-run --json
npm run --silent build -- --origin https://example.invalid --json
npm run --silent clean -- --dry-run --json
npm run --silent clean -- --apply --json
npm run --silent recover -- --dry-run --json
npm run --silent recover -- --apply --token <reviewed-dead-owner-token> --json
```

These examples assume website/ has been configured; the real demo arrives in Slice 7. --project selects the source directory, not an arbitrary public destination. Build applies by default; --dry-run requests an observation only. clean and recover default to dry-run and require --apply for changes. --apply and --dry-run cannot be combined. --origin is accepted by build/clean, not recover. --page/--locale are not accepted by any writer. --rendered remains validate-only.

CLI adoption uses repeatable --adopt path=sha256, for example --adopt en/index.html=<reviewed-current-sha256>. Each approval must be separately reviewed. --token is restricted to recover --apply. Other options cannot be repeated. Help works without a configured website; unsupported/ambiguous usage exits 2. Structural/ownership/filesystem failures exit 1, successful plans/operations exit 0.

JSON is a single stdout envelope with ok, command, and data, or failure diagnostics. No progress/parser/warning text is mixed into JSON stdout/stderr. Human output identifies dry-run/apply, effective origin, placeholder warnings, path actions, obsolete files, and the absence of deployment/editorial approval. Use silent npm to suppress npm's own banners. Neither build nor cleanup implicitly commits, pushes, releases, or deploys anything.

## Verification Evidence

Local Windows / Node.js v24.11.1 verification: npm run check passes ESLint and all 229 tests with no skips. Independently exported commit snapshots pass 203 tests for the guarded-state foundation and 223 tests for the publishing engine. UTF-8/LF/final-newline checks, JSON parsing, local documentation links, package/lock agreement, and Git whitespace checks pass. No dependencies were added for Slice 6.

All build, cleanup, crash, and recovery exercises use temporary fixture copies, not the actual consumer dist/. Hosted Windows/Linux CI, browser performance/accessibility, real translations, and production deployment remain separate evidence and are not claimed by these local results.
