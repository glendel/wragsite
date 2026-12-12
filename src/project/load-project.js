import { readFileSync } from 'node:fs';
import Ajv from 'ajv';
import { isBasePath } from './public-urls.js';
import { fail, ProjectLoadError } from './diagnostics.js';
import { readSource, websiteDirectory } from './source-files.js';

export { ProjectLoadError } from './diagnostics.js';

function httpUrl(value) {
  if (typeof value !== 'string' || /[\s\\]/.test(value) || !/^https?:\/\//.test(value)) return null;
  try {
    const url = new URL(value);
    return url.hostname && !url.username && !url.password ? url : null;
  } catch {
    return null;
  }
}

function isOrigin(value) {
  const url = httpUrl(value);
  return Boolean(url && /^https?:\/\/[^/?#@]+\/?$/.test(value));
}

function isLocale(value) {
  try {
    return typeof value === 'string' && Intl.getCanonicalLocales(value)[0] === value;
  } catch {
    return false;
  }
}

const schema = JSON.parse(readFileSync(new URL('../schemas/project.schema.json', import.meta.url), 'utf8'));
const ajv = new Ajv({ strict: true, allErrors: true });
ajv.addFormat('site-origin', isOrigin);
ajv.addFormat('base-path', isBasePath);
ajv.addFormat('http-url', (value) => Boolean(httpUrl(value)));
ajv.addFormat('locale-code', isLocale);
ajv.addSchema(schema);
const validators = Object.fromEntries(['build', 'languages', 'shared', 'pageShared', 'pageLocale']
  .map((name) => [name, ajv.compile({ $ref: `${schema.$id}#/definitions/${name}` })]));

function pointerSegment(value) {
  return value.replaceAll('~', '~0').replaceAll('/', '~1');
}

function validate(data, name, file, context) {
  const validator = validators[name];
  if (validator(data)) return data;
  throw new ProjectLoadError(validator.errors.map((error) => {
    const property = error.params.missingProperty ?? error.params.additionalProperty;
    const field = error.instancePath + (property === undefined ? '' : `/${pointerSegment(property)}`);
    return { code: 'E_SCHEMA', file, field, reason: error.message, ...context };
  }));
}

async function readJson(root, file, name, context = {}) {
  const { text } = await readSource(root, file, context);
  let data;
  try {
    data = JSON.parse(text);
  } catch {
    fail('E_JSON_PARSE', file, '', 'Required source must contain valid JSON.', context);
  }
  return validate(data, name, file, context);
}

export async function loadProject(websiteRoot, options = {}) {
  const root = await websiteDirectory(websiteRoot);
  if (!options || typeof options !== 'object' || Array.isArray(options)
    || Object.keys(options).some((key) => !['pageKeys', 'origin'].includes(key))) {
    fail('E_OPTIONS', '<options>', '', 'Only pageKeys and origin options are supported.');
  }
  const pageKeys = options.pageKeys === undefined ? ['index'] : options.pageKeys;
  if (!Array.isArray(pageKeys) || pageKeys.length === 0
    || pageKeys.some((key) => typeof key !== 'string'
      || !/^[a-z0-9]+(?:-[a-z0-9]+)*(?:\/[a-z0-9]+(?:-[a-z0-9]+)*)*$/.test(key))
    || new Set(pageKeys).size !== pageKeys.length) {
    fail('E_OPTIONS', '<options>', '/pageKeys', 'Supply a nonempty array of unique safe page keys.');
  }
  if (options.origin !== undefined && !isOrigin(options.origin)) {
    fail('E_OPTIONS', '<options>', '/origin', 'Supply an HTTP(S) origin without credentials, path, query, or fragment.');
  }
  const authoredConfig = await readJson(root, 'config/build.json', 'build');
  const config = {
    defaultTemplate: 'basic',
    basePath: '/',
    robots: 'index,follow',
    ...authoredConfig,
    origin: new URL(options.origin ?? authoredConfig.origin).origin,
  };
  const languages = await readJson(root, 'config/languages.json', 'languages');
  const codes = new Set();
  for (const [index, locale] of languages.locales.entries()) {
    if (codes.has(locale.code)) {
      fail('E_DUPLICATE_LOCALE', 'config/languages.json', `/locales/${index}/code`, 'Locale identity is repeated.');
    }
    codes.add(locale.code);
  }
  if (!codes.has(languages.defaultLocale)) {
    fail('E_DEFAULT_LOCALE', 'config/languages.json', '/defaultLocale', 'Default locale must be declared.');
  }

  const shared = {};
  const sharedSources = {};
  for (const { code } of languages.locales) {
    const file = `content/shared/${code}.json`;
    shared[code] = await readJson(root, file, 'shared', { locale: code });
    sharedSources[code] = file;
  }
  const pages = [];
  for (const key of pageKeys) {
    const base = `content/pages/${key}`;
    const file = `${base}/shared.json`;
    const pageConfig = await readJson(root, file, 'pageShared', { page: key });
    const page = {
      key,
      authoredConfig: pageConfig,
      config: { template: config.defaultTemplate, related: [], sectionOrder: [], ...pageConfig },
      content: {},
      markdown: {},
      sources: { config: file, content: {}, markdown: {} },
    };
    for (const { code } of languages.locales) {
      const context = { page: key, locale: code };
      const jsonFile = `${base}/${code}.json`;
      const markdownFile = `${base}/${code}.md`;
      page.content[code] = await readJson(root, jsonFile, 'pageLocale', context);
      page.markdown[code] = (await readSource(root, markdownFile, context)).bytes;
      page.sources.content[code] = jsonFile;
      page.sources.markdown[code] = markdownFile;
    }
    pages.push(page);
  }
  return {
    root, config, languages, shared, pages,
    authoredConfig,
    overrides: options.origin === undefined ? {} : { origin: options.origin },
    sources: { config: 'config/build.json', languages: 'config/languages.json', shared: sharedSources },
  };
}
