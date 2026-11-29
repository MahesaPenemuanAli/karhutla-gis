import assert from 'node:assert/strict';
import test from 'node:test';

import { applyFilters } from '../js/filters.js';

test('applies combined filters with inclusive dates and normalized search', () => {
  const rows = [
    {
      province: 'Papua Selatan',
      region: 'Merauke',
      date: '2026-11-08',
      confidence: 'Tinggi',
      satellite: 'NOAA-20',
    },
    {
      province: 'Papua Selatan',
      region: 'Merauke',
      date: '2026-11-09',
      confidence: 'Nominal',
      satellite: 'NOAA-20',
    },
    {
      province: 'Papua',
      region: 'Jayapura',
      date: '2026-11-09',
      confidence: 'Nominal',
      satellite: 'NOAA-21',
    },
  ];

  assert.deepEqual(
    applyFilters(rows, {
      province: 'Papua Selatan',
      dateFrom: '2026-11-09',
      dateTo: '2026-11-09',
      confidence: 'Nominal',
      satellite: 'NOAA-20',
      query: 'MERÁUKE papua',
    }),
    [rows[1]],
  );
});
