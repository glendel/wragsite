import { link, mkdir, readdir, rename, rmdir, unlink } from 'node:fs/promises';
import path from 'node:path';
import { fail } from '../project/diagnostics.js';
import { assertLock, digest, guardedPath, inspectFile, jsonBytes, loadRecord, validateState, writeExclusive } from './state.js';

async function replacePrivate(layout, file, bytes, token) {
  const temporary = `transactions/${token}/${file}.next`;
  const existing = await inspectFile(layout.state, temporary);
  if (existing && existing.sha256 !== digest(bytes)) fail('E_BUILD_RECOVERY', file, '', 'Private replacement temporary differs from expected bytes.');
  if (!existing) await writeExclusive(layout.state, temporary, bytes);
  const from = await guardedPath(layout.state, temporary);
  const to = await guardedPath(layout.state, file, true);
  await rename(from.path, to.path);
}
async function removeFile(root, file) {
  const checked = await guardedPath(root, file);
  if (checked.exists) {
    if (!checked.info.isFile()) fail('E_BUILD_PATH', file, '', 'Refusing to delete a nonregular file.');
    await unlink(checked.path);
  }
}
async function removePrivateTree(root, file) {
  const checked = await guardedPath(root, file);
  if (!checked.exists) return;
  if (!checked.info.isDirectory()) return removeFile(root, file);
  for (const child of await readdir(checked.path)) await removePrivateTree(root, `${file}/${child}`);
  await rmdir((await guardedPath(root, file)).path);
}
async function expect(root, file, hash) {
  const current = await inspectFile(root, file);
  if ((current?.sha256 ?? null) !== hash) fail('E_OUTPUT_CHANGED', file, '', 'Bytes changed during the transaction; refusing to overwrite or delete them.');
  return current;
}
async function journalRecord(layout) { return loadRecord(layout, 'journal.json', 'journal'); }
export async function assertNoJournal(layout) {
  if (await journalRecord(layout)) fail('E_BUILD_PENDING', 'journal.json', '', 'An unfinished transaction requires recover --dry-run before another mutation.');
}

async function checkRecovery(layout, journal) {
  const prefix = `transactions/${journal.token}`;
  const before = await inspectFile(layout.state, `${prefix}/manifest-before.json`);
  const after = await inspectFile(layout.state, `${prefix}/manifest-after.json`);
  // A committed transaction may already have removed its private backup tree.
  if (journal.phase === 'prepared') {
    if ((before?.sha256 ?? null) !== journal.manifestBefore || after?.sha256 !== journal.manifestAfter) fail('E_BUILD_RECOVERY', 'journal.json', '', 'Manifest backups are absent or do not match the journal.');
    let prior;
    let next;
    try {
      prior = before ? validateState(JSON.parse(before.bytes.toString('utf8')), 'manifest') : null;
      next = validateState(JSON.parse(after.bytes.toString('utf8')), 'manifest');
    } catch { fail('E_BUILD_RECOVERY', 'journal.json', '', 'Recovery manifests must satisfy the ownership schema.'); }
    if (next.project !== layout.project || (prior && prior.project !== layout.project)) fail('E_BUILD_RECOVERY', 'journal.json', '', 'Recovery manifests belong to another project.');
    const oldFiles = new Map((prior?.files ?? []).map((item) => [item.path, item]));
    const newFiles = new Map(next.files.map((item) => [item.path, item]));
    for (const entry of journal.entries) {
      const old = oldFiles.get(entry.path);
      const next = newFiles.get(entry.path);
      const valid = journal.operation === 'build'
        ? entry.after !== null && next?.sha256 === entry.after && next.status === 'active' && (!old || old.sha256 === entry.before)
        : entry.after === null && old?.sha256 === entry.before && old.status === 'obsolete' && !next;
      if (!valid) fail('E_BUILD_RECOVERY', entry.path, '', 'Journal mutation is inconsistent with recorded ownership states.');
    }
    for (const name of new Set([...oldFiles.keys(), ...newFiles.keys()])) {
      if (oldFiles.get(name)?.sha256 !== newFiles.get(name)?.sha256 && !journal.entries.some((entry) => entry.path === name)) {
        fail('E_BUILD_RECOVERY', name, '', 'Manifest mutation is missing from the recovery journal.');
      }
    }
    if (journal.directories.some((directory) => !journal.entries.some((entry) => entry.after !== null && entry.path.startsWith(`${directory}/`)))
      || (journal.distCreated && (journal.operation !== 'build' || prior !== null))) {
      fail('E_BUILD_RECOVERY', 'journal.json', '', 'Created directories do not belong to this transaction.');
    }
    for (const entry of journal.entries) {
      if (entry.before !== null && (await inspectFile(layout.state, `${prefix}/backup/${entry.path}`))?.sha256 !== entry.before) {
        fail('E_BUILD_RECOVERY', entry.path, '', 'A required recovery backup is missing or changed.');
      }
    }
  }
  const currentManifest = await inspectFile(layout.state, 'manifest.json');
  const acceptable = journal.phase === 'prepared' ? [journal.manifestBefore, journal.manifestAfter]
    : [journal.phase === 'committed' ? journal.manifestAfter : journal.manifestBefore];
  if (!acceptable.includes(currentManifest?.sha256 ?? null)) fail('E_BUILD_RECOVERY', 'manifest.json', '', 'Current manifest differs from both transaction states.');
  for (const entry of journal.entries) {
    const current = (await inspectFile(layout.dist, entry.path))?.sha256 ?? null;
    const allowed = journal.phase === 'prepared' ? [entry.before, entry.after] : [journal.phase === 'committed' ? entry.after : entry.before];
    if (!allowed.includes(current)) fail('E_BUILD_RECOVERY', entry.path, '', 'Output differs from both transaction states; manual changes are preserved.');
  }
  return { before, after };
}

