import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { cp, mkdir, mkdtemp, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import test from 'node:test';
import { unified } from 'unified';
import remarkParse from 'remark-parse';

const repo = fileURLToPath(new URL('../', import.meta.url));
const example = path.join(repo, 'examples/basic/website');
const cli = path.join(repo, 'src/cli.js');
const parser = unified().use(remarkParse);
async function blocks(file, meta) {
  const tree = parser.parse(await readFile(path.join(repo, file), 'utf8'));
  return tree.children.filter((node) => node.type === 'code' && node.meta === meta);
}
function run(cwd, args) {
  const result = spawnSync(process.execPath, args, { cwd, encoding: 'utf8', timeout: 30000 });
  assert.ifError(result.error);
  assert.equal(result.signal, null);
  return result;
}
async function snapshot(root) {
  const result = {};
  async function visit(directory, prefix = '') {
    let entries;
    try { entries = await readdir(directory, { withFileTypes: true }); }
    catch (error) { if (error.code === 'ENOENT') return; throw error; }
    for (const item of entries) {
      const key = `${prefix}${item.name}`;
      if (item.isDirectory()) await visit(path.join(directory, item.name), `${key}/`);
      else result[key] = createHash('sha256').update(await readFile(path.join(directory, item.name))).digest('hex');
    }
  }
  await visit(root);
  return result;
}
async function fixture(t) {
  const directory = await mkdtemp(path.join(tmpdir(), 'wragsite-onboarding-'));
  t.after(() => rm(directory, { recursive: true, force: true }));
  const root = path.join(directory, '.build/onboarding/website');
  await cp(example, root, { recursive: true });
  return { directory, root, dist: path.join(directory, '.build/onboarding/dist') };
}
async function walkthrough(directory) {
  const commands = await blocks('docs/getting-started.md', 'wragsite-check');
  assert.equal(commands.length, 1);
  const lines = commands[0].value.split('\n').filter((line) => line.trim());
  assert.equal(lines.length, 6);
  const reports = [];
  // This documented subset has plain whitespace-separated arguments, not shell syntax.
  for (const line of lines) {
    assert.match(line, /^node src\/cli\.js [a-z0-9 /.-]+$/);
    const [node, entry, ...args] = line.split(/\s+/);
    assert.equal(node, 'node');
    assert.equal(entry, 'src/cli.js');
    const result = run(directory, [cli, ...args]);
    assert.equal(result.status, 0, result.stdout + result.stderr);
    assert.equal(result.stderr, '');
    const envelope = JSON.parse(result.stdout);
    assert.equal(envelope.ok, true);
    reports.push(envelope);
  }
  return reports;
}

test('the exact public starter and documented CLI walkthrough build a complete unchanged-source page', async (t) => {
  const { directory, root, dist } = await fixture(t);
  const originalExample = await snapshot(example);
  const originalDemo = await snapshot(path.join(repo, 'dist'));
  const recipes = new Map([['wragsite-brief', 'brief.md'], ['wragsite-handoff', 'handoff.md']]);
  await mkdir(path.join(root, '.ai'));
  for (const [meta, file] of recipes) {
    const [recipe] = await blocks('docs/brief-and-handoff.md', meta);
    assert.ok(recipe, meta);
    await writeFile(path.join(root, '.ai', file), `${recipe.value}\n`);
  }
  const sources = await snapshot(root);
  const reports = await walkthrough(directory);
  assert.equal(reports[0].data.pages.length, 1);
  assert.equal(reports[1].data.derived.canonicalUrl, 'https://example.invalid/en/');
  assert.equal(reports[2].data.stage, 'source');
  assert.equal(reports[3].data.rendered, true);
  assert.equal(reports[4].data.applied, false);
  assert.equal(reports[5].data.applied, true);
  assert.equal(reports[5].data.placeholderOrigin, true);
  const output = await snapshot(dist);
  assert.deepEqual(Object.keys(output).sort(), ['assets/site.css', 'en/index.html', 'en/index.md', 'llms-full.txt', 'llms.txt', 'robots.txt', 'sitemap.xml']);
  assert.deepEqual(await readFile(path.join(dist, 'en/index.md')), await readFile(path.join(root, 'content/pages/index/en.md')));
  assert.deepEqual(await readFile(path.join(dist, 'assets/site.css')), await readFile(path.join(root, 'assets/shared/site.css')));
  assert.ok((await readFile(path.join(dist, 'llms-full.txt'), 'utf8')).includes('A separate companion can explain more than the HTML'));
  for (const file of Object.keys(output)) {
    const text = await readFile(path.join(dist, file), 'utf8');
    assert.ok(!text.includes('WRAGSITE_PRIVATE_ONBOARDING'), file);
  }
  const repeated = JSON.parse(run(directory, [cli, 'build', '--project', '.build/onboarding/website', '--json']).stdout);
  assert.ok(repeated.data.changes.every((item) => item.action === 'unchanged'));
  assert.deepEqual(await snapshot(dist), output);
  assert.deepEqual(await snapshot(root), sources);
  assert.deepEqual(await snapshot(example), originalExample);
  assert.deepEqual(await snapshot(path.join(repo, 'dist')), originalDemo);
});

test('the documented intentional template error is actionable and preserves the last good output', async (t) => {
  const { directory, root, dist } = await fixture(t);
  await walkthrough(directory);
  const before = await snapshot(dist);
  const [broken] = await blocks('docs/getting-started.md', 'wragsite-invalid-template');
  assert.ok(broken);
  await writeFile(path.join(root, 'templates/pages/basic.html'), `${broken.value}\n`);
  for (const args of [['validate', '--rendered'], ['build']]) {
    const result = run(directory, [cli, ...args, '--project', '.build/onboarding/website', '--json']);
    assert.equal(result.status, 1);
    const report = JSON.parse(result.stdout);
    assert.ok(report.diagnostics.some((item) => item.code === 'E_TEMPLATE_VALUE' && item.file === 'templates/pages/basic.html'));
  }
  assert.deepEqual(await snapshot(dist), before);
});

test('the copied website-owned preview check runs without a private fixture generator or core imports', async (t) => {
  const { directory, root } = await fixture(t);
  const source = await readFile(path.join(root, 'checks/preview.test.js'), 'utf8');
  assert.ok(!source.includes('src/'));
  assert.ok(!source.includes('tests/fixtures'));
  const result = run(directory, ['--test', path.join(root, 'checks/preview.test.js')]);
  assert.equal(result.status, 0, result.stdout + result.stderr);
});
