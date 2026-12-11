# Implemented Foundation Contracts

Status: Executable foundation behavior. This file does not claim the planned publishing engine exists.

## CLI

Invoke the entry point with node framework/cli.js. File paths in this example assume the repository root; the entry point itself must also work when invoked by absolute path from another working directory.

| Arguments | Exit status | Standard output | Standard error |
|---|---|---|---|
| None | 0 | Foundation help and implementation status | Empty |
| --help alone | 0 | Foundation help and implementation status | Empty |
| Any other argument sequence | 1 | Empty | Unsupported-arguments diagnostic and --help hint |

Help must identify Wragsite and explain that validation/publishing commands are not implemented. It must not claim that build, validate, or deployment work. Exact help wording is not a compatibility promise; these behavioral facts are.

tests/cli.test.js checks this contract against real child processes. Future feature work updates this contract and the tests together. The architecture's acceptance gates become executable tests as the corresponding engine behavior is introduced.
