/* Engraves one map tile: tinted relief, shading from three sides, hachures running down the slopes, ripples along the coasts.
   Input: open elevation (Terrarium, AWS) and open water shapes (OpenFreeMap / OpenStreetMap).
   Everything is anchored to world coordinates, so neighbouring tiles meet without a seam. */
import { VectorTile } from '@mapbox/vector-tile';
import { PbfReader } from 'pbf';

const S = 512, M = 64, W = S + 2 * M;                          // tile, margin, working canvas
const DEM = 'https://s3.amazonaws.com/elevation-tiles-prod/terrarium/';
const lru = n => { const m = new Map(); return { get(k, make) { if (m.has(k)) { const v = m.get(k); m.delete(k); m.set(k, v); return v; } const v = make(); m.set(k, v); v.catch?.(() => m.delete(k)); if (m.size > n) m.delete(m.keys().next().value); return v; } }; };
const dems = lru(90), waters = lru(60);
let vectors = null;
const template = () => vectors ||= fetch('https://tiles.openfreemap.org/planet').then(r => r.json()).then(j => j.tiles[0]).catch(() => { vectors = null; return null; });

const wrap = (x, z) => ((x % 2 ** z) + 2 ** z) % 2 ** z;
const dem = (z, x, y) => y < 0 || y >= 2 ** z ? Promise.resolve(null) : dems.get(`${z}/${wrap(x, z)}/${y}`, async () => {
  const r = await fetch(`${DEM}${z}/${wrap(x, z)}/${y}.png`); if (!r.ok) return null;
  const im = await createImageBitmap(await r.blob(), { colorSpaceConversion: 'none', premultiplyAlpha: 'none' }), c = new OffscreenCanvas(256, 256), g = c.getContext('2d', { willReadFrequently: true });
  g.drawImage(im, 0, 0); const d = g.getImageData(0, 0, 256, 256).data, h = new Float32Array(65536); for (let i = 0; i < 65536; i++) h[i] = d[i * 4] * 256 + d[i * 4 + 1] + d[i * 4 + 2] / 256 - 32768; return h;
});
const water = (z, x, y) => y < 0 || y >= 2 ** z ? Promise.resolve(null) : waters.get(`${z}/${wrap(x, z)}/${y}`, async () => {
  const t = await template(); if (!t) return null;
  const r = await fetch(t.replace('{z}', z).replace('{x}', wrap(x, z)).replace('{y}', y)); if (!r.ok) return null;
  const v = new VectorTile(new PbfReader(new Uint8Array(await r.arrayBuffer()))).layers, area = new OffscreenCanvas(S, S), a = area.getContext('2d'), lines = [];
  const l = v.water; if (l) { const k = S / l.extent; a.beginPath(); for (let i = 0; i < l.length; i++) { const f = l.feature(i); if (f.type !== 3 || f.properties.intermittent) continue; for (const ring of f.loadGeometry()) { ring.forEach((p, j) => j ? a.lineTo(p.x * k, p.y * k) : a.moveTo(p.x * k, p.y * k)); a.closePath(); } } a.fill('evenodd'); }
  const w = v.waterway; if (w) { const k = S / w.extent; for (let i = 0; i < w.length; i++) { const f = w.feature(i); if (f.type === 2 && (f.properties.class === 'river' || (z > 9 && f.properties.class === 'canal') || (z > 10 && f.properties.class === 'stream'))) lines.push([f.properties.class, f.loadGeometry().map(q => q.map(p => [p.x * k, p.y * k]))]); } }
  return { area, lines };
});

