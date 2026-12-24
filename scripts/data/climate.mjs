/* Rebuilds public/climate/ from its public sources. You never need to run this to use Storigin.
     node scripts/data/climate.mjs <folder with the NCEI europe-seasonal-files> <ghcnd-inventory.txt> <ghcnd-stations.txt>
   Seasons   https://www.ncei.noaa.gov/pub/data/paleo/historical/europe-seasonal-files/   Luterbacher 2004, Xoplaki 2005
   Stations  https://www.ncei.noaa.gov/pub/data/ghcn/daily/                               GHCN-Daily, NOAA */
import { readFileSync, writeFileSync } from 'node:fs';
const [dir, inventory, stations] = process.argv.slice(2);
const Y0 = 1500, Y1 = 2002, S = ['wi', 'sp', 'su', 'au'], COLS = 130, ROWS = 70, K = 4, C = Math.ceil(COLS / K), R = Math.ceil(ROWS / K);
/* 2° cells: the reconstruction is smooth, and the whole five centuries then weigh well under a megabyte */
const all = [];
for (let y = Y0; y <= Y1; y++) for (const s of S) {
  const v = readFileSync(`${dir}/${y}-${s}.txt`, 'utf8').trim().split(/\s+/).map(Number), g = new Float32Array(C * R).fill(NaN);
  if (v.length !== COLS * ROWS) throw Error(`${y}-${s}: ${v.length} values`);
  for (let r = 0; r < R; r++) for (let c = 0; c < C; c++) { let n = 0, t = 0; for (let j = r * K; j < Math.min(ROWS, r * K + K); j++) for (let i = c * K; i < Math.min(COLS, c * K + K); i++) { const x = v[j * COLS + i]; if (x > -90) { t += x; n++; } } if (n > 2) g[r * C + c] = t / n; }
  all.push(g);
}
const land = [...Array(C * R).keys()].filter(i => all.every(g => !Number.isNaN(g[i])));
const mean = S.map((_, s) => land.map(i => { let t = 0; for (let y = 1901; y <= 2000; y++) t += all[(y - Y0) * 4 + s][i]; return t / 100; }));
const out = new Int8Array(land.length * all.length);
all.forEach((g, k) => land.forEach((i, j) => (out[k * land.length + j] = Math.max(-127, Math.min(127, Math.round((g[i] - mean[k % 4][j]) * 15))))));
writeFileSync('public/climate/seasons.json', JSON.stringify({ from: Y0, to: Y1, seasons: ['winter', 'spring', 'summer', 'autumn'], step: 2, west: -25, north: 70, cols: C, rows: R, scale: 15, land, mean: mean.map(m => m.map(x => +x.toFixed(1))) }));
writeFileSync('public/climate/seasons.bin', out);
const names = new Map(readFileSync(stations, 'latin1').split('\n').map(l => [l.slice(0, 11), l.slice(41, 71).trim()])), T = new Map();
for (const l of readFileSync(inventory, 'latin1').split('\n')) { const [id, la, lo, el, a, b] = l.trim().split(/\s+/); if (!['TMAX', 'TMIN', 'PRCP'].includes(el) || +a >= 1940) continue; const s = T.get(id) || T.set(id, { la: +la, lo: +lo, e: {} }).get(id); s.e[el] = [+a, Math.min(+b, 1940)]; }
/* one long series per quarter of a degree is plenty */
const cell = new Map();
for (const [id, s] of T) { if (!s.e.TMAX || !s.e.TMIN) continue; const a = s.e.TMAX[0], b = s.e.TMAX[1], k = Math.round(s.la * 3) + ',' + Math.round(s.lo * 3); const l = cell.get(k) || cell.set(k, []).get(k); l.push([id, s.la, s.lo, a, b]); }
const keep = []; for (const l of cell.values()) { l.sort((p, q) => (q[4] - q[3]) - (p[4] - p[3])); const [f] = l; keep.push(f); const older = l.find(q => q[3] < f[3] - 8); if (older) keep.push(older); }
const nice = s => s.toLowerCase().replace(/(^|[\s\-/(])(\p{L})/gu, (m, a, b) => a + b.toUpperCase());
writeFileSync('public/climate/stations.json', JSON.stringify(keep.sort((a, b) => a[0] < b[0] ? -1 : 1).map(([id, la, lo, a, b]) => [id, +la.toFixed(2), +lo.toFixed(2), a, b, nice(names.get(id) || id)])));
console.log(land.length, 'cells,', out.length, 'values,', keep.length, 'stations');
