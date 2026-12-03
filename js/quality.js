import { byId, icon } from './ui.js';

let initialized = false;
let qualityMap = null;
let reportCache = null;

function esc(value) {
  return String(value ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
}

function fmtNum(val, digits = 2) {
  return new Intl.NumberFormat('id-ID', {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  }).format(val);
}

function renderResidualSvg(pos) {
  const host = byId('quality-residual-svg');
  if (!host) return;
  const size = 340;
  const cx = size / 2;
  const cy = size / 2;
  const maxR = 540;
  const scale = (size / 2 - 28) / maxR;
  const r500 = 500 * scale;
  const rCe90 = pos.ce90 * scale;

  const dots = pos.points
    .map((pt) => {
      const x = cx + pt.dx * scale;
      const y = cy - pt.dy * scale;
      const col = pt.radial <= 150 ? '#16a34a' : pt.radial <= 300 ? '#d97706' : '#dc2626';
      return `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="4.2" fill="${col}" fill-opacity="0.85" stroke="#ffffff" stroke-width="1"><title>#${pt.id} ${esc(pt.province)}: dx=${pt.dx} m, dy=${pt.dy} m (r=${pt.radial} m)</title></circle>`;
    })
    .join('');

  const mx = cx + pos.meanDx * scale;
  const my = cy - pos.meanDy * scale;

  host.innerHTML = `
    <svg viewBox="0 0 ${size} ${size}" style="width:100%;max-width:360px;height:auto;display:block;margin:0 auto;" role="img" aria-label="Plot sebaran residual posisi dx terhadap dy">
      <rect x="0" y="0" width="${size}" height="${size}" rx="10" fill="#f8fafc" stroke="#e2e8f0" />
      <line x1="24" y1="${cy}" x2="${size - 24}" y2="${cy}" stroke="#cbd5e1" stroke-width="1" />
      <line x1="${cx}" y1="24" x2="${cx}" y2="${size - 24}" stroke="#cbd5e1" stroke-width="1" />
      <circle cx="${cx}" cy="${cy}" r="${r500.toFixed(1)}" fill="none" stroke="#dc2626" stroke-width="1.4" stroke-dasharray="5 4" />
      <circle cx="${cx}" cy="${cy}" r="${rCe90.toFixed(1)}" fill="#0284c7" fill-opacity="0.08" stroke="#0284c7" stroke-width="1.8" />
      ${dots}
      <path d="M${(mx - 5).toFixed(1)},${(my - 5).toFixed(1)} L${(mx + 5).toFixed(1)},${(my + 5).toFixed(1)} M${(mx + 5).toFixed(1)},${(my - 5).toFixed(1)} L${(mx - 5).toFixed(1)},${(my + 5).toFixed(1)}" stroke="#0f172a" stroke-width="2.2" />
      <text x="${cx}" y="16" text-anchor="middle" font-size="10" fill="#475569">+dy (Utara)</text>
      <text x="${size - 24}" y="${cy - 6}" text-anchor="end" font-size="10" fill="#475569">+dx (Timur)</text>
      <text x="12" y="${size - 10}" font-size="10" fill="#0284c7" font-weight="600">Biru: CE90 (${fmtNum(pos.ce90, 1)} m)</text>
      <text x="${size - 12}" y="${size - 10}" text-anchor="end" font-size="10" fill="#dc2626" font-weight="600">Merah: Batas 500 m</text>
    </svg>
  `;
}

function renderConfusionMatrix(cls) {
  const host = byId('quality-cm-table');
  if (!host) return;
  const headCols = cls.classes.map((c) => `<th style="text-align:right;">Klas. ${esc(c)}</th>`).join('');
  const rows = cls.classes
    .map((name, r) => {
      const cells = cls.matrix[r]
        .map((v, c) => {
          const style =
            r === c
              ? 'text-align:right;font-weight:700;background:#ecfdf5;color:#047857;'
              : 'text-align:right;color:#475569;';
          return `<td style="${style}">${v}</td>`;
        })
        .join('');
      return `<tr>
        <td><strong>Ref. ${esc(name)}</strong></td>
        ${cells}
        <td style="text-align:right;font-weight:700;">${cls.rowTotals[r]}</td>
        <td style="text-align:right;font-weight:700;color:#0369a1;">${fmtNum(cls.paPct[r], 1)}%</td>
        <td style="text-align:right;font-weight:700;color:#c2410c;">${fmtNum(cls.uaPct[r], 1)}%</td>
      </tr>`;
    })
    .join('');

  const colTotCells = cls.colTotals
    .map((t) => `<td style="text-align:right;font-weight:700;">${t}</td>`)
    .join('');

  host.innerHTML = `
    <table class="data-table">
      <thead>
        <tr>
          <th>Referensi \\ Klasifikasi</th>
          ${headCols}
          <th style="text-align:right;">Total Ref</th>
          <th style="text-align:right;">PA (%)</th>
          <th style="text-align:right;">UA (%)</th>
        </tr>
      </thead>
      <tbody>
        ${rows}
        <tr style="background:#f8fafc;">
          <td><strong>Total Klasifikasi</strong></td>
          ${colTotCells}
          <td style="text-align:right;font-weight:700;">${cls.sampleSize}</td>
          <td colspan="2" style="text-align:right;font-weight:700;color:#0f172a;">OA ${fmtNum(cls.overallAccuracyPct, 2)}% · κ = ${fmtNum(cls.kappa, 4)}</td>
        </tr>
      </tbody>
    </table>
  `;
}

function renderAuditTable(audit) {
  const body = byId('quality-audit-body');
  if (!body) return;
  body.innerHTML = audit.dimensions
    .map((d) => {
      const badgeColor =
        d.score >= 85 ? 'background:#ecfdf5;color:#047857;' : 'background:#fffbeb;color:#b45309;';
      return `<tr>
        <td><strong>${esc(d.name)}</strong></td>
        <td style="text-align:right;">${d.weight}%</td>
        <td style="text-align:right;font-weight:700;">${d.score}</td>
        <td><span style="display:inline-block;padding:2px 8px;border-radius:999px;font-size:0.75rem;font-weight:600;${badgeColor}">${esc(d.status)}</span></td>
        <td>${esc(d.metric)}</td>
      </tr>`;
    })
    .join('');
}

function renderTopologyAndFindings(topo) {
  const host = byId('quality-topo-body');
  if (!host) return;
  const rows = [
    ['sample-hotspots.csv', '12.822 titik', '100% terisi · 0 duplikat', 'Sangat Baik'],
    [
      'provinces.geojson',
      `${topo.provincesGeojson.features} poligon`,
      `${topo.provincesGeojson.invalid_count} self-intersection (Papua Barat, Maluku) · 0 overlap`,
      'Perlu Perbaikan Minor',
    ],
    [
      'kerawanan_provinsi.geojson',
      `${topo.kerawananGeojson.features} poligon`,
      `0 error topologi · Agregasi cocok ${topo.kerawananAggregationMatch}`,
      'Sangat Baik',
    ],
    [
      'zona_buffer_prioritas.geojson',
      `${topo.bufferFeatureCount} poligon`,
      `0 error topologi · ${topo.bufferAttrMismatchCount} sisa atribut join PROVINSI tidak sinkron (cakupan ${topo.bufferFeatureCount}/${topo.hotspotsAbove87C} titik >87°C)`,
      'Perlu Sinkronisasi',
    ],
    [
      'emisiCO2.csv',
      '40 baris',
      `Ketidakselarasan penamaan: ${topo.emisiUnmatchedNames.join(', ')}`,
      'Perlu Standardisasi',
    ],
  ];
  host.innerHTML = rows
    .map(
      ([file, count, finding, status]) => `<tr>
      <td><code>${esc(file)}</code></td>
      <td>${esc(count)}</td>
      <td>${esc(finding)}</td>
      <td><strong>${esc(status)}</strong></td>
    </tr>`,
    )
    .join('');
}

function renderLists(report) {
  const limEl = byId('quality-limitations');
  if (limEl) {
    limEl.innerHTML = report.limitations.map((item) => `<li>${esc(item)}</li>`).join('');
  }
  const recEl = byId('quality-recommendations');
  if (recEl) {
    recEl.innerHTML = report.recommendations.map((item) => `<li>${esc(item)}</li>`).join('');
  }
}

function initQualityMap(pos) {
  const container = byId('quality-map');
  if (!container || !globalThis.L) return;
  if (qualityMap) {
    requestAnimationFrame(() => qualityMap.invalidateSize());
    return;
  }
  qualityMap = globalThis.L.map(container, {
    center: [-2.5, 118.0],
    zoom: 5,
    scrollWheelZoom: false,
  });
  globalThis.L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
    attribution: '&copy; OpenStreetMap contributors',
    maxZoom: 18,
  }).addTo(qualityMap);

  const bounds = [];
  for (const pt of pos.points) {
    const color = pt.radial <= 150 ? '#16a34a' : pt.radial <= 300 ? '#d97706' : '#dc2626';
    const marker = globalThis.L.circleMarker([pt.lat, pt.lon], {
      radius: 7,
      color: '#ffffff',
      weight: 1.5,
      fillColor: color,
      fillOpacity: 0.9,
    }).addTo(qualityMap);
    marker.bindPopup(
      `<strong>Titik Uji #${pt.id} · ${esc(pt.province)}</strong><br/>` +
        `Tanggal: ${esc(pt.date)} UTC<br/>` +
        `dx = ${fmtNum(pt.dx, 1)} m · dy = ${fmtNum(pt.dy, 1)} m<br/>` +
        `<strong>Error Radial: ${fmtNum(pt.radial, 1)} m</strong>`,
    );
    bounds.push([pt.lat, pt.lon]);
  }
  if (bounds.length) {
    qualityMap.fitBounds(bounds, { padding: [24, 24] });
  }
}

