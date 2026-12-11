import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { fileURLToPath } from 'node:url';
import test from 'node:test';

const cliPath = fileURLToPath(new URL('../framework/cli.js', import.meta.url));

function runCli(args, cwd) {
  const result = spawnSync(process.execPath, [cliPath, ...args], {
    cwd,
    encoding: 'utf8',
    timeout: 10000,
  });
  assert.ifError(result.error);
  assert.equal(result.signal, null);
  return result;
}

for (const args of [[], ['--help']]) {
  test(`prints honest help for ${JSON.stringify(args)}`, () => {
    const result = runCli(args);
    assert.equal(result.status, 0);
    assert.equal(result.stderr, '');
    assert.match(result.stdout, /Wragsite Builder Foundation/);
    assert.match(result.stdout, /not implemented yet/);
  });
}

for (const args of [['build'], ['--unknown'], ['--help', 'build'], ['--help', '--help']]) {
  test(`rejects unsupported arguments ${JSON.stringify(args)}`, () => {
    const result = runCli(args);
    assert.equal(result.status, 1);
    assert.equal(result.stdout, '');
    assert.match(result.stderr, /Unsupported arguments:/);
    assert.ok(result.stderr.includes(args.join(' ')));
    assert.match(result.stderr, /--help/);
  });
}

test('help works from an unrelated working directory', () => {
  const result = runCli(['--help'], tmpdir());
  assert.equal(result.status, 0);
  assert.equal(result.stderr, '');
  assert.match(result.stdout, /Wragsite Builder Foundation/);
});
