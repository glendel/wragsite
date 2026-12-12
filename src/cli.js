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
  node src/cli.js build [--dry-run] [--adopt <path=sha256>] [--project <directory>] [--origin <url>] [--json]
  node src/cli.js clean [--dry-run | --apply] [--project <directory>] [--origin <url>] [--json]
  node src/cli.js recover [--dry-run | --apply] [--token <lock-token>] [--project <directory>] [--json]

The default project is website/ relative to your working directory.
Use --help for this message. Inspection and validation are read-only.
Validate checks sources by default; --rendered also checks the in-memory publication.
Build writes validated local dist/ files. Clean and recover default to dry-run.
Adoption is repeatable and requires an exact path and existing SHA-256.
Deployment is not implemented yet.`);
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
      'dry-run': { type: 'boolean' }, apply: { type: 'boolean' },
      adopt: { type: 'string', multiple: true }, token: { type: 'string' },
    } });
  } catch {
    usage('An option is unknown or has an invalid value.');
  }
  const seen = new Set();
  for (const token of parsed.tokens) {
    if (token.kind === 'option') {
      if (seen.has(token.name) && token.name !== 'adopt') usage('Options must not be repeated, except --adopt.');
      seen.add(token.name);
    }
  }
  if (parsed.positionals.length !== 1 || !['inventory', 'inspect', 'validate', 'build', 'clean', 'recover'].includes(parsed.positionals[0])) {
    usage('Choose inventory, inspect, validate, build, clean, or recover.');
  }
  command = parsed.positionals[0];
  const { values } = parsed;
  if (values['dry-run'] && !['build', 'clean', 'recover'].includes(command)) usage('--dry-run is only supported by build, clean, or recover.');
  if (values.apply && !['clean', 'recover'].includes(command)) usage('--apply is only supported by clean or recover.');
  if (values.apply && values['dry-run']) usage('Choose --apply or --dry-run, not both.');
  if (values.adopt && command !== 'build') usage('--adopt is only supported by build.');
  if (values.token !== undefined && (command !== 'recover' || !values.apply || !values.token)) usage('--token requires recover --apply and a nonempty value.');
  if (command === 'recover' && values.origin !== undefined) usage('Recovery uses private state, not an origin override.');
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
  } else if (['build', 'clean', 'recover'].includes(command)) {
    const { buildProject, cleanProject, recoverProject } = await import('./build/build-project.js');
    if (command === 'build') {
      const adopt = (values.adopt ?? []).map((value) => {
        const parts = value.split('=');
        if (parts.length !== 2 || !parts[0] || !/^[a-f0-9]{64}$/.test(parts[1])) usage('Use --adopt path=sha256 with an exact lowercase SHA-256 digest.');
        return { path: parts[0], sha256: parts[1] };
      });
      data = await buildProject(root, { ...options, dryRun: values['dry-run'] ?? false, adopt });
    } else if (command === 'clean') data = await cleanProject(root, { ...options, apply: values.apply ?? false });
    else data = await recoverProject(root, { apply: values.apply ?? false, ...(values.token ? { token: values.token } : {}) });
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
  } else if (['build', 'clean', 'recover'].includes(command)) {
    console.log(`${command}: ${data.applied ? 'applied locally' : 'dry-run; no files changed'}. Deployment not performed.`);
    if (data.origin) console.log(`Origin: ${data.origin}`);
    if (data.reviewStatus) console.log('Editorial review: not assessed.');
    if (data.placeholderOrigin) console.error('W_PLACEHOLDER_ORIGIN: Rebuild with a real origin before production use.');
    if (data.lock) console.log(`Lock token: ${data.lock.token}; owner confirmed dead: ${data.lock.ownerDead}`);
    if (command === 'recover') console.log(`Recovery: ${data.action}; pending: ${data.pending}`);
    for (const item of data.changes) console.log(`${item.action ?? data.action}: ${item.path}`);
    for (const file of data.obsolete ?? []) console.log(`Obsolete (not automatically deleted): ${file}`);
    for (const item of data.warnings ?? []) console.error(`${item.code} ${item.file}${item.field}: ${item.reason}`);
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
