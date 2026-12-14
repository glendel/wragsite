# Contributing to Wragsite

## Scope and Setup

Audience: Explicitly authorized framework contributors, not assistants administering a website. A website task does not authorize core development. Website operators begin at the [Operator Manual](docs/README.md); this file is an opt-in role switch only when the human asks to change Wragsite itself.

Keep reusable implementation in src/ and individual website files in website/. Do not introduce brand-specific behavior into the core. Read the current operator contracts before changing their implementation. Maintainers may use the [temporary development index](docs/development/README.md) for retained engineering references and the active plan; it is not operator authority and is scheduled for removal after durable knowledge is migrated.

Use Node.js 22.13+ within Node 22, or Node.js 24+. Install the locked dependencies with npm ci and run npm run check. Tests use node:test and node:assert/strict. No external test framework is required initially.

Use UTF-8 text and LF line endings on every platform. .gitattributes enforces LF for text in Git; .editorconfig supplies matching editor defaults. For a new clone, set repository-local core.autocrlf=false and core.eol=lf if local Git configuration would otherwise convert line endings. These local settings are not distributed by cloning; the committed attributes are.

Treat Linux compatibility as a development requirement: match filename/import casing exactly, use Node.js path APIs for filesystem paths, use forward slashes for URLs, and avoid platform-specific shell utilities in shared scripts. Preserve Windows support and verify Linux behavior through CI rather than forcing inaccurate case-sensitivity or permission settings on a Windows filesystem.

## Layout and Naming

- src/: reusable implementation; introduce responsibility-based subdirectories only as modules are implemented.
- tests/: automated tests named *.test.js; reusable synthetic website inputs belong in tests/fixtures/ when introduced.
- docs/: framework documentation using descriptive lowercase kebab-case filenames.
- website/: consumer-owned configuration, content, templates, schemas, assets, and assistant guidance.
- dist/: public website output; .build/: private generated state. These have distinct ownership and must never be confused.
- .github/workflows/: CI workflows. Keep tool configuration at the root in standard tool-recognized filenames.

Use lowercase kebab-case for ordinary module/directory names, camelCase for functions/variables, and PascalCase for classes. Preserve ecosystem conventions such as README.md, AGENTS.md, LICENSE, locale identities such as es-CO.json, and JSON Schema names ending in .schema.json. Use explicit .js extensions in relative ESM imports and node: prefixes for Node.js built-ins. These are project conventions rather than a claim that every Node.js project must use the same layout.

Keep the CLI entry point at src/cli.js for now. Add bin/ or a package bin mapping only when a distributed executable is actually introduced. Avoid generic utils/ dumping grounds, empty placeholder directories, and speculative plugin/package structures.

## Contracts and Test-First Development

The current operator manual, executable schemas and tests describe supported behavior. Retained historical contracts/architecture notes are maintainer reference only; future proposals are not implemented requirements. When adding core behavior, define its observable contract, write a focused failing test, implement the smallest useful change, and refactor with the tests passing. For a bug, add a regression test when practical. Explain exceptions where test-first work adds no useful evidence, such as a prose-only correction.

Prefer behavior, diagnostics, exit statuses, and filesystem outcomes over private implementation details or whole-output snapshots. Integration fixtures should be small, synthetic, and independent of a real website. Use isolated temporary directories for filesystem tests; never modify a consumer's dist/ during tests.

Prioritize locale completeness, route collisions, deterministic output, discovery coverage, and output preservation as those features are implemented. Do not create passing placeholder tests for planned functionality. Zero discovered tests is not evidence of tested behavior.

## Commit Messages

Use [Conventional Commits 1.0.0](https://www.conventionalcommits.org/en/v1.0.0/):

```text
<type>[optional scope][!]: <description>
```

Use an English, concise, imperative description. Common types are feat, fix, docs, test, refactor, perf, build, ci, and chore. Use a scope when it makes the affected component clearer. A roughly 72-character subject is a project preference, not a requirement of the specification.

```text
chore: establish Wragsite builder foundation
feat(discovery): identify page directories
fix(routes): reject colliding output paths
test(cli): cover unsupported arguments
```

Mark incompatible changes with ! and include a BREAKING CHANGE footer explaining the impact and migration. Commit-message review is manual initially; no local hook or automated commit-message enforcement is installed. Keep commits focused and do not commit or push without the applicable user authorization.

## Changelog and Compatibility

Record notable consumer-visible changes under CHANGELOG.md's Unreleased section. Describe outcomes rather than dumping commit messages. Routine internal edits do not each require an entry. Announce releases with a deliberate version/tag/date update; a package version alone does not establish a release.

Use Semantic Versioning. During 0.x development, breaking contract changes increment the minor version and document migration; compatible additions and fixes increment the patch version. This 0.x mapping is a project policy. From 1.0 onward, incompatible changes increment major, compatible features minor, and fixes patch.

The public contract includes supported CLI behavior, documented content/configuration schemas, output URL rules, ownership guarantees, and structured diagnostics as they become implemented. Internal refactors alone do not change that contract.

## License and Review

Contribute framework material you are entitled to provide under MIT and preserve required third-party notices. Website content may use separate licenses. Check the intended commit contents for credentials, private handoffs, generated state, and unrelated files.

Before submitting changes, run npm run check, explain what changed and why, report limitations, and update contracts or the changelog when relevant. CI is configured for Windows/Linux on Node.js 22.13 and 24. Hosted CI results must be verified on GitHub; local success alone does not prove those jobs passed.
