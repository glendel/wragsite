import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';

test('the website preview indexing policy remains explicit until deliberately approved', async () => {
  const config = JSON.parse(await readFile(new URL('../config/build.json', import.meta.url), 'utf8'));
  assert.equal(config.robots, 'noindex,follow');
  assert.equal(config.crawl, 'allow');
});
