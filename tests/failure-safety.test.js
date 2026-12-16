import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { cp, mkdir, mkdtemp, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import test from 'node:test';
import { buildProject } from '../src/build/build-project.js';

const cli = fileURLToPath(new URL('../src/cli.js', import.meta.url));
const buildModule = new URL('../src/build/build-project.js', import.meta.url).href;
const secret = 'SYNTHETIC_PRIVATE_FAILURE_SENTINEL';
async function snapshot(root) {
  const files = {};
  async function visit(directory, prefix = '') {
    for (const entry of await readdir(directory, { withFileTypes: true })) {
      const key = prefix + entry.name;
      if (entry.isDirectory()) await visit(path.join(directory, entry.name), `${key}/`);
      else files[key] = createHash('sha256').update(await readFile(path.join(directory, entry.name))).digest('hex');
    }
  }
  await visit(root);
  return files;
}
async function fixture(t) {
  const directory = await mkdtemp(path.join(tmpdir(), 'wragsite-failure-'));
  t.after(() => rm(directory, { recursive: true, force: true }));
  const root = path.join(directory, 'website');
  const dist = path.join(directory, 'dist');
  const state = path.join(directory, '.build/wragsite');
  await cp(new URL('./fixtures/operator-two/', import.meta.url), root, { recursive: true });
  await mkdir(path.join(dist, 'assets'), { recursive: true });
  await writeFile(path.join(dist, '.htaccess'), '# unrelated manual hosting\n');
  await writeFile(path.join(dist, 'assets/manual.txt'), 'unowned sentinel\n');
  await buildProject(root);
  return { directory, root, dist, state };
}
function run(root, args, status = 0) {
  const result = spawnSync(process.execPath, [cli, ...args, '--project', root, '--json'], { cwd: tmpdir(), encoding: 'utf8', timeout: 30000 });
  assert.ifError(result.error);
  assert.equal(result.signal, null);
  assert.equal(result.status, status, result.stdout + result.stderr);
  assert.equal(result.stderr, '');
  const envelope = JSON.parse(result.stdout);
  assert.equal(envelope.ok, status === 0);
  return envelope;
}
async function edit(root, file, change) {
  const value = JSON.parse(await readFile(path.join(root, file), 'utf8'));
  change(value);
  await writeFile(path.join(root, file), `${JSON.stringify(value, null, 2)}\n`);
}
const enJson = 'content/pages/index/en.json';
const esJson = 'content/pages/index/es.json';
const esMd = 'content/pages/index/es.md';
const template = 'templates/pages/basic.html';
const append = async (root, file, text) => writeFile(path.join(root, file), await readFile(path.join(root, file), 'utf8') + text);
const failures = [
  { name: 'missing locale JSON', file: esJson, code: 'E_FILE_READ', locale: 'es', mutate: (root) => rm(path.join(root, esJson)) },
  { name: 'missing companion', file: esMd, code: 'E_FILE_READ', locale: 'es', mutate: (root) => rm(path.join(root, esMd)) },
  { name: 'malformed JSON', file: enJson, code: 'E_JSON_PARSE', locale: 'en', mutate: (root) => writeFile(path.join(root, enJson), `{ ${secret}`) },
  { name: 'unknown field', file: enJson, code: 'E_SCHEMA', locale: 'en', mutate: (root) => edit(root, enJson, (data) => { data.unsupported = secret; }) },
  { name: 'malformed frontmatter', file: esMd, code: 'E_FRONTMATTER', locale: 'es', mutate: async (root) => writeFile(path.join(root, esMd), (await readFile(path.join(root, esMd), 'utf8')).replace('language: es', `language: !unsupported ${secret}`)) },
  { name: 'invalid calendar date', file: enJson, field: '/updatedAt', code: 'E_DATE', locale: 'en', mutate: (root) => edit(root, enJson, (data) => { data.updatedAt = '2026-02-30'; }) },
  { name: 'unsafe asset path', file: enJson, field: '/assets/welcome/src', code: 'E_ASSET_PATH', locale: 'en', mutate: (root) => edit(root, enJson, (data) => { data.assets.welcome.src = '../outside.txt'; }) },
  { name: 'missing declared asset', file: 'config/build.json', code: 'E_ASSET', mutate: (root) => rm(path.join(root, 'assets/shared/site.css')) },
  { name: 'unknown template helper', file: template, code: 'E_TEMPLATE_VALUE', mutate: (root) => append(root, template, '\n{{ rendered.notAHelper }}\n') },
  { name: 'missing required template slot', file: template, code: 'E_TEMPLATE_REQUIRED', mutate: (root) => writeFile(path.join(root, template), '<h1>{{ page.content.title }}</h1>\n') },
  { name: 'broken local fragment', file: 'en/index.html', code: 'E_OUTPUT_FRAGMENT', mutate: (root) => append(root, template, '\n<a href="/ledger/en/#absent">Missing fragment</a>\n') },
  { name: 'duplicate HTML ID', file: 'en/index.html', code: 'E_OUTPUT_ID', mutate: (root) => append(root, template, '\n<div id="main">Duplicate</div>\n') },
  { name: 'reserved page route', file: 'content/pages/assets', code: 'E_ROUTE', mutate: async (root) => {
    await mkdir(path.join(root, 'content/pages/assets'));
    await writeFile(path.join(root, 'content/pages/assets/shared.json'), '{}\n');
  } },
];

for (const failure of failures) {
  test(`CLI rejects ${failure.name} with actionable diagnostics and preserves the entire last good project`, async (t) => {
    const { root, directory } = await fixture(t);
    await failure.mutate(root);
    const before = await snapshot(directory);
    for (const args of [['validate', '--rendered'], ['build', '--dry-run'], ['build']]) {
      const envelope = run(root, args, 1);
      const diagnostic = envelope.diagnostics.find((item) => item.code === failure.code && item.file === failure.file);
      assert.ok(diagnostic, JSON.stringify(envelope));
      assert.equal(typeof diagnostic.field, 'string');
      assert.ok(diagnostic.reason.length > 0);
      if (failure.field) assert.equal(diagnostic.field, failure.field);
      if (failure.locale) {
        assert.equal(diagnostic.locale, failure.locale);
        assert.equal(diagnostic.page, 'index');
      }
      for (const item of envelope.diagnostics) {
        assert.ok(!path.isAbsolute(item.file));
        assert.ok(!item.file.includes('\\'));
      }
      assert.ok(!JSON.stringify(envelope).includes(secret));
      assert.deepEqual(await snapshot(directory), before);
    }
  });
}

async function interrupt(t) {
  const data = await fixture(t);
  const { root, dist, state } = data;
  const baseline = { output: await snapshot(dist), state: await snapshot(state) };
  await edit(root, enJson, (value) => { value.body.paragraphs.push('An accepted synthetic revision awaiting publication.'); });
  await append(root, 'content/pages/index/en.md', '\nAn accepted synthetic revision awaiting publication.\n');
  const intended = await readFile(path.join(root, enJson));
  const code = `import {buildProject} from ${JSON.stringify(buildModule)};await buildProject(${JSON.stringify(root)},{},{checkpoint(phase){if(phase==='after-public-write')process.exit(73)}});`;
  const child = spawnSync(process.execPath, ['--input-type=module', '-e', code], { encoding: 'utf8', timeout: 30000 });
  assert.ifError(child.error);
  assert.equal(child.status, 73, child.stderr);
  return { ...data, baseline, intended };
}

test('CLI recovers a genuinely interrupted build with invalid source, exact dead-owner approval and byte-identical rollback', async (t) => {
  const { root, directory, dist, state, baseline, intended } = await interrupt(t);
  await writeFile(path.join(root, enJson), '{ INVALID_SOURCE');
  const interrupted = await snapshot(directory);
  assert.equal(run(root, ['build'], 1).diagnostics[0].code, 'E_BUILD_LOCK');
  const plan = run(root, ['recover', '--dry-run']).data;
  assert.equal(plan.pending, true);
  assert.equal(plan.applied, false);
  assert.equal(plan.action, 'rollback');
  assert.equal(plan.lock.ownerDead, true);
  assert.ok(plan.changes.length > 0);
  assert.equal(run(root, ['recover', '--apply', '--token', '00000000-0000-0000-0000-000000000000'], 1).diagnostics[0].code, 'E_BUILD_LOCK');
  assert.deepEqual(await snapshot(directory), interrupted);
  assert.equal(run(root, ['recover', '--apply', '--token', plan.lock.token]).data.pending, false);
  assert.deepEqual(await snapshot(dist), baseline.output);
  assert.deepEqual(await snapshot(state), baseline.state);
  assert.equal(await readFile(path.join(root, enJson), 'utf8'), '{ INVALID_SOURCE');
  assert.equal(run(root, ['recover']).data.pending, false);
  await writeFile(path.join(root, enJson), intended);
  assert.equal(run(root, ['validate', '--rendered']).data.valid, true);
  const reviewed = run(root, ['build', '--dry-run']).data;
  const applied = run(root, ['build']).data;
  assert.deepEqual(applied.changes, reviewed.changes);
  assert.ok(run(root, ['build']).data.changes.every((change) => change.action === 'unchanged'));
});

test('CLI recovery refuses a later output edit without deleting the dead-owner lock, journal or backups', async (t) => {
  const { root, directory, dist } = await interrupt(t);
  const plan = run(root, ['recover']).data;
  await append(dist, plan.changes[0].path, '\nA later manual edit requiring human reconciliation.\n');
  const before = await snapshot(directory);
  for (const args of [['recover'], ['recover', '--apply', '--token', plan.lock.token]]) {
    assert.equal(run(root, args, 1).diagnostics[0].code, 'E_BUILD_RECOVERY');
    assert.deepEqual(await snapshot(directory), before);
  }
});

test('build publishes only declared public inputs, not private prompts, instructions, credentials or source directories', async (t) => {
  const { root, dist } = await fixture(t);
  const before = await snapshot(dist);
  for (const file of ['.ai/prompt.md', '.env', 'AGENTS.md', 'hosting/private.conf', 'checks/private.md', 'assets/shared/unused-private.txt', '.build/private.json', '.git/private.txt']) {
    await mkdir(path.dirname(path.join(root, file)), { recursive: true });
    await writeFile(path.join(root, file), `${secret}\n`);
  }
  const source = await snapshot(root);
  assert.ok(run(root, ['build']).data.changes.every((change) => change.action === 'unchanged'));
  assert.deepEqual(await snapshot(dist), before);
  assert.deepEqual(await snapshot(root), source);
  for (const file of Object.keys(before)) assert.ok(!(await readFile(path.join(dist, file), 'utf8')).includes(secret));
  // Deliberately authored public prose is public; directory exclusion is not DLP.
  await edit(root, enJson, (value) => { value.body.paragraphs.push('PUBLIC_SYNTHETIC_DISCLOSURE'); });
  run(root, ['build', '--dry-run']);
  run(root, ['build']);
  assert.ok((await readFile(path.join(dist, 'en/index.html'), 'utf8')).includes('PUBLIC_SYNTHETIC_DISCLOSURE'));
});
