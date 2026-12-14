# Wragsite Builder Foundation

An information-first website publishing framework operated by AI assistants.

Clone the project into an independent website repository, connect an assistant, and begin with AGENTS.md. Each clone shares the same framework implementation while owning its website files. The first consumer is [Wragsite's introduction/demo](docs/demo-website.md): one logical landing page in English and Spanish, built through the unchanged core. Follow [the first-website milestone](docs/first-website-milestone.md) for implementation slices and acceptance criteria.

## Status

The first-website milestone has local technical acceptance for Slices 0 through 8. The 258-test suite, including an independent en/fr consumer, and lint pass in both the working and fresh locked-dependency checkouts without consumer-specific core edits. See [Milestone Acceptance](docs/milestone-acceptance.md) for reproduction, the AI-operator review, and outstanding human/hosted-CI evidence. This is not a release or production approval.

This foundation loads, inspects, validates, renders, and builds multilingual static websites into local dist/. The bilingual demo is built and locally reviewed; see [Demo Review](docs/demo-review.md). It includes discovery exports, configurable public mount paths, hash-based ownership, private staging/backups, explicit recovery, and obsolete-file cleanup. validate --rendered remains read-only; build writes locally, while clean/recover default to dry-run. The demo is configured for a noindex preview at https://todoenunico.com/wragsite/, with website-owned Apache rules. Remote deployment is not implemented; pending human review means this is not production approval. See [Hosting Configuration](docs/hosting-configuration.md).

Local lint/tests pass; the pushed Slice 6 hosted CI run failed and investigation was explicitly deferred. See the review report for the exact result and remaining work.

## Toolchain

- Node.js 22.13+ within Node 22, or Node.js 24+; prefer an actively supported LTS release.
- Native JavaScript ES modules via `type: module`.
- ESLint 10 with flat configuration.
- Node's built-in test runner for implementation tests as behavior is added.

```bash
npm ci
npm run help
npm run --silent inventory -- --project tests/fixtures/minimal --json
npm run --silent inspect -- --project tests/fixtures/bilingual --page index --locale es --json
npm run --silent validate -- --project tests/fixtures/bilingual --json
npm run --silent validate -- --rendered --project tests/fixtures/bilingual --json
npm run --silent validate -- --rendered --json
npm run lint
npm test
npm run check
npm run build
npm run preview
```

The foundation includes automated CLI, loader, rendering/export, validation, ownership, failure-preservation, and subprocess recovery tests. Package publication and naming availability remain undecided; the package is private to prevent accidental npm publication. GitHub Actions is configured to run lint and tests on Windows and Linux with Node.js 22.13 and 24. Use silent npm or direct node invocation when parsing JSON output.

For the included demo, use npm run build -- --dry-run to inspect the plan, then npm run build to write local output. npm run preview serves [English](http://127.0.0.1:4173/wragsite/en/) and [Spanish](http://127.0.0.1:4173/wragsite/es/) on loopback only. See [Local Preview](docs/local-preview.md). npm run clean and npm run recover are read-only by default. Do not apply builds directly to committed fixture directories; automated tests use isolated copies. See [Safe Local Publishing](docs/safe-publishing.md) for explicit adoption and recovery requirements.

## License and Contributions

Wragsite is licensed under the [MIT License](LICENSE). Preserve its required notices when distributing the framework. Independently authored website content has its own licensing decisions; using Wragsite does not automatically license that content under MIT.

Read [CONTRIBUTING.md](CONTRIBUTING.md) for Conventional Commits, testing expectations, and compatibility policy. Notable changes are recorded in [CHANGELOG.md](CHANGELOG.md). The package version is currently a development baseline, not an announced release.

## Ownership

| Location | Owner |
|---|---|
| src/ | Reusable core |
| docs/ | Framework architecture, workflows, roadmap |
| website/ | Individual website project |
| dist/ | Ready-to-deploy website and manually maintained hosting files |
| .build/ | Private generated build state |

Both llms.txt and llms-full.txt are required global publishing outputs. Rich per-page Markdown companions are required in every declared language. The framework produces static files; copying them to hosting is outside its initial scope.

See docs/architecture.md for the complete initial contract.
