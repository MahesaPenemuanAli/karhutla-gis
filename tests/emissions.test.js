import assert from 'node:assert/strict';
import test from 'node:test';

import { parseIndoNumber } from '../js/emissions.js';

test('parses Indonesian-formatted emission values', () => {
  assert.equal(parseIndoNumber('572.104,00'), 572104);
  assert.equal(parseIndoNumber('0,00'), 0);
});

test('keeps missing and invalid emission values distinct from zero', () => {
  assert.equal(parseIndoNumber(''), null);
  assert.equal(parseIndoNumber('   '), null);
  assert.equal(parseIndoNumber('bukan angka'), null);
});
