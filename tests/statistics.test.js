import assert from 'node:assert/strict';
import test from 'node:test';

import { summarize } from '../js/statistics.js';

test('summarizes province and date counts, including unknown provinces', () => {
  const summary = summarize([
    { province: 'Aceh', date: '2026-11-09' },
    { province: 'Aceh', date: '2026-11-08' },
    { province: '', date: '2026-11-09' },
  ]);

  assert.equal(summary.total, 3);
  assert.equal(summary.provinceCount, 1);
  assert.equal(summary.unknownProvince, 1);
  assert.equal(summary.dateFrom, '2026-11-08');
  assert.equal(summary.dateTo, '2026-11-09');
  assert.deepEqual(summary.provinces, [{ name: 'Aceh', count: 2 }]);
  assert.deepEqual(summary.days, [
    { date: '2026-11-08', count: 1 },
    { date: '2026-11-09', count: 2 },
  ]);
});
