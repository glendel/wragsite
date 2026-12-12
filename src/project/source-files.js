import { lstat, readFile, readdir, realpath, stat } from 'node:fs/promises';
import path from 'node:path';
import { TextDecoder } from 'node:util';
import { fail, ProjectLoadError } from './diagnostics.js';

function inside(root, destination) {
  const relative = path.relative(root, destination);
  return relative !== '..' && !relative.startsWith(`..${path.sep}`) && !path.isAbsolute(relative);
}

export async function websiteDirectory(websiteRoot) {
  if (typeof websiteRoot !== 'string' || !path.isAbsolute(websiteRoot)) {
    fail('E_PROJECT_ROOT', '.', '', 'Supply an explicit absolute website directory.');
  }
  try {
    const root = await realpath(websiteRoot);
    if (!(await stat(root)).isDirectory()) throw new Error('not a directory');
    return root;
  } catch {
    fail('E_PROJECT_ROOT', '.', '', 'Website root must be an accessible directory.');
  }
}

async function sourcePath(root, file, context, rejectLinks) {
  const destination = path.resolve(root, file);
  if (!inside(root, destination)) fail('E_PATH_ESCAPE', file, '', 'Source escapes the website root.', context);
  let current = root;
  for (const segment of file.split('/')) {
    try {
      const names = await readdir(current);
      if (!names.includes(segment) && names.some((name) => name.toLowerCase() === segment.toLowerCase())) {
        fail('E_FILENAME_CASE', file, '', 'Source filename casing must match exactly.', context);
      }
      current = path.join(current, segment);
      const canonical = await realpath(current);
      if (!inside(root, canonical)) fail('E_PATH_ESCAPE', file, '', 'Source resolves outside the website root.', context);
      if (rejectLinks && (await lstat(current)).isSymbolicLink()) {
        fail('E_SYMLINK', file, '', 'Page discovery does not follow symbolic links or junctions.', context);
      }
    } catch (error) {
      if (error instanceof ProjectLoadError) throw error;
      fail('E_FILE_READ', file, '', `Cannot resolve required source (${error.code}).`, context);
    }
  }
  return current;
}

export async function readDirectory(root, file) {
  const target = await sourcePath(root, file, {}, true);
  try {
    return await readdir(target, { withFileTypes: true });
  } catch (error) {
    fail('E_FILE_READ', file, '', `Cannot list source directory (${error.code}).`);
  }
}

export async function requireSourceFile(root, file, context = {}) {
  const target = await sourcePath(root, file, context, false);
  try {
    if (!(await stat(target)).isFile()) fail('E_FILE_READ', file, '', 'Required source is not a regular file.', context);
    return target;
  } catch (error) {
    if (error instanceof ProjectLoadError) throw error;
    fail('E_FILE_READ', file, '', `Cannot read required source (${error.code}).`, context);
  }
}

export async function readBinary(root, file, context = {}) {
  const target = await requireSourceFile(root, file, context);
  let bytes;
  try {
    bytes = await readFile(target);
  } catch (error) {
    fail('E_FILE_READ', file, '', `Cannot read required source (${error.code}).`, context);
  }
  return bytes;
}

export async function readSource(root, file, context = {}) {
  const bytes = await readBinary(root, file, context);
  try {
    return { bytes, text: new TextDecoder('utf-8', { fatal: true }).decode(bytes) };
  } catch {
    fail('E_ENCODING', file, '', 'Required source must contain valid UTF-8.', context);
  }
}
