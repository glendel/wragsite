import { prepareProject } from '../project/validate-project.js';
import { ProjectLoadError } from '../project/diagnostics.js';
import { renderPreparedProject } from '../render/render-project.js';
import { discoveryExports, publicationInventory } from './discovery-exports.js';
import { validatePublication } from './validate-publication.js';

export function preparePublicationFromSnapshot(prepared) {
  const rendered = renderPreparedProject(prepared);
  const inventory = publicationInventory(prepared);
  const exports = discoveryExports(prepared, inventory);
  const artifact = { ...rendered, stage: 'publication', inventory,
    origin: prepared.project.config.origin,
    basePath: prepared.project.config.basePath,
    files: [...rendered.files, ...exports.files], warnings: [...rendered.warnings, ...exports.warnings] };
  artifact.validation = validatePublication(prepared, artifact);
  artifact.deferred = artifact.validation.deferred;
  return artifact;
}

export async function preparePublication(root, options = {}) {
  const prepared = await prepareProject(root, options, { captureAssets: true, captureSystemTemplates: true });
  return preparePublicationFromSnapshot(prepared);
}

export async function validateRenderedProject(root, options = {}) {
  const prepared = await prepareProject(root, options, { captureAssets: true, captureSystemTemplates: true });
  if (!prepared.report.valid) return prepared.report;
  try {
    return preparePublicationFromSnapshot(prepared).validation;
  } catch (error) {
    if (!(error instanceof ProjectLoadError)) throw error;
    return { ...prepared.report, valid: false, stage: 'output', rendered: false, diagnostics: error.diagnostics };
  }
}
