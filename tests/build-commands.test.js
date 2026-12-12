import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { cp, mkdir, mkdtemp, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import test from 'node:test';
import { acquireLock, buildLayout, digest, releaseLock } from '../src/build/state.js';

const cli = fileURLToPath(new URL('../src/cli.js', import.meta.url));
const fixtures = fileURLToPath(new URL('./fixtures/', import.meta.url));
async function fixture(t) {
  const directory = await mkdtemp(path.join(tmpdir(), 'wragsite-build-cli-'));
  t.after(() => rm(directory, { recursive: true, force: true }));
  const root = path.join(directory, 'website');
  await cp(path.join(fixtures, 'bilingual'), root, { recursive: true });
  return { root, directory };
}
function run(args, cwd = tmpdir()) {
  const result = spawnSync(process.execPath, [cli, ...args], { cwd, encoding: 'utf8', timeout: 20000 });
  assert.ifError(result.error);
  assert.equal(result.signal, null);
  return result;
}

test('CLI build dry-run is read-only and actual build produces both complete locales', async (t) => {
  const { root, directory } = await fixture(t);
  let result = run(['build', '--dry-run', '--project', root, '--json']);
  assert.equal(result.status, 0, result.stdout);
  assert.equal(result.stderr, '');
  assert.equal(JSON.parse(result.stdout).data.applied, false);
  assert.deepEqual(await readdir(directory), ['website']);
  result = run(['build', '--project', root, '--origin', 'https://preview.example.invalid', '--json']);
  assert.equal(result.status, 0, result.stdout);
  assert.equal(result.stderr, '');
  const data = JSON.parse(result.stdout).data;
  assert.equal(data.applied, true);
  assert.equal(data.deployed, false);
  assert.equal(data.origin, 'https://preview.example.invalid');
  assert.equal(data.changes.length, 8);
  assert.match(await readFile(path.join(directory, 'dist/es/index.html'), 'utf8'), /https:\/\/preview.example.invalid\/es\//);
  assert.ok((await readFile(path.join(directory, 'dist/llms-full.txt'))).length > 0);
});

test('clean and recover default to no-write plans and help works without project sources', async (t) => {
  const { root, directory } = await fixture(t);
  for (const command of ['clean', 'recover']) {
    const result = run([command, '--project', root, '--json']);
    assert.equal(result.status, 0, result.stdout);
    assert.equal(JSON.parse(result.stdout).data.applied, false);
    assert.equal(result.stderr, '');
  }
  assert.deepEqual(await readdir(directory), ['website']);
  const help = run(['build', '--help']);
  assert.equal(help.status, 0);
  assert.match(help.stdout, /--adopt/);
});

test('build CLI requires exact explicit adoption and never assumes identical files are owned', async (t) => {
  const { root, directory } = await fixture(t);
  await mkdir(path.join(directory, 'dist/en'), { recursive: true });
  await writeFile(path.join(directory, 'dist/en/index.html'), 'manual');
  let result = run(['build', '--project', root, '--json']);
  assert.equal(result.status, 1);
  assert.equal(JSON.parse(result.stdout).diagnostics[0].code, 'E_BUILD_CONFLICT');
  result = run(['build', '--project', root, '--adopt', `en/index.html=${digest('manual')}`, '--json']);
  assert.equal(result.status, 0, result.stdout);
  assert.equal(result.stderr, '');
  assert.ok(JSON.parse(result.stdout).data.changes.some((item) => item.action === 'adopt'));
});

test('live locks block build and cannot be force-unlocked by recovery', async (t) => {
  const { root } = await fixture(t);
  const layout = await buildLayout(root);
  const lock = await acquireLock(layout);
  try {
    const build = run(['build', '--project', root, '--json']);
    assert.equal(build.status, 1);
    assert.equal(JSON.parse(build.stdout).diagnostics[0].code, 'E_BUILD_LOCK');
    const recovery = run(['recover', '--apply', '--token', lock.token, '--project', root, '--json']);
    assert.equal(recovery.status, 1);
    assert.equal(JSON.parse(recovery.stdout).diagnostics[0].code, 'E_BUILD_LOCK');
  } finally { await releaseLock(layout, lock); }
});

test('build-family flags reject ambiguous or misplaced usage', () => {
  for (const args of [
    ['build', '--apply'], ['build', '--adopt', 'anything'], ['validate', '--dry-run'],
    ['clean', '--apply', '--dry-run'], ['clean', '--adopt', 'anything'],
    ['recover', '--token', 'anything'], ['recover', '--origin', 'https://example.invalid'],
    ['build', '--page', 'index'], ['recover', '--apply', '--apply'],
  ]) {
    const result = run([...args, '--json']);
    assert.equal(result.status, 2, JSON.stringify(args));
    assert.equal(result.stderr, '');
    assert.equal(JSON.parse(result.stdout).diagnostics[0].code, 'E_CLI');
  }
});

test('silent npm build wrapper emits only the JSON plan', async (t) => {
  if (!process.env.npm_execpath) return t.skip('Run through npm run check to test the npm wrapper.');
  const { root } = await fixture(t);
  const result = spawnSync(process.execPath, [process.env.npm_execpath, 'run', '--silent', 'build', '--',
    '--dry-run', '--project', root, '--json'], { cwd: fileURLToPath(new URL('../', import.meta.url)), encoding: 'utf8', timeout: 20000 });
  assert.ifError(result.error);
  assert.equal(result.status, 0, result.stdout);
  assert.equal(result.stderr, '');
  assert.equal(JSON.parse(result.stdout).data.applied, false);
});
