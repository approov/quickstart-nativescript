// The shapes folder must be the same in every demo app

import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync } from 'node:fs';
import { DEMOS, read } from './demos.ts';

test('every demo app has the same shapes files', () => {
  const names = Object.keys(DEMOS);
  const files = (demo: string) => readdirSync(new URL(`../${demo}/${DEMOS[demo]}`, import.meta.url)).sort();
  const reference = files(names[0]);
  assert.ok(reference.includes('outcome.ts'), 'shapes files missing');
  for (const demo of names.slice(1)) {
    assert.deepEqual(files(demo), reference, demo);
    for (const file of reference) {
      assert.equal(read(demo, file), read(names[0], file), `${demo}: ${file} differs`);
    }
  }
});
