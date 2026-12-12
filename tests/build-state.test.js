import assert from 'node:assert/strict';
import { mkdir, mkdtemp, readFile, rm, symlink, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { acquireLock, buildLayout, digest, inspectFile, loadManifest, releaseLock, validateState } from '../src/build/state.js';

async function fixture(t) {
  const directory = await mkdtemp(path.join(tmpdir(), 'wragsite-state-'));
  t.after(() => rm(directory, { recursive: true, force: true }));
  const root = path.join(directory, 'website');
  await mkdir(root);
  return { directory, root, layout: await buildLayout(root) };
}
const rejection = (code) => (error) => {
  assert.ok(error.diagnostics?.some((item) => item.code === code), JSON.stringify(error.diagnostics));
  return true;
};

test('derives fixed paths without creating output or private state', async (t) => {
  const { root, layout, directory } = await fixture(t);
  assert.equal(layout.dist, path.join(directory, 'dist'));
  assert.equal(layout.state, path.join(directory, '.build/wragsite'));
  assert.equal(layout.project, 'website');
  assert.equal(await inspectFile(layout.dist, 'en/index.html'), null);
  assert.equal(await loadManifest(layout), null);
  assert.equal(layout.website, root);
});

test('validates state records and rejects traversal, duplicate, case, and prefix collisions', () => {
  const entry = { path: 'en/index.html', sha256: 'a'.repeat(64), kind: 'html', status: 'active' };
  const manifest = { schemaVersion: 1, project: 'website', origin: 'https://example.invalid', files: [entry] };
  assert.equal(validateState(manifest, 'manifest'), manifest);
  for (const files of [
    [{ ...entry, path: '../manual.txt' }], [{ ...entry, path: '.htaccess' }],
    [entry, entry], [entry, { ...entry, path: 'EN/index.html' }],
    [{ ...entry, kind: 'file', path: 'assets/file' }, { ...entry, kind: 'file', path: 'assets/file/child' }],
  ]) assert.throws(() => validateState({ ...manifest, files }, 'manifest'), rejection('E_BUILD_STATE'));
});

test('exclusive lock rejects another writer and releases only its own identity', async (t) => {
  const { layout } = await fixture(t);
  const lock = await acquireLock(layout);
  await assert.rejects(acquireLock(layout), rejection('E_BUILD_LOCK'));
  await assert.rejects(releaseLock(layout, { ...lock, token: '00000000-0000-4000-8000-000000000000' }), rejection('E_BUILD_LOCK'));
  assert.equal(JSON.parse(await readFile(path.join(layout.state, 'lock.json'))).token, lock.token);
  await releaseLock(layout, lock);
  const next = await acquireLock(layout);
  assert.notEqual(lock.token, next.token);
  await releaseLock(layout, next);
});

test('guarded inspection rejects case aliases and symbolic links/junctions', async (t) => {
  const { layout, directory } = await fixture(t);
  await mkdir(path.join(layout.dist, 'en'), { recursive: true });
  await writeFile(path.join(layout.dist, 'en/index.html'), 'old');
  assert.equal((await inspectFile(layout.dist, 'en/index.html')).sha256, digest('old'));
  await assert.rejects(inspectFile(layout.dist, 'EN/index.html'), rejection('E_BUILD_PATH'));
  const outside = path.join(directory, 'outside');
  await mkdir(outside);
  await symlink(outside, path.join(layout.dist, 'escape'), process.platform === 'win32' ? 'junction' : 'dir');
  await assert.rejects(inspectFile(layout.dist, 'escape/file'), rejection('E_BUILD_PATH'));
});

test('a symlinked state root and malformed manifest fail without touching their targets', async (t) => {
  const { layout, directory } = await fixture(t);
  const outside = path.join(directory, 'outside');
  await mkdir(outside);
  await mkdir(path.dirname(layout.state));
  await symlink(outside, layout.state, process.platform === 'win32' ? 'junction' : 'dir');
  await assert.rejects(acquireLock(layout), rejection('E_BUILD_PATH'));
  await rm(layout.state);
  await mkdir(layout.state);
  await writeFile(path.join(layout.state, 'manifest.json'), '{malformed');
  await assert.rejects(loadManifest(layout), rejection('E_BUILD_STATE'));
});
