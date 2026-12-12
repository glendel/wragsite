import { hostname } from 'node:os';
import { unlink } from 'node:fs/promises';
import { preparePublication } from '../publication/prepare-publication.js';
import { fail, ProjectLoadError } from '../project/diagnostics.js';
import { acquireLock, buildLayout, guardedPath, ioFailure, loadManifest, loadRecord, releaseLock } from './state.js';
import { cleanPlan, planBuild } from './plan.js';
import { assertNoJournal, finishRecovery, inspectRecovery, transact } from './transaction.js';

function optionsFor(options, keys) {
  if (!options || typeof options !== 'object' || Array.isArray(options) || Object.keys(options).some((key) => !keys.includes(key))) {
    fail('E_OPTIONS', '<options>', '', 'Unsupported build/cleanup/recovery option.');
  }
  for (const key of ['dryRun', 'apply']) if (options[key] !== undefined && typeof options[key] !== 'boolean') fail('E_OPTIONS', '<options>', `/${key}`, 'Expected a boolean.');
  if (options.adopt !== undefined && !Array.isArray(options.adopt)) fail('E_BUILD_ADOPTION', '<options>', '/adopt', 'Expected path/hash approval records.');
}
async function locked(layout, callback) {
  const lock = await acquireLock(layout);
  try { return await callback(lock); } finally { await releaseLock(layout, lock); }
}
async function unlocked(layout) {
  if (await loadRecord(layout, 'lock.json', 'lock')) fail('E_BUILD_LOCK', 'lock.json', '', 'A writer or interrupted operation holds the lock; inspect recover --dry-run.');
  await assertNoJournal(layout);
}
async function publication(root, options) {
  const artifact = await preparePublication(root, options.origin === undefined ? {} : { origin: options.origin });
  if (!artifact.validation.valid) throw new ProjectLoadError(artifact.validation.diagnostics);
  return artifact;
}
function summary(command, plan, artifact, applied) {
  const obsolete = command === 'clean' && applied ? (plan.manifest?.files ?? []).filter((item) => item.status === 'obsolete') : plan.obsolete;
  return { schemaVersion: 1, command, applied, deployed: false, output: 'dist', origin: artifact.origin, basePath: artifact.basePath,
    placeholderOrigin: new URL(artifact.origin).hostname.endsWith('.invalid'), reviewStatus: 'not-assessed',
    changes: plan.changes.map(({ path, action, before, sha256 }) => ({ path, action, before, sha256 })),
    obsolete: obsolete.map((item) => item.path), preserved: plan.preserved.map((item) => item.path),
    protected: plan.protected ?? [], warnings: artifact.warnings,
    deferred: artifact.validation.deferred.filter((item) => item !== 'publishing') };
}

export async function buildProject(root, options = {}, controls = {}) {
  optionsFor(options, ['origin', 'dryRun', 'adopt']);
  try {
    const layout = await buildLayout(root);
    const perform = async (lock) => {
      await assertNoJournal(layout);
      const artifact = await publication(root, options);
      const previous = await loadManifest(layout);
      const plan = await planBuild(layout, artifact, previous, options.adopt);
      if (lock) await transact(layout, lock, plan, previous, 'build', controls);
      return summary('build', plan, artifact, Boolean(lock));
    };
    if (options.dryRun) { await unlocked(layout); return await perform(null); }
    return await locked(layout, perform);
  } catch (error) { ioFailure(error); }
}

export async function cleanProject(root, options = {}, controls = {}) {
  optionsFor(options, ['origin', 'apply']);
  try {
    const layout = await buildLayout(root);
    const perform = async (lock) => {
      await assertNoJournal(layout);
      const artifact = await publication(root, options);
      const previous = await loadManifest(layout);
      const plan = cleanPlan(await planBuild(layout, artifact, previous), previous);
      if (lock) await transact(layout, lock, plan, previous, 'clean', controls);
      return summary('clean', plan, artifact, Boolean(lock));
    };
    if (!options.apply) { await unlocked(layout); return await perform(null); }
    return await locked(layout, perform);
  } catch (error) { ioFailure(error); }
}

function ownerDead(lock) {
  if (lock.host !== hostname()) return false;
  try { process.kill(lock.pid, 0); return false; }
  catch (error) { return error.code === 'ESRCH'; }
}
export async function recoverProject(root, options = {}, controls = {}) {
  optionsFor(options, ['apply', 'token']);
  try {
    const layout = await buildLayout(root);
    const held = await loadRecord(layout, 'lock.json', 'lock');
    const journal = await inspectRecovery(layout);
    const pending = Boolean(held || journal);
    const result = { schemaVersion: 1, command: 'recover', applied: false, pending,
      lock: held ? { ...held.value, ownerDead: ownerDead(held.value) } : null,
      operation: journal?.operation ?? null,
      action: journal ? journal.phase === 'committed' ? 'finalize' : journal.phase === 'rolled-back' ? 'finalize-rollback' : 'rollback' : held ? 'release-lock' : 'none',
      changes: journal?.entries.map(({ path, before, after }) => ({ path, before, after })) ?? [] };
    if (!options.apply || !pending) return result;
    if (held) {
      if (options.token !== held.value.token || !ownerDead(held.value)) fail('E_BUILD_LOCK', 'lock.json', '', 'Recovery requires the exact lock token and a confirmed dead owner on this host; live/uncertain owners are never unlocked.');
      const current = await loadRecord(layout, 'lock.json', 'lock');
      if (current?.sha256 !== held.sha256) fail('E_BUILD_LOCK', 'lock.json', '', 'Lock changed during recovery approval.');
      await unlink((await guardedPath(layout.state, 'lock.json')).path);
    } else if (options.token !== undefined) fail('E_BUILD_LOCK', 'lock.json', '', 'No lock matches the supplied recovery token.');
    return await locked(layout, async (lock) => {
      const current = await inspectRecovery(layout);
      if (current) await finishRecovery(layout, current, controls, lock);
      return { ...result, applied: true, pending: false };
    });
  } catch (error) { ioFailure(error, 'E_BUILD_RECOVERY'); }
}