export async function finishRecovery(layout, journal, controls = {}, lock) {
  if (lock) await assertLock(layout, lock);
  const snapshots = await checkRecovery(layout, journal);
  const prefix = `transactions/${journal.token}`;
  if (journal.phase === 'prepared') {
    await controls.checkpoint?.('before-rollback');
    for (const entry of [...journal.entries].reverse()) {
      if (lock) await assertLock(layout, lock);
      const current = (await inspectFile(layout.dist, entry.path))?.sha256 ?? null;
      if (current === entry.before) continue;
      await expect(layout.dist, entry.path, entry.after);
      if (entry.before === null) await removeFile(layout.dist, entry.path);
      else {
        const restore = `${prefix}/restore/${entry.path}`;
        // Recovery can itself be interrupted; an existing verified temp is reusable.
        const bytes = (await inspectFile(layout.state, `${prefix}/backup/${entry.path}`)).bytes;
        const existing = await inspectFile(layout.state, restore);
        if (existing && existing.sha256 !== entry.before) fail('E_BUILD_RECOVERY', entry.path, '', 'Recovery temporary file changed.');
        if (!existing) await writeExclusive(layout.state, restore, bytes);
        const source = await guardedPath(layout.state, restore);
        const target = await guardedPath(layout.dist, entry.path, true);
        if (entry.after === null) { await link(source.path, target.path); await unlink(source.path); }
        else await rename(source.path, target.path);
      }
      await controls.checkpoint?.('after-rollback-write');
    }
    const currentManifest = (await inspectFile(layout.state, 'manifest.json'))?.sha256 ?? null;
    if (currentManifest !== journal.manifestBefore) {
      if (journal.manifestBefore === null) await removeFile(layout.state, 'manifest.json');
      else await replacePrivate(layout, 'manifest.json', snapshots.before.bytes, journal.token);
    }
    for (const directory of [...journal.directories].sort((a, b) => b.length - a.length)) {
      const target = path.join(layout.dist, ...directory.split('/'));
      await checkRecoveryDirectory(layout, directory);
      try { await rmdir(target); } catch (error) { if (!['ENOENT', 'ENOTEMPTY', 'EEXIST'].includes(error.code)) throw error; }
    }
    if (journal.distCreated) {
      const target = await guardedPath(path.dirname(layout.dist), 'dist');
      if (target.exists) try { await rmdir(target.path); } catch (error) { if (!['ENOENT', 'ENOTEMPTY', 'EEXIST'].includes(error.code)) throw error; }
    }
    const rolledBack = { ...journal, phase: 'rolled-back' };
    await replacePrivate(layout, 'journal.json', jsonBytes(rolledBack), journal.token);
  }
  if (lock) await assertLock(layout, lock);
  await removePrivateTree(layout.state, prefix);
  await removeFile(layout.state, 'journal.json');
}
async function checkRecoveryDirectory(layout, directory) {
  const root = path.dirname(layout.dist);
  const relative = `dist/${directory}`;
  const target = await guardedPath(root, relative);
  if (target.exists && !target.info.isDirectory()) fail('E_BUILD_PATH', relative, '', 'Recovery directory is not a directory.');
}

export async function inspectRecovery(layout) {
  const journal = await journalRecord(layout);
  if (journal) await checkRecovery(layout, journal.value);
  return journal?.value ?? null;
}

