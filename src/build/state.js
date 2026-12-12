import { createHash, randomUUID } from 'node:crypto';
import { hostname } from 'node:os';
import { lstat, mkdir, open, readFile, readdir, realpath, unlink } from 'node:fs/promises';
import path from 'node:path';
import { TextDecoder } from 'node:util';
import Ajv from 'ajv';
import { fail, ProjectLoadError } from '../project/diagnostics.js';

export const digest = (bytes) => createHash('sha256').update(bytes).digest('hex');
export const jsonBytes = (value) => `${JSON.stringify(value, null, 2)}\n`;
export const safeRelative = (value) => typeof value === 'string' && value.split('/').every((part) =>
  /^[a-zA-Z0-9][a-zA-Z0-9._-]*$/.test(part) && !part.endsWith('.')
  && !/^(con|prn|aux|nul|com[1-9]|lpt[1-9])(?:\.|$)/i.test(part));
const hash = { type: 'string', pattern: '^[a-f0-9]{64}$' };
const nullableHash = { anyOf: [hash, { type: 'null' }] };
const token = { type: 'string', pattern: '^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$' };
const file = {
  type: 'object', additionalProperties: false, required: ['path', 'sha256', 'kind', 'status'],
  properties: { path: { type: 'string' }, sha256: hash,
    kind: { enum: ['html', 'markdown', 'sitemap', 'robots', 'llms', 'llms-full', 'image', 'file'] },
    status: { enum: ['active', 'obsolete'] } },
};
const schemas = {
  manifest: { type: 'object', additionalProperties: false, required: ['schemaVersion', 'project', 'origin', 'files'],
    properties: { schemaVersion: { const: 1 }, project: { type: 'string' }, origin: { type: 'string' }, files: { type: 'array', items: file } } },
  lock: { type: 'object', additionalProperties: false, required: ['schemaVersion', 'project', 'token', 'pid', 'host'],
    properties: { schemaVersion: { const: 1 }, project: { type: 'string' }, token,
      pid: { type: 'integer', minimum: 1 }, host: { type: 'string', minLength: 1 } } },
  journal: { type: 'object', additionalProperties: false,
    required: ['schemaVersion', 'project', 'token', 'operation', 'phase', 'manifestBefore', 'manifestAfter', 'entries', 'directories', 'distCreated'],
    properties: { schemaVersion: { const: 1 }, project: { type: 'string' }, token,
      operation: { enum: ['build', 'clean'] }, phase: { enum: ['prepared', 'committed', 'rolled-back'] },
      distCreated: { type: 'boolean' },
      manifestBefore: nullableHash, manifestAfter: hash,
      directories: { type: 'array', items: { type: 'string' }, uniqueItems: true },
      entries: { type: 'array', items: { type: 'object', additionalProperties: false,
        required: ['path', 'before', 'after'], properties: { path: { type: 'string' }, before: nullableHash, after: nullableHash } } } } },
};
const ajv = new Ajv({ strict: true });
const validators = Object.fromEntries(Object.entries(schemas).map(([name, schema]) => [name, ajv.compile(schema)]));

export function validateState(value, type) {
  if (!validators[type]?.(value) || !safeRelative(value.project) || value.project.includes('/')) {
    fail('E_BUILD_STATE', `${type}.json`, '', 'Private build state has an invalid schema or project identity.');
  }
  const entries = type === 'manifest' ? value.files : type === 'journal' ? value.entries : [];
  const paths = [];
  for (const entry of entries) {
    const name = entry.path;
    const folded = name.toLowerCase();
    if (!safeRelative(name) || paths.some((prior) => prior === folded || prior.startsWith(`${folded}/`) || folded.startsWith(`${prior}/`))) {
      fail('E_BUILD_STATE', `${type}.json`, '', 'State contains unsafe, duplicate, case-folded, or file/directory-conflicting paths.');
    }
    paths.push(folded);
    if (type === 'manifest' && !publicPath(name, entry.kind)) fail('E_BUILD_STATE', 'manifest.json', '', 'Owned paths must have a supported public role.');
    if (type === 'journal' && entry.before === null && entry.after === null) fail('E_BUILD_STATE', 'journal.json', '', 'Empty transaction entries are invalid.');
  }
  if (type === 'journal' && value.directories.some((name) => !safeRelative(name))) fail('E_BUILD_STATE', 'journal.json', '', 'Invalid created-directory path.');
  if (type === 'manifest') {
    try { if (new URL(value.origin).origin !== value.origin) throw new Error('not an origin'); }
    catch { fail('E_BUILD_STATE', 'manifest.json', '', 'Invalid recorded origin.'); }
  }
  return value;
}
function publicPath(name, kind) {
  const globals = { sitemap: 'sitemap.xml', robots: 'robots.txt', llms: 'llms.txt', 'llms-full': 'llms-full.txt' };
  if (globals[kind]) return name === globals[kind];
  if (['image', 'file'].includes(kind)) return name.startsWith('assets/') || /^[a-z0-9-]+\/assets\//.test(name);
  if (kind === 'html') return /^[a-z0-9-]+\/(?:[a-z0-9-]+\/)*index\.html$/.test(name);
  return kind === 'markdown' && /^[a-z0-9-]+\/(?:[a-z0-9-]+\/)*[a-z0-9-]+\.md$/.test(name);
}

