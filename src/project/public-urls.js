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

// Explicit links may bridge to a live site outside this build's mount.
// Root-relative mistakes and undeclared images still fail local validation.
export function isOutsideMountLink(config, value, url, image = false) {
  const mount = config.basePath ?? '/';
  return !image && /^https?:\/\//i.test(value) && url.origin === config.origin
    && mount !== '/' && !decodeURIComponent(url.pathname).startsWith(mount)
    && decodeURIComponent(url.pathname) !== mount.slice(0, -1);
}
