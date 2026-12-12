# Wragsite Builder Foundation

An information-first website publishing framework operated by AI assistants.

Clone the project into an independent website repository, connect an assistant, and begin with AGENTS.md. Each clone shares the same framework implementation while owning its website files. The selected first consumer is Wragsite's introduction/demo: one logical landing page in English and Spanish, not yet implemented. Follow [the first-website milestone](docs/first-website-milestone.md) for the implementation slices and acceptance criteria.

## Status

This foundation implements Slice 1 source loading, not website publishing yet. It includes base schemas, a shared read-only loader, structured diagnostics, and isolated fixtures. See [Project Loading](docs/project-loading.md) for the implemented API. Discovery, inspection commands, full validation, and rendering remain later work.

## Toolchain

- Node.js 22.13+ within Node 22, or Node.js 24+; prefer an actively supported LTS release.
- Native JavaScript ES modules via `type: module`.
- ESLint 10 with flat configuration.
- Node's built-in test runner for implementation tests as behavior is added.

```bash
npm ci
npm run help
npm run lint
npm test
npm run check
```

The foundation includes automated CLI and project-loader contract tests. Package publication and naming availability remain undecided; the package is private to prevent accidental npm publication. GitHub Actions runs lint and tests on Windows and Linux with Node.js 22.13 and 24.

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
