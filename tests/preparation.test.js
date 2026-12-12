import assert from 'node:assert/strict';
import { cp, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import test from 'node:test';
import { prepareProject, validateProject } from '../src/project/validate-project.js';

test('prepares one loaded model and snapshots templates without writing output', async (t) => {
  const directory = await mkdtemp(path.join(tmpdir(), 'wragsite-preparation-'));
  t.after(() => rm(directory, { recursive: true, force: true }));
  const root = path.join(directory, 'website');
  await cp(fileURLToPath(new URL('./fixtures/minimal/', import.meta.url)), root, { recursive: true });
  const prepared = await prepareProject(root);
  assert.equal(prepared.report.valid, true);
  assert.equal(prepared.project.pages[0].key, 'index');
  const original = await readFile(path.join(root, 'templates/pages/basic.html'), 'utf8');
  assert.equal(prepared.templates.get('templates/pages/basic.html'), original);
  await writeFile(path.join(root, 'templates/pages/basic.html'), '<p>Changed later</p>');
  assert.equal(prepared.templates.get('templates/pages/basic.html'), original);
  assert.equal((await validateProject(root)).valid, true);
});