export async function initQuality() {
  if (!reportCache) {
    const res = await fetch('./data/quality-report.json');
    if (!res.ok) throw new Error('Gagal memuat data laporan kualitas.');
    reportCache = await res.json();
  }
  const r = reportCache;
  if (!initialized) {
    initialized = true;
    byId('q-metric-ce90').textContent = fmtNum(r.positionalAccuracy.ce90, 1) + ' m';
    byId('q-metric-rmse').textContent = `RMSE 2D: ${fmtNum(r.positionalAccuracy.rmse2D, 1)} m (n=${r.positionalAccuracy.sampleSize})`;
    byId('q-metric-kappa').textContent = fmtNum(r.classificationAccuracy.kappa, 4);
    byId('q-metric-oa').textContent = `OA: ${fmtNum(r.classificationAccuracy.overallAccuracyPct, 2)}% · ${r.classificationAccuracy.kappaCategory}`;
    byId('q-metric-comp').textContent = fmtNum(r.datasetSummary.completenessPct, 0) + '%';
    byId('q-metric-dup').textContent = `${r.datasetSummary.exactDuplicates} duplikat · ${r.datasetSummary.hotspots.toLocaleString('id-ID')} baris`;
    byId('q-metric-score').textContent = fmtNum(r.weightedAudit.totalScore, 1);
    byId('q-metric-cat').textContent = `${r.weightedAudit.category} (7 Dimensi)`;

    byId('q-pos-summary').textContent =
      `RMSE_x = ${fmtNum(r.positionalAccuracy.rmseX, 2)} m · RMSE_y = ${fmtNum(r.positionalAccuracy.rmseY, 2)} m · ` +
      `Mean Bias = (${fmtNum(r.positionalAccuracy.meanDx, 1)} m, +${fmtNum(r.positionalAccuracy.meanDy, 1)} m) · ` +
      `${r.positionalAccuracy.errorPattern}.`;

    renderResidualSvg(r.positionalAccuracy);
    renderConfusionMatrix(r.classificationAccuracy);
    renderAuditTable(r.weightedAudit);
    renderTopologyAndFindings(r.topologyAndConsistency);
    renderLists(r);
  }
  setTimeout(() => initQualityMap(r.positionalAccuracy), 60);
}
