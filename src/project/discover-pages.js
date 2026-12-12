import { fail } from './diagnostics.js';
import { readDirectory, websiteDirectory } from './source-files.js';

export function compareKeys(left, right) {
  return left < right ? -1 : left > right ? 1 : 0;
}

function validSegment(segment) {
  return /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(segment)
    && segment !== 'assets' && !/^(con|prn|aux|nul|com[1-9]|lpt[1-9])$/.test(segment);
}

export async function discoverPages(websiteRoot) {
  const root = await websiteDirectory(websiteRoot);
  const pages = [];
  const files = [];

  async function walk(key) {
    const relative = key ? `content/pages/${key}` : 'content/pages';
    const entries = (await readDirectory(root, relative)).sort((a, b) => compareKeys(a.name, b.name));
    for (const entry of entries) {
      if (entry.isSymbolicLink()) fail('E_SYMLINK', `${relative}/${entry.name}`, '', 'Page discovery does not follow symbolic links or junctions.');
    }
    const marker = entries.find((entry) => entry.name.toLowerCase() === 'shared.json');
    if (marker && marker.name !== 'shared.json') {
      fail('E_FILENAME_CASE', relative, '', 'The page marker must be named shared.json exactly.');
    }
    const sourceFiles = entries.filter((entry) => !entry.isDirectory());
    if (!key && sourceFiles.length > 0) fail('E_UNEXPECTED_FILE', relative, '', 'Pages must live in named page directories.');
    if (key && !marker && sourceFiles.length > 0) {
      fail('E_PAGE_MARKER', relative, '', 'A directory containing page files requires shared.json.', { page: key });
    }
    if (marker) pages.push(key);
    for (const entry of entries) {
      const entryPath = `${relative}/${entry.name}`;
      if (entry.isSymbolicLink()) fail('E_SYMLINK', entryPath, '', 'Page discovery does not follow symbolic links or junctions.');
      if (entry.isDirectory()) {
        const child = key ? `${key}/${entry.name}` : entry.name;
        if (!validSegment(entry.name) || (entry.name === 'index' && key) || key === 'index') {
          fail('E_ROUTE', entryPath, '', 'Route uses an invalid, reserved, or nested index segment.', { page: child });
        }
        await walk(child);
      } else if (!entry.isFile()) {
        fail('E_UNEXPECTED_FILE', entryPath, '', 'Page sources must be regular files.');
      } else if (!/^(shared\.json|[^/]+\.(json|md))$/i.test(entry.name)) {
        fail('E_UNEXPECTED_FILE', entryPath, '', 'Unexpected file in the page tree.');
      } else {
        files.push({ page: key, file: entryPath, name: entry.name });
      }
    }
  }

  await walk('');
  if (!pages.includes('index')) fail('E_HOMEPAGE_REQUIRED', 'content/pages', '', 'The index homepage is required.');
  pages.sort((a, b) => a === 'index' ? -1 : b === 'index' ? 1 : compareKeys(a, b));
  return { root, pageKeys: pages, files };
}
