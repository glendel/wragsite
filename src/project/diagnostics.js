export class ProjectLoadError extends Error {
  constructor(diagnostics) {
    super(`Project loading failed: ${diagnostics[0].reason}`);
    this.name = 'ProjectLoadError';
    this.diagnostics = diagnostics;
  }
}

export function fail(code, file, field, reason, context = {}) {
  throw new ProjectLoadError([{ code, file, field, reason, ...context }]);
}