async function missingDirectories(layout, entries) {
  const result = new Set();
  for (const entry of entries.filter((item) => item.after !== null)) {
    const parts = entry.path.split('/').slice(0, -1);
    for (let count = 0; count <= parts.length; count++) {
      const relative = ['dist', ...parts.slice(0, count)].join('/');
      const target = await guardedPath(path.dirname(layout.dist), relative);
      if (!target.exists) {
        if (count > 0) result.add(parts.slice(0, count).join('/'));
      } else if (!target.info.isDirectory()) fail('E_BUILD_PATH', relative, '', 'Output parent is not a directory.');
    }
  }
  return [...result];
}

export async function transact(layout, lock, plan, previous, operation, controls = {}) {
  await assertLock(layout, lock);
  const prefix = `transactions/${lock.token}`;
  const modifications = plan.changes.filter((item) => item.action !== 'unchanged');
  const entries = modifications.map((item) => ({ path: item.path, before: item.before, after: item.sha256 }));
  const afterBytes = plan.manifestBytes;
  if (!afterBytes || (!entries.length && previous?.sha256 === digest(afterBytes))) return;
  await assertNoJournal(layout);
  const journal = validateState({ schemaVersion: 1, project: layout.project, token: lock.token, operation, phase: 'prepared',
    manifestBefore: previous?.sha256 ?? null, manifestAfter: digest(afterBytes), entries,
    directories: await missingDirectories(layout, entries), distCreated: !(await guardedPath(path.dirname(layout.dist), 'dist')).exists }, 'journal');
  const directory = await guardedPath(layout.state, prefix, true);
  if (directory.exists) fail('E_BUILD_STATE', '<transaction>', '', 'Transaction directory already exists; unowned private files will not be reused or removed.');
  await mkdir(directory.path);
  let durable = false;
  try {
    if (previous) await writeExclusive(layout.state, `${prefix}/manifest-before.json`, previous.bytes);
    await writeExclusive(layout.state, `${prefix}/manifest-after.json`, afterBytes);
    for (const item of modifications) {
      const current = await expect(layout.dist, item.path, item.before);
      if (current) await writeExclusive(layout.state, `${prefix}/backup/${item.path}`, current.bytes);
      if (item.sha256 !== null) await writeExclusive(layout.state, `${prefix}/stage/${item.path}`, item.bytes);
    }
    await expect(layout.state, 'manifest.json', previous?.sha256 ?? null);
    await assertLock(layout, lock);
    await writeExclusive(layout.state, 'journal.json', jsonBytes(journal));
    durable = true;
    await checkRecovery(layout, journal);
    await controls.checkpoint?.('after-journal');
    for (const item of modifications) {
      await assertLock(layout, lock);
      await expect(layout.dist, item.path, item.before);
      if (item.sha256 === null) await removeFile(layout.dist, item.path);
      else {
        const source = await guardedPath(layout.state, `${prefix}/stage/${item.path}`);
        if ((await inspectFile(layout.state, `${prefix}/stage/${item.path}`))?.sha256 !== item.sha256) fail('E_BUILD_STATE', item.path, '', 'Staged bytes changed.');
        const target = await guardedPath(layout.dist, item.path, true);
        if (item.before === null) { await link(source.path, target.path); await unlink(source.path); }
        else await rename(source.path, target.path);
      }
      await controls.checkpoint?.(item.sha256 === null ? 'after-public-delete' : 'after-public-write');
    }
    for (const asset of plan.preserved) await expect(layout.dist, asset.path, asset.sha256);
    for (const entry of plan.manifest.files) await expect(layout.dist, entry.path, entry.sha256);
    await expect(layout.state, 'manifest.json', previous?.sha256 ?? null);
    await assertLock(layout, lock);
    await replacePrivate(layout, 'manifest.json', afterBytes, lock.token);
    await controls.checkpoint?.('after-manifest-write');
    await replacePrivate(layout, 'journal.json', jsonBytes({ ...journal, phase: 'committed' }), lock.token);
    journal.phase = 'committed';
    await controls.checkpoint?.('after-commit');
    await finishRecovery(layout, journal, {}, lock);
  } catch (error) {
    if (durable && journal.phase !== 'committed') {
      try { await finishRecovery(layout, journal, controls, lock); }
      catch { fail('E_BUILD_RECOVERY', 'journal.json', '', 'Rollback could not finish safely. Preserve private state and inspect recover --dry-run.'); }
    } else if (!durable) await removePrivateTree(layout.state, prefix);
    throw error;
  }
}
