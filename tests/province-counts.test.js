import assert from 'node:assert/strict';
import test from 'node:test';

import { summarizeProvinceCounts } from '../js/province-counts.js';

test('counts only recognized provinces and reports unassigned detections', () => {
  const summary = summarizeProvinceCounts(
    [
      { province: 'Aceh' },
      { province: 'Aceh' },
      { province: 'Bali' },
      { province: '' },
      { province: 'Nama tidak dikenal' },
    ],
    new Set(['Aceh', 'Bali']),
  );

  assert.deepEqual([...summary.counts], [
    ['Aceh', 2],
    ['Bali', 1],
  ]);
  assert.equal(summary.unassigned, 2);
});
