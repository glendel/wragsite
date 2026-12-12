import path from 'node:path';
import { parseArgs } from 'node:util';
import { ProjectLoadError } from './project/diagnostics.js';
import { inventoryProject, inspectPage, openProject } from './project/open-project.js';

const args = process.argv.slice(2);
const jsonMode = args.includes('--json');
let command = null;

function help() {
  console.log(`Wragsite Builder Foundation

Usage:
  node src/cli.js inventory [--project <website-directory>] [--origin <url>] [--json]
  node src/cli.js inspect --page <key> --locale <code> [--project <directory>] [--origin <url>] [--json]
  node src/cli.js validate [--rendered] [--project <website-directory>] [--origin <url>] [--json]

The default project is website/ relative to your working directory.
Use --help for this message. All commands are read-only.
Validate checks sources by default; --rendered also checks the in-memory publication.
Rendering and publishing commands are not implemented yet.`);
}

function usage(reason) {
  throw new ProjectLoadError([{ code: 'E_CLI', file: '<arguments>', field: '',
    reason: `Unsupported arguments or invalid usage. ${reason} Use --help.` }]);
}

async function main() {
  if (args.length === 0 || (args.length === 1 && args[0] === '--help')) {
    help();
    return;
  }
  let parsed;
  try {
    parsed = parseArgs({ args, allowPositionals: true, tokens: true, options: {
      project: { type: 'string' }, origin: { type: 'string' }, page: { type: 'string' },
      locale: { type: 'string' }, json: { type: 'boolean' }, help: { type: 'boolean' },
      rendered: { type: 'boolean' },
    } });
  } catch {
    usage('An option is unknown or has an invalid value.');
  }
  const seen = new Set();
  for (const token of parsed.tokens) {
    if (token.kind === 'option') {
      if (seen.has(token.name)) usage('Options must not be repeated.');
      seen.add(token.name);
    }
  }
  if (parsed.positionals.length !== 1 || !['inventory', 'inspect', 'validate'].includes(parsed.positionals[0])) {
    usage('Choose inventory, inspect, or validate.');
  }
  command = parsed.positionals[0];
  const { values } = parsed;
  if (values.rendered && command !== 'validate') usage('--rendered is only supported by validate.');
  if (command !== 'inspect' && (values.page !== undefined || values.locale !== undefined)) {
    usage('Page and locale selection are only supported by inspect.');
  }
  if (values.help) {
    if (values.json) usage('Help is plain text; omit --json.');
    help();
    return;
  }
  if (command === 'inspect' && (!values.page || !values.locale)) usage('Inspect requires --page and --locale.');
  if (values.project === '' || values.origin === '') usage('Project and origin values must not be empty.');
  const root = path.resolve(values.project ?? 'website');
  const options = values.origin === undefined ? {} : { origin: values.origin };
  let data;
  if (command === 'validate') {
    const { validateProject } = await import('./project/validate-project.js');
    if (values.rendered) {
      const { validateRenderedProject } = await import('./publication/prepare-publication.js');
      data = await validateRenderedProject(root, options);
    } else data = await validateProject(root, options);
  } else {
    const project = await openProject(root, options);
    data = command === 'inventory' ? inventoryProject(project) : inspectPage(project, values.page, values.locale);
  }
  const ok = command !== 'validate' || data.valid;
  if (!ok) process.exitCode = 1;
  if (jsonMode) {
    console.log(JSON.stringify({ ok, command, data, ...(!ok ? { diagnostics: data.diagnostics } : {}) }));
  } else if (command === 'validate') {
    if (ok) console.log(values.rendered
      ? `Output validation passed: ${data.pageCount} page(s), ${data.localeCount} locale(s). In-memory only; not published or editorially approved.`
      : `Source validation passed: ${data.pageCount} page(s), ${data.localeCount} locale(s). Rendered outputs not checked.`);
    for (const item of data.diagnostics) console.error(`${item.code} ${item.file}${item.field}: ${item.reason}`);
    for (const item of data.warnings) console.error(`${item.code} ${item.file}${item.field}: ${item.reason}`);
  } else if (command === 'inventory') {
    console.log(`${data.site.name}\nOrigin: ${data.site.origin}\nPages: ${data.pages.length}`);
    for (const page of data.pages) {
      for (const locale of page.locales) console.log(`${page.key} [${locale.code}] ${locale.canonicalUrl}`);
    }
  } else {
    console.log(`${values.page} [${values.locale}]\n${JSON.stringify(data, null, 2)}`);
  }
}

try {
  await main();
} catch (error) {
  const diagnostics = error instanceof ProjectLoadError ? error.diagnostics
    : [{ code: 'E_INTERNAL', file: '<internal>', field: '', reason: 'Unexpected internal failure.' }];
  process.exitCode = diagnostics[0].code === 'E_CLI' ? 2 : 1;
  if (jsonMode) console.log(JSON.stringify({ ok: false, command, diagnostics }));
  else for (const item of diagnostics) console.error(`${item.code} ${item.file}${item.field}: ${item.reason}`);
}
