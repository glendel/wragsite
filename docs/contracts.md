# Implemented Foundation Contracts

Status: Executable foundation behavior. This file does not claim the planned publishing engine exists.

## CLI

Invoke the entry point with node src/cli.js. File paths in this example assume the repository root; the entry point itself must also work when invoked by absolute path from another working directory.

| Arguments | Exit status | Standard output | Standard error |
|---|---|---|---|
| None | 0 | Foundation help and implementation status | Empty |
| --help alone | 0 | Foundation help and implementation status | Empty |
| Any other argument sequence | 1 | Empty | Unsupported-arguments diagnostic and --help hint |

Help must identify Wragsite and explain that validation/publishing commands are not implemented. It must not claim that build, validate, or deployment work. Exact help wording is not a compatibility promise; these behavioral facts are.

tests/cli.test.js checks this contract against real child processes. Future feature work updates this contract and the tests together. The architecture's acceptance gates become executable tests as the corresponding engine behavior is introduced.

## Project Loading

Slice 1 adds a read-only loadProject API, base schemas, structured ProjectLoadError diagnostics, and isolated fixtures. See [Project Loading](project-loading.md) for exact inputs, defaults, return values, error codes, and current limitations. tests/project-loader.test.js exercises the source-loading contract.
