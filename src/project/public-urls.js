const basePathPattern = /^\/(?:[a-z0-9]+(?:-[a-z0-9]+)*\/)*$/;

export function isBasePath(value) {
  return typeof value === 'string' && basePathPattern.exec(value)?.[0] === value;
}

export function publicPath(config, relative = '') {
  return `${config.basePath ?? '/'}${relative}`;
}

export function publicUrl(config, relative = '') {
  return `${config.origin}${publicPath(config, relative)}`;
}