async function absoluteDirectory(directory, create = false) {
  const absolute = path.resolve(directory);
  const parsed = path.parse(absolute);
  let current = parsed.root;
  for (const segment of absolute.slice(parsed.root.length).split(path.sep).filter(Boolean)) {
    const next = path.join(current, segment);
    let info;
    try { info = await lstat(next); }
    catch (error) {
      if (error.code !== 'ENOENT') throw error;
      if (!create) return false;
      try { await mkdir(next); } catch (error) { if (error.code !== 'EEXIST') throw error; }
      info = await lstat(next);
    }
    if (info.isSymbolicLink() || !info.isDirectory()) fail('E_BUILD_PATH', '<filesystem>', '', 'Output/state ancestors must be real directories, not links or junctions.');
    current = next;
  }
  const canonical = await realpath(absolute);
  if (path.relative(absolute, canonical) !== '') fail('E_BUILD_PATH', '<filesystem>', '', 'Filesystem alias outside the checked path.');
  const spelling = (value) => process.platform === 'win32' ? value.slice(2) : value;
  if (spelling(absolute) !== spelling(canonical)) fail('E_BUILD_PATH', '<filesystem>', '', 'Filesystem path casing must match exactly.');
  return true;
}

export async function guardedPath(root, file, createParents = false) {
  if (!safeRelative(file)) fail('E_BUILD_PATH', '<filesystem>', '', 'Use a portable relative path without traversal or hidden segments.');
  const target = path.resolve(root, ...file.split('/'));
  const relative = path.relative(path.resolve(root), target);
  if (relative.startsWith(`..${path.sep}`) || relative === '..' || path.isAbsolute(relative)) fail('E_BUILD_PATH', '<filesystem>', '', 'Path escapes its intended root.');
  const parentExists = await absoluteDirectory(path.dirname(target), createParents);
  if (!parentExists) return { path: target, exists: false };
  const names = await readdir(path.dirname(target));
  const leaf = path.basename(target);
  if (!names.includes(leaf) && names.some((name) => name.toLowerCase() === leaf.toLowerCase())) fail('E_BUILD_PATH', file, '', 'Output filename casing must match exactly.');
  try {
    const info = await lstat(target);
    if (info.isSymbolicLink()) fail('E_BUILD_PATH', file, '', 'Links and junctions are not valid output/state entries.');
    return { path: target, exists: true, info };
  } catch (error) {
    if (error.code === 'ENOENT') return { path: target, exists: false };
    throw error;
  }
}
export async function inspectFile(root, file) {
  const target = await guardedPath(root, file);
  if (!target.exists) return null;
  if (!target.info.isFile()) fail('E_BUILD_PATH', file, '', 'Expected a regular file, not a directory or device.');
  const bytes = await readFile(target.path);
  return { bytes, sha256: digest(bytes) };
}
export async function writeExclusive(root, file, bytes) {
  const target = await guardedPath(root, file, true);
  const handle = await open(target.path, 'wx', 0o644);
  try { await handle.writeFile(bytes); await handle.sync(); } finally { await handle.close(); }
}
export async function buildLayout(website) {
  if (typeof website !== 'string' || !path.isAbsolute(website) || !await absoluteDirectory(website)) fail('E_BUILD_PATH', '<project>', '', 'Supply an existing absolute project directory.');
  const project = path.basename(website);
  if (!safeRelative(project)) fail('E_BUILD_PATH', '<project>', '', 'Project directory name must be portable.');
  const parent = path.dirname(website);
  return { website: path.resolve(website), project, dist: path.join(parent, 'dist'), state: path.join(parent, '.build/wragsite') };
}
export async function loadRecord(layout, name, type) {
  const source = await inspectFile(layout.state, name);
  if (!source) return null;
  let value;
  try { value = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(source.bytes)); }
  catch { fail('E_BUILD_STATE', name, '', 'Private state must be valid JSON.'); }
  validateState(value, type);
  if (value.project !== layout.project) fail('E_BUILD_STATE', name, '', 'Build state belongs to another source directory.');
  return { ...source, value };
}
export async function loadManifest(layout) { return loadRecord(layout, 'manifest.json', 'manifest'); }
export async function acquireLock(layout) {
  const lock = { schemaVersion: 1, project: layout.project, token: randomUUID(), pid: process.pid, host: hostname() };
  try { await writeExclusive(layout.state, 'lock.json', jsonBytes(lock)); }
  catch (error) {
    if (error.code === 'EEXIST') fail('E_BUILD_LOCK', 'lock.json', '', 'Another writer or interrupted operation holds the lock. Inspect recover --dry-run; locks never expire automatically.');
    throw error;
  }
  return lock;
}
export async function releaseLock(layout, lock) {
  await assertLock(layout, lock);
  await unlink((await guardedPath(layout.state, 'lock.json')).path);
}
export async function assertLock(layout, lock) {
  const current = await loadRecord(layout, 'lock.json', 'lock');
  if (!current || current.value.token !== lock.token) fail('E_BUILD_LOCK', 'lock.json', '', 'Lock identity changed; refusing to remove another writer lock.');
}
export function ioFailure(error, code = 'E_BUILD_IO') {
  if (error instanceof ProjectLoadError) throw error;
  fail(code, '<build>', '', `Filesystem operation failed (${error.code ?? 'unknown'}); inspect recover --dry-run if a journal remains.`);
}
