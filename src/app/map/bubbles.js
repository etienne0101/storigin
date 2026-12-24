/* One bubble per town, never moving.  Its area says how many ancestors live there that year:
   solid for those whose dates come from a record, a hollow ring for those whose dates are estimated. */
import { INK, PAPER, BLACK, where } from '../model.svelte.js';
const R = Math.PI / 180, clamp = (v, a, b) => v < a ? a : v > b ? b : v;
export const mx = l => (l + 180) / 360, my = l => (1 - Math.log(Math.tan(Math.PI / 4 + l * R / 2)) / Math.PI) / 2;
export const Z_HAMLET = 10.8;
const cache = new WeakMap();
/* from afar, the town; close by, every hamlet */
function grids(A) {
  if (cache.has(A)) return cache.get(A);
  const group = (key, name) => {
    const C = [], of = new Int32Array(A.places.length), rank = new Map(); A.places.forEach((l, i) => { const k = key(l, i); if (!rank.has(k)) { rank.set(k, C.length); C.push({ l: [], w: { A: 0, B: 0 } }); } const m = rank.get(k); C[m].l.push(i); of[i] = m; });
    for (const c of C) { const main = c.l.find(i => !A.places[i].hamlet) ?? c.l[0], l = A.places[main]; c.x = mx(l.lon); c.y = my(l.lat); c.name = name(l); c.hamlet = c.name !== l.name; }
    for (const s of A.sides) for (const p of A.branch[s].lives) for (const m of new Set((p.trail || []).map(e => of[e[1]]))) C[m].w[s]++; return { C, of };
  };
  const g = [group(l => l.town, l => l.name), group((l, i) => i, l => l.hamlet || l.name)]; cache.set(A, g); return g;
}
export const grid = (A, z) => grids(A)[z > Z_HAMLET ? 1 : 0];
const placeOf = (p, y) => { const o = where(p, y); return o[2] > .5 ? o[1] : o[0]; };
export const present = (A, s, G, m, y) => A.branch[s].lives.filter(p => p.trail?.length && p.life[0] <= y && y <= p.life[1] && G.of[placeOf(p, y)] === m);
function tally(A, s, G, y) {
  const n = new Map(), add = (m, q, sure) => { let e = n.get(m); if (!e) n.set(m, e = { t: 0, s: 0, n: 0 }); e.t += q; if (sure) e.s += q; return e; };
  for (const p of A.branch[s].lives) { if (!p.trail?.length || y < p.life[0] || y > p.life[1]) continue; const [i, j, t] = where(p, y), sure = p.life[2], m = G.of[i], k = j >= 0 ? G.of[j] : m; if (k === m) add(m, 1, sure).n++; else { add(m, 1 - t, sure).n += t <= .5; add(k, t, sure).n += t > .5; } } return n;
}
/* the radius follows the year smoothly: a bubble grows or shrinks, it never moves */
let states = new Map(), owner = null, before = 0;
export function bubbles({ A, sides, z, year, px, py, inside, calm }) {
  if (owner !== A) { owner = A; states = new Map(); }
  const G = grid(A, z), t = performance.now(), k = calm ? 1 : 1 - Math.exp(-Math.min(80, t - before || 16) / 150), n0 = Math.max(...A.sides.map(s => A.count[s].max)), u = clamp(2.55 + (z - 6) * .86, 2.35, 6.4) * clamp(Math.sqrt(110 / n0), 1, 1.9), L = []; before = t; let moving = false;
  for (const s of sides) { const n = tally(A, s, G, year); G.C.forEach((c, m) => {
    const key = (z > Z_HAMLET ? 'h' : 'c') + s + m, v = n.get(m); let e = states.get(key); if (!v && !e) return; if (!e) states.set(key, e = { t: 0, s: 0 });
    const T = v ? v.t : 0, Q = v ? v.s : 0; e.t += (T - e.t) * k; e.s += (Q - e.s) * k; if (Math.abs(T - e.t) > .012 || Math.abs(Q - e.s) > .012) moving = true; else { e.t = T; e.s = Q; } if (e.t < .02) { if (!v) states.delete(key); return; }
    const x = px(c.x), y = py(c.y), r = u * Math.sqrt(e.t); if (inside(x, y, r)) L.push({ s, m, x, y, r, rs: u * Math.sqrt(Math.max(0, e.s)), n: v ? v.n : 0, c });
  }); }
  L.sort((a, b) => b.r - a.r); return { L, G, moving };
}
export function bubble(g, q, a, plan) {
  const r = q.r, ink = INK[q.s], hollow = r < 4.2 ? q.rs < r * .7 : r - q.rs > 1.15;
  g.globalAlpha = a * (plan ? .95 : .82); g.fillStyle = PAPER; g.beginPath(); g.arc(q.x, q.y, r + (plan ? 2.2 : 1.4), 0, 7); g.fill();
  if (hollow) { const e = clamp(r * .13, 1.05, 1.7); g.globalAlpha = a; g.lineWidth = e; g.strokeStyle = ink; g.beginPath(); g.arc(q.x, q.y, Math.max(.6, r - e / 2), 0, 7); g.stroke(); }
  const d = hollow ? r < 4.2 ? 0 : q.rs - (q.rs > 4 ? 1.2 : 0) : r;
  if (d > .7) { g.globalAlpha = a * .92; g.fillStyle = ink; g.beginPath(); g.arc(q.x, q.y, d, 0, 7); g.fill(); }
  if (d > 9.5) { g.globalAlpha = a * .5; g.lineWidth = .8; g.strokeStyle = PAPER; g.beginPath(); g.arc(q.x, q.y, d - 2.6, 0, 7); g.stroke(); }
  if (r >= 13.5 && q.n > 1) { g.globalAlpha = a; g.fillStyle = d > 9 ? PAPER : BLACK; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `500 ${clamp(r * .78, 13, 24).toFixed(1)}px "Alegreya Sans"`; g.fillText(q.n, q.x, q.y + .6); }
}
