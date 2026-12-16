import assert from 'node:assert/strict';
import { readFile, readdir, stat } from 'node:fs/promises';
import path from 'node:path';
import test from 'node:test';
import { unified } from 'unified';
import remarkParse from 'remark-parse';

const root = new URL('../', import.meta.url);
const parser = unified().use(remarkParse);
const permanent = new Set(['AGENTS.md', 'README.md', 'docs/README.md', 'docs/authoring.md',
  'docs/commands.md', 'docs/publishing.md', 'docs/hosting-configuration.md', 'docs/local-preview.md',
  'docs/getting-started.md', 'docs/brief-and-handoff.md']);
const entries = ['AGENTS.md', 'README.md', 'website/AGENTS.md'];
function nodes(tree) {
  return [tree, ...(tree.children ?? []).flatMap(nodes)];
}
function operatorPath(file) {
  if (file.includes('/development/')) return false;
  return permanent.has(file) || file.startsWith('docs/reference/')
    || file.startsWith('website/') && !/^website\/(?:content|\.ai)\//.test(file);
}
async function graph(overrides = new Map()) {
  const visited = new Set();
  const pending = [...entries];
  while (pending.length) {
    const file = pending.pop();
    if (visited.has(file)) continue;
    assert.ok(operatorPath(file), `Non-operator document in required reading: ${file}`);
    const text = overrides.get(file) ?? await readFile(new URL(file, root), 'utf8');
    visited.add(file);
    const all = nodes(parser.parse(text));
    const definitions = new Map(all.filter((node) => node.type === 'definition').map((node) => [node.identifier, node.url]));
    for (const node of all.filter((item) => ['link', 'linkReference'].includes(item.type))) {
      const href = node.url ?? definitions.get(node.identifier);
      assert.ok(href, `Unresolved documentation link in ${file}`);
      if (/^(?:https?:|mailto:|#)/.test(href)) continue;
      const target = path.posix.normalize(path.posix.join(path.posix.dirname(file), decodeURIComponent(href.split('#')[0])));
      assert.ok(!target.startsWith('../') && !path.posix.isAbsolute(target), `Escaping documentation link: ${file}`);
      if (target === 'CONTRIBUTING.md') {
        const label = nodes(node).filter((item) => item.type === 'text').map((item) => item.value).join('');
        assert.match(label, /explicit opt-in/i, `Contributor entry must be opt-in in ${file}`);
        await readFile(new URL(target, root));
        continue;
      }
      if (target.startsWith('examples/basic/website/')) {
        // Example files are copyable publication data, not required instruction authority.
        await readFile(new URL(target, root));
        continue;
      }
      if (/\.md$/i.test(target)) pending.push(target);
      else await readFile(new URL(target, root));
    }
  }
  return visited;
}

test('default assistant and website reading paths use only current operator documentation', async () => {
  const visited = await graph();
  for (const file of ['docs/README.md', 'docs/authoring.md', 'docs/commands.md', 'docs/publishing.md', 'docs/getting-started.md', 'docs/brief-and-handoff.md']) assert.ok(visited.has(file), file);
});

test('routing checks reject an indirect link back into retained development scaffolding', async () => {
  for (const href of ['roadmap.md', 'roadmap.MD', '../tests/fixtures/README.md', 'development/README.md']) {
    await assert.rejects(graph(new Map([['docs/commands.md', `# Commands\n\n[Old instructions](${href})\n`]])), /Non-operator document/);
  }
});

test('contributor links cannot become an unlabelled operator prerequisite', async () => {
  await assert.rejects(graph(new Map([['AGENTS.md', '# Instructions\n\n[Required reading](CONTRIBUTING.md)\n']])), /Contributor entry must be opt-in/);
});

test('consumer-owned guidance can grow without changing framework routing tests', async () => {
  const visited = await graph(new Map([
    ['website/AGENTS.md', '# Website\n\n[Local guidance](guidance.md)\n'],
    ['website/guidance.md', '# Local facts\n\n[Operator manual](../docs/README.md)\n'],
  ]));
  assert.ok(visited.has('website/guidance.md'));
});

async function markdownFiles(directory) {
  const files = [];
  for (const entry of await readdir(new URL(`${directory}/`, root), { withFileTypes: true })) {
    const file = `${directory}/${entry.name}`;
    if (entry.isDirectory()) files.push(...await markdownFiles(file));
    else if (entry.isFile() && /\.md$/i.test(entry.name)) files.push(file);
  }
  return files;
}

test('every shipped manual page is reachable operator documentation rather than orphaned development scaffolding', async () => {
  const visited = await graph();
  for (const file of await markdownFiles('docs')) {
    assert.ok(operatorPath(file) && visited.has(file), `Non-operator or orphaned document: ${file}`);
  }
});

test('retained instructions, contributor guidance and consumer Markdown have no broken local file links', async () => {
  const files = ['AGENTS.md', 'README.md', 'CONTRIBUTING.md', 'CHANGELOG.md',
    ...await markdownFiles('docs'), ...await markdownFiles('website'),
    ...await markdownFiles('examples/basic/website'), ...await markdownFiles('tests/fixtures')];
  for (const file of files) {
    const tree = parser.parse(await readFile(new URL(file, root), 'utf8'));
    for (const node of nodes(tree).filter((item) => ['link', 'image', 'definition'].includes(item.type))) {
      const href = node.url;
      if (!href || /^(?:[a-z][a-z0-9+.-]*:|#|\/)/i.test(href)) continue;
      const relative = decodeURIComponent(href.split('#')[0]);
      if (!relative) continue;
      const target = path.posix.normalize(path.posix.join(path.posix.dirname(file), relative));
      assert.ok(!target.startsWith('../') && !path.posix.isAbsolute(target), `Escaping file link: ${file} -> ${href}`);
      await assert.doesNotReject(stat(new URL(target, root)), `Broken file link: ${file} -> ${href}`);
    }
  }
});
