# Brief and Handoff Recipes

Audience: Website operators. Keep these plain Markdown notes privately in the selected website's .ai/ directory. They are optional records, not builder configuration, schema extensions, instructions above the human, or an automatic freshness/approval engine. Use the current operator manual for framework behavior and website/AGENTS.md for accepted local instructions.

Never put credentials or sensitive private facts into public JSON/Markdown/templates/assets. The builder excludes private directories from automatic copying, but cannot protect secrets deliberately quoted into public content. Notes from a different consumer are not this consumer's approval. Empty fields are unresolved questions, not facts to invent.

## Initial Brief

Adapt this into .ai/brief.md after discussion. Record which facts are confirmed, who supplied them, and what decisions still require approval. Do not promote placeholders into facts or automatically declare the example approved.

```markdown wragsite-brief
# Website Brief

WRAGSITE_PRIVATE_ONBOARDING

Status: Pending human confirmation.

## Purpose and Authority

- Purpose and audience: [ask the human]
- Authoritative factual sources and dates checked: [record actual sources]
- Confirmed facts: [only accepted facts, with source]
- Unknown or disputed facts: [questions; do not invent answers]
- Content/privacy exclusions: [what must not be published]

## Information Map

- Proposed page keys and purpose: [index and agreed additional pages]
- Navigation/parent/related decisions: [accepted links, or pending]
- Declared locale codes/directions and default: [complete locale plan]
- Translation and HTML/Markdown review responsibility: [name/role, pending if unknown]

## Publishing and Permissions

- Origin and basePath: [confirmed target or explicit placeholder]
- Preview/production indexing and access policy: [explicit decision]
- Hosting family and entry behavior: [confirmed requirements, not guessed rules]
- Authorized file edits/build actions: [actual human scope]
- Git commit/push, upload, cleanup/adoption and production promotion: Not authorized unless separately recorded from human instructions.
- Human editorial/translation approval: Pending.
```

The marker identifies private example notes; it is not a security feature. Replace descriptive placeholders with the actual brief, keep uncertainty visible, and minimize retained private data. Record approvals with their scope/source; an assistant's paraphrase or a passing test does not create authorization.

## Handoff

Adapt this into .ai/handoff.md when another assistant may continue. Record observed command results, not commands you intended to run. Use the actual selected source directory and runtime when reporting evidence. Distinguish structural validation from factual/translation/browser/host review.

```markdown wragsite-handoff
# Website Handoff

WRAGSITE_PRIVATE_ONBOARDING

Status: Work not yet verified. No approval is inferred.

## Context and Authority

- Human objective and accepted brief location: [reference the actual private brief]
- Accepted decisions and human instruction source: [scope and unresolved decisions]
- Selected source directory, page map and locale registry: [actual values]
- Current origin/basePath/indexing policy: [actual values]

## Work and Evidence

- Source files changed and why: [actual paths; preserve unrelated edits]
- Source revision/hashes reviewed: [actual commit/hash if measured; otherwise not recorded]
- Commands run, working directory, runtime and observed results: Not run.
- Build/adoption/obsolete/recovery status: Not inspected.
- Browser, translation, editorial and hosting reviews: Pending.
- Public artifact location and deployment status: Not built or deployed by this record.

## Continue Safely

- Remaining questions, failures and next bounded action: [specific next step]
- Human approvals still required: [explicit list]
- Commit/push/upload/production/cleanup permissions: Not authorized unless independently confirmed in the recorded human scope.
- Required guidance: repository AGENTS.md, current operator manual, selected website guidance, and accepted local brief. Do not use development backlogs as website requirements.
```

Before handing off, reconcile the selected website's AGENTS.md with accepted current facts, pages, locales/default, URL and permission/review boundaries. Do not leave stale current instructions merely because newer values appear in private notes; label historical evidence separately. Unresolved instruction conflicts must be reported to the human, not silently resolved by a successful build.

The next assistant should verify current files and inspect state again; a handoff is evidence, not a reservation or protection from concurrent edits. Changed facts/translations/content may require renewed review. There is no automatic revision-aware review invalidation, semantic impact report, or RAG service behind these notes. Ask when scope is unclear, and follow [Publishing and Maintenance](publishing.md) before writing, adopting, cleaning or recovering output.
