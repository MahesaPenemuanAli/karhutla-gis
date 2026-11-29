export function summarizeProvinceCounts(rows, provinceNames) {
  const counts = new Map();
  let unassigned = 0;

  for (const row of rows) {
    if (!row.province || !provinceNames.has(row.province)) {
      unassigned++;
      continue;
    }
    counts.set(row.province, (counts.get(row.province) ?? 0) + 1);
  }

  return { counts, unassigned };
}