const hash = (a, b, c) => { let h = Math.imul(a, 374761393) ^ Math.imul(b, 668265263) ^ Math.imul(c, 2147483647 - 1031); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
const RAMP = [[-50, 0xE2, 0xE4, 0xD0], [120, 0xE8, 0xE6, 0xD1], [350, 0xEF, 0xE8, 0xD3], [800, 0xF2, 0xE6, 0xCE], [1500, 0xED, 0xDD, 0xC3], [2300, 0xF1, 0xE8, 0xDA], [3200, 0xFB, 0xF8, 0xF1]];
const LUT = (() => { const o = new Float32Array(3400 * 3); for (let h = 0; h < 3400; h++) { let i = 0; while (i < RAMP.length - 2 && RAMP[i + 1][0] < h) i++; const a = RAMP[i], b = RAMP[i + 1], t = Math.min(1, Math.max(0, (h - a[0]) / (b[0] - a[0]))); for (let k = 0; k < 3; k++) o[h * 3 + k] = a[k + 1] + (b[k + 1] - a[k + 1]) * t; } return o; })();
/* typical slope, in metres per pixel, at each zoom: the exaggeration an engraver would use */
const TYP = [420, 300, 210, 140, 88, 60, 45, 34, 25, 18, 12, 7.6, 4.8, 3, 1.8];
function blur(src, r) { // three box passes make a good bell
  let a = src, b = new Float32Array(src.length); const pass = (p, q, n, m, sx, sy) => { const w = 2 * r + 1; for (let j = 0; j < m; j++) { let s = 0; const o = j * sy; for (let i = -r; i <= r; i++) s += p[o + Math.min(n - 1, Math.max(0, i)) * sx]; for (let i = 0; i < n; i++) { q[o + i * sx] = s / w; s += p[o + Math.min(n - 1, i + r + 1) * sx] - p[o + Math.max(0, i - r) * sx]; } } };
  for (let k = 0; k < 2; k++) { pass(a, b, W, W, 1, W); const c = k ? a : new Float32Array(src.length); pass(b, c, W, W, W, 1); a = c; } return a;
}
const LIGHTS = [[315, .62], [275, .2], [355, .18]].map(([az, w]) => { const A = az * Math.PI / 180, e = 42 * Math.PI / 180; return [Math.cos(e) * Math.sin(A), -Math.cos(e) * Math.cos(A), Math.sin(e), w]; });

async function engrave(z, x, y) {
  const near = [-1, 0, 1].flatMap(j => [-1, 0, 1].map(i => [i, j]));
  const [D, V] = await Promise.all([Promise.all(near.map(([i, j]) => dem(z, x + i, y + j).catch(() => null))), Promise.all(near.map(([i, j]) => water(z, x + i, y + j).catch(() => null)))]);
  /* heights on the working canvas, twice the resolution of the source */
  const H0 = new Float32Array(W * W), at = (px, py) => { const i = px < 0 ? 0 : px < 256 ? 1 : 2, j = py < 0 ? 0 : py < 256 ? 1 : 2, d = D[j * 3 + i] || D[4]; return d ? d[((py + 256) % 256) * 256 + (px + 256) % 256] : 0; };
  for (let v = 0; v < W; v++) { const fy = (v - M + .5) / 2 - .5, y0 = Math.floor(fy), ty = fy - y0; for (let u = 0; u < W; u++) { const fx = (u - M + .5) / 2 - .5, x0 = Math.floor(fx), tx = fx - x0; H0[v * W + u] = (at(x0, y0) * (1 - tx) + at(x0 + 1, y0) * tx) * (1 - ty) + (at(x0, y0 + 1) * (1 - tx) + at(x0 + 1, y0 + 1) * tx) * ty; } }
  /* water */
  const wc = new OffscreenCanvas(W, W), wg = wc.getContext('2d', { willReadFrequently: true }), has = V[4]; near.forEach(([i, j], k) => V[k] && wg.drawImage(V[k].area, M + i * S, M + j * S));
  const wd = wg.getImageData(0, 0, W, W).data, sea = new Uint8Array(W * W); let wet = 0; for (let i = 0; i < sea.length; i++) { sea[i] = has ? wd[i * 4 + 3] > 127 : H0[i] <= 0; wet += sea[i]; }
  for (let i = 0; i < H0.length; i++) if (H0[i] < 0 || sea[i]) H0[i] = Math.max(0, H0[i]);
  const typ = TYP[Math.min(z, 14)], H = [blur(H0, 1), blur(H0, 4), blur(H0, 12)], shade = new Float32Array(W * W);
  H.forEach((h, k) => { const w = [.42, .34, .24][k], ex = [.55, .85, 1.35][k] / typ; for (let v = 1; v < W - 1; v++) for (let u = 1; u < W - 1; u++) { const o = v * W + u, dx = (h[o + 1] - h[o - 1]) * .5 * ex, dy = (h[o + W] - h[o - W]) * .5 * ex, n = 1 / Math.sqrt(1 + dx * dx + dy * dy); let s = 0; for (const [a, b, c, q] of LIGHTS) s += Math.max(0, (-dx * a - dy * b + c) * n) * q; shade[o] += w * (s - .669); } });
  const out = new OffscreenCanvas(W, W), g = out.getContext('2d'), im = g.createImageData(W, W), p = im.data;
  /* distance to the coast, on both sides of it */
  let dist = null;
  if (wet && wet < sea.length) { dist = new Float32Array(W * W); const R = 1.4142; for (let i = 0; i < dist.length; i++) dist[i] = sea[i] ? 999 : 0; for (let v = 0; v < W; v++) for (let u = 0; u < W; u++) { const o = v * W + u; if (!dist[o]) continue; let d = dist[o]; if (u) d = Math.min(d, dist[o - 1] + 1); if (v) { d = Math.min(d, dist[o - W] + 1); if (u) d = Math.min(d, dist[o - W - 1] + R); if (u < W - 1) d = Math.min(d, dist[o - W + 1] + R); } dist[o] = d; } for (let v = W - 1; v >= 0; v--) for (let u = W - 1; u >= 0; u--) { const o = v * W + u; if (!dist[o]) continue; let d = dist[o]; if (u < W - 1) d = Math.min(d, dist[o + 1] + 1); if (v < W - 1) { d = Math.min(d, dist[o + W] + 1); if (u < W - 1) d = Math.min(d, dist[o + W + 1] + R); if (u) d = Math.min(d, dist[o + W - 1] + R); } dist[o] = d; } }
  const rings = []; for (let k = 0, d = 3.2, s = 3; k < 11; k++) { rings.push(d); d += s *= 1.17; }
  for (let i = 0; i < sea.length; i++) {
    const o = i * 4; p[o + 3] = 255;
    if (sea[i]) { const d = dist ? dist[i] : 999, t = Math.min(1, d / 58); let r = 221 + 12 * t, v = 227 + 7 * t, b = 221 + 2 * t; if (d < 60) for (let k = 0; k < rings.length; k++) { const q = 1 - Math.abs(d - rings[k]) / .72; if (q > 0) { const a = q * .5 * (1 - k / rings.length); r += (95 - r) * a; v += (127 - v) * a; b += (136 - b) * a; break; } } p[o] = r; p[o + 1] = v; p[o + 2] = b; continue; }
    const h = Math.min(3399, Math.max(0, H0[i] | 0)) * 3, s = shade[i], a = s < 0 ? Math.min(.62, -s * 1.5) : Math.min(.55, s * 1.35), c = s < 0 ? [123, 102, 82] : [255, 252, 243]; for (let k = 0; k < 3; k++) { const q = LUT[h + k]; p[o + k] = q + (c[k] - q) * a; }
  }
  g.putImageData(im, 0, 0);
  /* hachures: a jittered world grid; each point climbs or slides to the nearest contour, then a stroke runs downhill */
  const h = H[1], F = H[0], step = 6.6, X0 = x * S - M, Y0 = y * S - M, gap = typ * 9, grad = (f, u, v) => { const o = (v | 0) * W + (u | 0); return [(f[o + 2] - f[o - 2]) * .25, (f[o + 2 * W] - f[o - 2 * W]) * .25]; };
  g.lineCap = 'round'; const bins = Array.from({ length: 6 }, () => new Path2D());
  for (let j = Math.floor(Y0 / step); j * step < Y0 + W; j++) for (let i = Math.floor(X0 / step); i * step < X0 + W; i++) {
    let u = (i + hash(i, j, z)) * step - X0, v = (j + hash(j, i, z + 40)) * step - Y0; if (u < 6 || v < 6 || u > W - 7 || v > W - 7) continue;
    let [a, b] = grad(h, u, v), n = Math.hypot(a, b); if (n < typ * .3) continue; const e = h[(v | 0) * W + (u | 0)], up = (Math.round(e / gap) * gap - e) / n; if (Math.abs(up) > 13) continue; u += a / n * up; v += b / n * up; if (u < 6 || v < 6 || u > W - 7 || v > W - 7 || sea[(v | 0) * W + (u | 0)]) continue;
    [a, b] = grad(F, u, v); n = Math.hypot(a, b); const k = Math.min(1, n / typ / 2.1); if (k < .13) continue; const lit = a / n * .7 + b / n * .7 < 0 ? .62 : 1; // slopes facing the light are drawn lighter
    const q = Math.min(5, Math.floor(k * lit * 6)), path = bins[q], len = (8 + 8 * hash(i, j, 7)) * (.7 + .3 * k) / 4; path.moveTo(u, v);
    for (let s = 0; s < 4; s++) { const [c, d] = grad(F, u, v), m = Math.hypot(c, d); if (m < typ * .12) break; u -= c / m * len; v -= d / m * len; if (u < 6 || v < 6 || u > W - 7 || v > W - 7 || sea[(v | 0) * W + (u | 0)]) break; path.lineTo(u, v); }
  }
  bins.forEach((b, i) => { g.lineWidth = [.38, .52, .68, .88, 1.1, 1.34][i]; g.strokeStyle = `rgba(74,60,48,${[.26, .33, .4, .47, .54, .6][i]})`; g.stroke(b); });
  /* rivers, then the line of the coast */
  g.lineJoin = 'round'; g.strokeStyle = 'rgba(84,122,134,.85)'; near.forEach(([i, j], k) => V[k]?.lines.forEach(([c, l]) => { g.lineWidth = c === 'river' ? z < 8 ? .8 : z < 11 ? 1.15 : 1.6 : .7; g.beginPath(); for (const q of l) q.forEach((p, m) => m ? g.lineTo(p[0] + M + i * S, p[1] + M + j * S) : g.moveTo(p[0] + M + i * S, p[1] + M + j * S)); g.stroke(); }));
  if (dist) { const c = g.getImageData(M, M, S, S), d = c.data; for (let v = 0; v < S; v++) for (let u = 0; u < S; u++) { const o = (v + M) * W + u + M; if (!sea[o] || dist[o] > 1.6) continue; const a = dist[o] < 1.2 ? .82 : .35, q = (v * S + u) * 4; d[q] += (70 - d[q]) * a; d[q + 1] += (74 - d[q + 1]) * a; d[q + 2] += (72 - d[q + 2]) * a; } g.putImageData(c, M, M); }
  const end = new OffscreenCanvas(S, S); end.getContext('2d').drawImage(out, -M, -M);
  return { bitmap: end.transferToImageBitmap(), whole: D[4] !== null };
}
onmessage = async ({ data: { id, z, x, y } }) => { try { const r = await engrave(z, x, y); postMessage({ id, ...r }, [r.bitmap]); } catch (e) { postMessage({ id, error: String(e) }); } };
