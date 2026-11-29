import assert from 'node:assert/strict';
import test from 'node:test';

import {
  buildAnalysisSummary,
  createProvinceLookup,
  resolveProvinceAssignment,
} from '../js/data.js';

function feature(name, type, coordinates) {
  return {
    type: 'Feature',
    properties: { PROVINSI: name },
    geometry: { type, coordinates },
  };
}

test('matches polygon interiors but excludes holes and exterior points', () => {
  const lookup = createProvinceLookup({
    type: 'FeatureCollection',
    features: [
      feature('Provinsi A', 'Polygon', [
        [[0, 0], [4, 0], [4, 4], [0, 4], [0, 0]],
        [[1, 1], [3, 1], [3, 3], [1, 3], [1, 1]],
      ]),
    ],
  });

  assert.equal(lookup(0.5, 0.5), 'Provinsi A');
  assert.equal(lookup(2, 2), '');
  assert.equal(lookup(5, 5), '');
});

test('leaves shared boundaries and overlapping province interiors unassigned', () => {
  const lookup = createProvinceLookup({
    type: 'FeatureCollection',
    features: [
      feature('Provinsi A', 'Polygon', [[[0, 0], [2, 0], [2, 2], [0, 2], [0, 0]]]),
      feature('Provinsi B', 'Polygon', [[[2, 0], [4, 0], [4, 2], [2, 2], [2, 0]]]),
      feature('Provinsi C', 'Polygon', [[[1, 0.5], [3, 0.5], [3, 1.5], [1, 1.5], [1, 0.5]]]),
    ],
  });

  assert.equal(lookup(2, 1), '');
  assert.equal(lookup(1.5, 1), '');
});

test('matches points in separate parts of a MultiPolygon', () => {
  const lookup = createProvinceLookup({
    type: 'FeatureCollection',
    features: [
      feature('Provinsi A', 'MultiPolygon', [
        [[[0, 0], [1, 0], [1, 1], [0, 1], [0, 0]]],
        [[[3, 3], [4, 3], [4, 4], [3, 4], [3, 3]]],
      ]),
    ],
  });

  assert.equal(lookup(3.5, 3.5), 'Provinsi A');
});

test('uses spatial province when a recognized input province conflicts with coordinates', () => {
  const names = new Map([
    ['aceh', 'Aceh'],
    ['papuaselatan', 'Papua Selatan'],
  ]);
  const assignment = resolveProvinceAssignment('papua selatan', 'Aceh', names);

  assert.deepEqual(assignment, {
    province: 'Aceh',
    provinceMethod: 'poligon',
    unknownName: false,
    mismatch: true,
  });
});

test('resolves case variants and reports names absent from local boundaries', () => {
  const names = new Map([['papuaselatan', 'Papua Selatan']]);

  assert.equal(resolveProvinceAssignment('PAPUA SELATAN', '', names).province, 'Papua Selatan');
  assert.equal(resolveProvinceAssignment('Provinsi Baru', '', names).unknownName, true);
});

test('builds a reproducible report from the active dataset, filters, and results', () => {
  const report = buildAnalysisSummary({
    dataset: {
      label: 'hotspots.csv',
      source: 'Impor lokal',
      imported: true,
      isDemo: false,
      rows: [{}, {}, {}],
    },
    filters: {
      province: 'Aceh',
      satellite: '',
      confidence: 'Tinggi',
      dateFrom: '2026-11-08',
      dateTo: '',
      query: '',
    },
    rows: [{ source: 'NASA FIRMS', satellite: 'NOAA-20' }],
    summary: {
      total: 1,
      provinceCount: 1,
      unknownProvince: 0,
      dateFrom: '2026-11-08',
      dateTo: '2026-11-08',
      provinces: [{ name: 'Aceh', count: 1 }],
      days: [{ date: '2026-11-08', count: 1 }],
    },
    generatedAt: new Date('2026-11-29T10:00:00.000Z'),
  });

  assert.equal(report.generatedAtUTC, '2026-11-29T10:00:00.000Z');
  assert.equal(report.dataset.recordCount, 3);
  assert.deepEqual(report.dataset.sources, ['NASA FIRMS']);
  assert.equal(report.filters.province, 'Aceh');
  assert.equal(report.results.detectionCount, 1);
  assert.equal(report.results.periodUTC.from, '2026-11-08');
  assert.equal(report.results.satelliteCount, 1);
});
