import path from 'node:path';

const types = new Map([
  ['.jpg', 'image/jpeg'], ['.jpeg', 'image/jpeg'], ['.png', 'image/png'], ['.gif', 'image/gif'],
  ['.webp', 'image/webp'], ['.avif', 'image/avif'], ['.svg', 'image/svg+xml'],
]);

// An extension-derived hint, not a check of decoded bytes or remote MIME headers.
export function imageMediaType(href) {
  return types.get(path.posix.extname(new URL(href, 'https://asset.invalid').pathname).toLowerCase());
}
