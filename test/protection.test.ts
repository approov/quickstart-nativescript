// Tests for shapes/protection.ts in each demo app

import test from 'node:test';
import assert from 'node:assert/strict';
import { DEMOS, load } from './demos.ts';

for (const demo of Object.keys(DEMOS)) {
  const p = await load(demo, 'protection.ts');

  test(`${demo}: v1 fills the API key segment`, () => {
    const level = p.protectionOf('/v1/shapes', null);
    assert.deepEqual([level.apiKey, level.approov, level.signature], [true, false, false]);
    assert.equal(level.sentence, 'API key only. Anyone who copies the key can call the API.');
    assert.equal(p.protectionLabel(level), 'Protection: API key on, Approov off, Signature off');
  });

  test(`${demo}: v3 fills API key and Approov`, () => {
    const level = p.protectionOf('/v3/shapes', 'valid');
    assert.deepEqual([level.apiKey, level.approov, level.signature], [true, true, false]);
    assert.equal(level.sentence, 'Only the genuine app on a safe device gets a shape.');
  });

  test(`${demo}: v5 fills Signature only after a valid install signature`, () => {
    let level = p.protectionOf('/v5/shapes', null);
    assert.equal(level.signature, false);
    assert.equal(level.sentence, 'The API also checks request signatures when message signing is on.');
    level = p.protectionOf('/v5/shapes', 'valid');
    assert.equal(level.signature, true);
    assert.equal(level.sentence, 'Each request is also signed by this app install.');
    assert.equal(p.protectionLabel(level), 'Protection: API key on, Approov on, Signature on');
    level = p.protectionOf('/v5/shapes', 'not_required');
    assert.equal(level.signature, false);
    assert.equal(level.sentence, 'Message signing is off for this app, so its requests are not signed.');
  });

  test(`${demo}: any other path hides the track and sentence`, () => {
    const level = p.protectionOf('/v2/shapes', null);
    assert.equal(level.sentence, null);
    assert.deepEqual([level.apiKey, level.approov, level.signature], [false, false, false]);
  });
}
