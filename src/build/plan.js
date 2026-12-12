import { fail } from '../project/diagnostics.js';
import { digest, inspectFile, jsonBytes, safeRelative, validateState } from './state.js';

const compare = (a, b) => a.path < b.path ? -1 : a.path > b.path ? 1 : 0;
export async function planBuild(layout, artifact, previous, approvals = []) {
  const owned = previous?.value.files ?? [];
  const requested = new Map();
  for (const item of approvals) {
    if (!item || Object.keys(item).sort().join(',') !== 'path,sha256' || !safeRelative(item.path)
      || !/^[a-f0-9]{64}$/.test(item.sha256) || requested.has(item.path)) {
      fail('E_BUILD_ADOPTION', '<options>', '/adopt', 'Adoption requires unique exact paths and expected SHA-256 values.');
    }
    requested.set(item.path, item.sha256);
  }
  const targets = [...artifact.files, ...artifact.assets.filter((asset) => asset.ownership === 'copy')].map((file) => ({
    path: file.path, kind: file.kind, bytes: file.bytes, sha256: digest(file.bytes),
  })).sort(compare);
  const current = new Map();
  for (const item of owned) {
    const source = await inspectFile(layout.dist, item.path);
    if (source?.sha256 !== item.sha256) fail('E_OUTPUT_CHANGED', item.path, '', 'An owned output was modified or removed; restore it before rebuilding or cleanup.');
    current.set(item.path, source);
  }
  const changes = [];
  for (const item of targets) {
    const source = current.get(item.path) ?? await inspectFile(layout.dist, item.path);
    const prior = owned.find((entry) => entry.path === item.path);
    let action = source ? 'replace' : 'create';
    if (prior && source.sha256 === item.sha256) action = 'unchanged';
    if (source && !prior) {
      if (!requested.has(item.path)) fail('E_BUILD_CONFLICT', item.path, '', `Unowned output exists; explicit adoption requires this path and SHA-256 ${source.sha256}.`);
      if (requested.get(item.path) !== source.sha256) fail('E_BUILD_ADOPTION', item.path, '', 'Existing bytes no longer match the explicit adoption approval.');
      requested.delete(item.path);
      action = 'adopt';
    }
    changes.push({ ...item, before: source?.sha256 ?? null, action });
  }
  if (requested.size) fail('E_BUILD_ADOPTION', '<options>', '/adopt', 'Adoption approval must name an existing unowned file in this exact build plan.');
  const preserved = artifact.assets.filter((asset) => asset.ownership === 'preserve');
  for (const asset of preserved) {
    if (owned.some((item) => item.path === asset.path)) fail('E_BUILD_OWNERSHIP', asset.path, '', 'An owned asset cannot silently become an unowned preserve reference.');
    if ((await inspectFile(layout.dist, asset.path))?.sha256 !== asset.sha256) fail('E_OUTPUT_CHANGED', asset.path, '', 'Preserved asset changed after publication preparation.');
  }
  const obsolete = owned.filter((item) => !targets.some((target) => target.path === item.path)).map((item) => ({ ...item, status: 'obsolete' }));
  const manifest = validateState({ schemaVersion: 1, project: layout.project, origin: artifact.origin,
    files: [...targets.map(({ path, kind, sha256 }) => ({ path, kind, sha256, status: 'active' })), ...obsolete].sort(compare) }, 'manifest');
  return { changes, preserved, obsolete, manifest, manifestBytes: jsonBytes(manifest) };
}

export function cleanPlan(plan, previous) {
  const desired = new Set([...plan.changes.map((item) => item.path), ...plan.preserved.map((item) => item.path)]);
  const removable = (previous?.value.files ?? []).filter((item) => item.status === 'obsolete' && !desired.has(item.path));
  const manifest = previous ? { ...previous.value, files: previous.value.files.filter((item) => !removable.includes(item)) } : null;
  return { ...plan,
    changes: removable.map((item) => ({ path: item.path, action: 'delete', before: item.sha256, sha256: null })),
    manifest, manifestBytes: manifest ? jsonBytes(manifest) : null,
    protected: (previous?.value.files ?? []).filter((item) => item.status === 'obsolete' && desired.has(item.path)).map((item) => item.path) };
}
