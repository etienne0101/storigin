/* The ink drawing above the engraved map: threads of descent, bubbles, names, and the graduated frame. */
import { INK, PAPER, BLACK, BISTRE, where, hearth, shortName } from '../model.svelte.js';
import { bubbles, bubble, mx, my } from './bubbles.js';
import { t } from '../../i18n/index.svelte.js';
const R = Math.PI / 180, clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const threads = new WeakMap();
/* from an ancestor's home to that of their nearest located descendant */
function threadsOf(A) { if (threads.has(A)) return threads.get(A); const o = {}; for (const s of A.sides) o[s] = A.branch[s].lives.map(p => { const from = hearth(p); if (from == null) return null; const c = A.path(p, s).slice(1).find(q => q.life && hearth(q) != null); if (!c) return null; const to = hearth(c); return to === from ? null : { from, to, t0: p.life[0] + 16, t1: Math.max(c.life[0], p.life[0] + 17) }; }).filter(Boolean).sort((a, b) => a.t1 - b.t1); threads.set(A, o); return o; }
/* a name keeps its place from one year to the next, and appears gently */
const placed = new Map();

export function draw(g, o) {
  const { A, map, w, h, dpr, year, side, person, hover, frame, right, bottom, top, trace, cover, narrow, plan, event, notable, over, calm, names, states, seas } = o;
  const z = map.getZoom(), s = 512 * 2 ** z, c = map.getCenter(), pc = map.project(c), cx = mx(c.lng), cy = my(c.lat), px = x => pc.x + (x - cx) * s, py = y => pc.y + (y - cy) * s;
  g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, w, h);
  const sides = cover ? A.sides : [side], boxes = []; let moving = false;
  const free = (a, b, c, d) => { for (const q of boxes) if (a < q[2] && c > q[0] && b < q[3] && d > q[1]) return false; return true; };
  const G = 28, B = h - bottom, D = w - right - G, H = top; if (frame) boxes.push([D - 200, B - 66, D, B]);
  const inside = (x, y, r = 40) => x > -r && x < w + r && y > -r && y < h + r, bb = bubbles({ A, sides, z, year, px, py, inside, calm }), { C, of } = bb.G, round = bb.L; moving = bb.moving;
  g.textAlign = 'center'; g.textBaseline = 'middle';
  const letter = (T, x, y, size, space, ink, a, italic, halo) => { g.font = `${italic ? 'italic ' : ''}400 ${size}px Spectral`; g.letterSpacing = `${(space * size).toFixed(1)}px`; g.globalAlpha = a; g.fillStyle = ink; if (halo) { g.lineJoin = 'round'; g.lineWidth = 5; g.strokeStyle = 'rgba(243,238,224,.8)'; g.strokeText(T, x + space * size / 2, y); } g.fillText(T, x + space * size / 2, y); g.letterSpacing = '0px'; };
  if (!plan) {
    if (!cover) for (const q of seas) { const x = px(mx(q.lon)), y = py(my(q.lat)); if (!inside(x, y, 0)) continue; letter(q.name, x, y, z < 5 ? 16 : 19, .06, '#5E7A86', .8, true); boxes.push([x - q.name.length * 4.6, y - 11, x + q.name.length * 4.6, y + 11]); }
    /* states of the year first, or today's countries if no border is known */
    const taken = []; for (const q of states) { const size = clamp(Math.sqrt(q.area || 2e11) / 6.4e4 * 2 ** (z - 5) * 1.35, 0, narrow ? 21 : 27); if (size < 11.5 || z > 8.4) continue; const T = q.name.toUpperCase(), x = px(mx(q.lon)), y = py(my(q.lat)); if (!inside(x, y, 0)) continue; g.font = `400 ${size}px Spectral`; const l = (g.measureText(T).width + T.length * .16 * size) / 2 + 8, b = [x - l, y - size * .8, x + l, y + size * .8]; if (taken.some(r => b[0] < r[2] && b[2] > r[0] && b[1] < r[3] && b[3] > r[1])) continue; taken.push(b); boxes.push([b[0], b[1] + 3, b[2], b[3] - 3]); letter(T, x, y, size, .16, '#6B4A2E', .8, false, true); }
  }
  /* ——— threads of descent ——— */
  g.lineCap = 'round';
  const arc = (x0, y0, x1, y1, u) => { const dx = x1 - x0, dy = y1 - y0, k = .16, mx_ = (x0 + x1) / 2 - dy * k, my_ = (y0 + y1) / 2 + dx * k; g.beginPath(); g.moveTo(x0, y0); if (u >= 1) g.quadraticCurveTo(mx_, my_, x1, y1); else { const ax = x0 + (mx_ - x0) * u, ay = y0 + (my_ - y0) * u, bx = mx_ + (x1 - mx_) * u, by = my_ + (y1 - my_) * u; g.quadraticCurveTo(ax, ay, ax + (bx - ax) * u, ay + (by - ay) * u); } };
  const T = threadsOf(A);
  for (const f of sides) { g.strokeStyle = INK[f]; for (const l of T[f]) { if (l.t0 > year) continue; const i = C[of[l.from]], j = C[of[l.to]]; if (!i || !j || i === j) continue; const x0 = px(i.x), y0 = py(i.y), x1 = px(j.x), y1 = py(j.y); if (!inside(x0, y0) && !inside(x1, y1)) continue; const u = clamp((year - l.t0) / (l.t1 - l.t0), 0, 1), age = year - l.t1, near = clamp((Math.hypot(x1 - x0, y1 - y0) - 10) / 26, 0, 1); if (!near) continue; let a = age < 0 ? .8 : Math.max(cover ? .2 : .13, .8 - age / 110); if (person) a *= .3; g.globalAlpha = a * near; g.lineWidth = age < 0 ? 1.5 : clamp(1.5 - age / 140, .8, 1.5); arc(x0, y0, x1, y1, u); g.stroke(); } }
  for (const q of round) bubble(g, q, person ? .34 : 1, plan);
  const seen = over == null ? null : round.findLast(q => q.m === over);
  if (seen) { g.globalAlpha = .9; g.lineWidth = 1.4; g.strokeStyle = INK[seen.s]; g.beginPath(); g.arc(seen.x, seen.y, seen.r + 4.5, 0, 7); g.stroke(); }
  /* ——— an event: circles spreading like an engraved wave ——— */
  if (event && !cover) for (const [lo, la, r] of event.circles) { const x = px(mx(lo)), y = py(my(la)), R1 = Math.min(r, 900) / 40075 / Math.cos(la * R) * s; g.strokeStyle = INK[side]; for (let k = 1; k <= 7; k++) { g.globalAlpha = .62 - k * .07; g.lineWidth = 1.2; g.beginPath(); g.arc(x, y, Math.max(5 + k * 5, R1 * Math.pow(k / 7, 1.35)), 0, 7); g.stroke(); } g.globalAlpha = 1; g.fillStyle = PAPER; g.lineWidth = 2; g.beginPath(); g.moveTo(x, y - 8); g.lineTo(x + 8, y); g.lineTo(x, y + 8); g.lineTo(x - 8, y); g.closePath(); g.fill(); g.stroke(); boxes.push([x - 10, y - 10, x + 10, y + 10]); }
  const write = (txt, x, y, font, ink, o) => { // below, right, above, left; the place taken last time first
    g.font = font; const tw = g.measureText(txt).width, th = o.h || 17, d = o.d || 0, P = o.pos || [[0, d + th * .62, 'center'], [d + 5, 0, 'left'], [0, -d - th * .62, 'center'], [-d - 5, 0, 'right']];
    for (const [dx, dy, al] of o.keep > 0 ? [P[o.keep], ...P] : P) { const X = al === 'center' ? x - tw / 2 : al === 'left' ? x + dx : x + dx - tw, Y = y + dy - th / 2; if (X < (frame ? G + 10 : 6) || X + tw > (frame ? D - 10 : w - 6) || Y < (frame ? H + 8 : 6) || Y + th > (frame ? B - 8 : h - 6)) continue; if (!o.force && !free(X - 3, Y, X + tw + 3, Y + th)) continue; boxes.push([X - 3, Y, X + tw + 3, Y + th]); g.textAlign = al; g.globalAlpha = (o.a ?? 1) * .92; g.lineJoin = 'round'; g.lineWidth = o.halo || 3.6; g.strokeStyle = plan ? PAPER : 'rgba(243,238,224,.86)'; g.strokeText(txt, x + dx, y + dy); g.globalAlpha = o.a ?? 1; g.fillStyle = ink; g.fillText(txt, x + dx, y + dy); return 1 + P.findIndex(p => p[0] === dx && p[1] === dy); } return 0;
  };
  g.textBaseline = 'middle'; const said = new Set();
  /* ——— the path of the chosen person, down to the root ——— */
  if (person && !cover) {
    const stops = []; for (const p of A.path(person, side)) { if (hearth(p) == null) continue; const m = of[hearth(p)]; if (!stops.length || stops.at(-1).m !== m) stops.push({ m, p, x: px(C[m].x), y: py(C[m].y) }); }
    const n = stops.length - 1; for (let k = 0; k < n; k++) { const u = clamp(trace * n - k, 0, 1); if (u <= 0) break; g.globalAlpha = 1; g.lineWidth = plan ? 5 : 4.2; g.strokeStyle = 'rgba(246,241,230,.75)'; arc(stops[k].x, stops[k].y, stops[k + 1].x, stops[k + 1].y, u); g.stroke(); g.lineWidth = 2.1; g.strokeStyle = INK[side]; arc(stops[k].x, stops[k].y, stops[k + 1].x, stops[k + 1].y, u); g.stroke(); }
    stops.forEach((q, k) => { if (trace * n < k - .05) return; g.globalAlpha = 1; g.beginPath(); g.arc(q.x, q.y, k ? 3.4 : 6.5, 0, 7); g.fillStyle = k ? INK[side] : PAPER; g.fill(); g.lineWidth = 2.1; g.strokeStyle = INK[side]; g.stroke(); boxes.push([q.x - 7, q.y - 7, q.x + 7, q.y + 7]); });
    stops.forEach((q, k) => { if (trace * n < k - .05) return; const l = A.places[hearth(q.p)]; said.add(l.name); write(`${l.name}${q.p.life ? ', ' + Math.floor(q.p.life[0]) : ''}`, q.x, q.y, `${k ? 500 : 700} ${k ? 16 : 18}px "Alegreya Sans"`, BLACK, { d: 9, h: k ? 18 : 20, force: !k }); });
  }
  if (notable) { const l = A.places[A.towns.get(notable.town)[0]], x = px(mx(l.lon)), y = py(my(l.lat)); g.globalAlpha = 1; g.strokeStyle = INK[side]; g.lineWidth = 2; for (const r of [9, 14]) { g.beginPath(); g.arc(x, y, r, 0, 7); g.stroke(); } write(`${notable.name}, ${notable.born}`, x, y, '700 18px "Alegreya Sans"', BLACK, { d: 16, h: 20, force: true, halo: 5 }); said.add(l.name); }
  if (!cover) {
    if (seen) { write(`${seen.c.name}, ${t('{n} {n|ancestor|ancestors}', { n: seen.n })}`, seen.x, seen.y, '700 17px "Alegreya Sans"', BLACK, { d: seen.r + 5, h: 20, force: true, halo: 5 }) && said.add(seen.c.name); }
    for (const q of round) if (q.r > 4) boxes.push([q.x - q.r * .8, q.y - q.r * .8, q.x + q.r * .8, q.y + q.r * .8]);
    const rank = q => q.c.w[q.s] * (placed.has(q.c) ? 1.7 : 1) + q.n * .6, kept = new Set();
    for (const q of round.filter(q => q.n > 0).sort((i, j) => rank(j) - rank(i))) { if (said.has(q.c.name)) continue; const e = placed.get(q.c) || { a: calm ? 1 : 0, k: 0 }, size = clamp(15.5 + Math.sqrt(q.c.w[q.s]) * .34, 15.5, 20), k = write(q.c.name, q.x, q.y, `${q.c.hamlet ? 'italic ' : ''}500 ${size.toFixed(1)}px "Alegreya Sans"`, BLACK, { d: q.r + 1, h: size * 1.12, a: (person ? .55 : 1) * Math.max(.02, e.a), keep: e.k }); if (k) { said.add(q.c.name); kept.add(q.c); e.k = k - 1; if (e.a < 1) { e.a = Math.min(1, e.a + .09); moving = true; } placed.set(q.c, e); } }
    for (const c of placed.keys()) if (!kept.has(c)) placed.delete(c);
  }
  if (!plan) for (const q of names) { if (said.has(q.name)) continue; const x = px(mx(q.lon)), y = py(my(q.lat)); if (!inside(x, y, 0)) continue; if (write(q.name, x, y, `${q.big ? 500 : 400} ${q.big ? 16 : 15}px "Alegreya Sans"`, BISTRE, { d: 3, h: 17, a: cover ? .85 : .95, pos: [[7, 0, 'left'], [-7, 0, 'right'], [0, 12, 'center'], [0, -12, 'center']] })) { said.add(q.name); g.globalAlpha = .9; g.beginPath(); g.arc(x, y, 2.3, 0, 7); g.fillStyle = PAPER; g.fill(); g.lineWidth = 1.1; g.strokeStyle = BISTRE; g.stroke(); } }
  if (hover != null) { const p = A.get(hover), y = p?.life && clamp(year, p.life[0], p.life[1]), l = p?.trail?.length && where(p, y); if (l) { const m = of[l[2] > .5 ? l[1] : l[0]], x = px(C[m].x), yy = py(C[m].y), r = round.find(q => q.m === m)?.r || 3; if (inside(x, yy)) { g.globalAlpha = 1; g.lineWidth = 1.6; g.strokeStyle = INK[side]; g.beginPath(); g.arc(x, yy, r + 5, 0, 7); g.stroke(); write(shortName(p), x, yy, '500 18px Spectral', BLACK, { h: 22, force: true, halo: 5, pos: [[0, -r - 20, 'center']] }); } } }
  /* ——— graduated frame ——— */
  if (frame > 0) {
    const e = frame, q = G * e, d = w - (w - D) * e, u = H * e, f = h - bottom * e; g.globalAlpha = 1; g.fillStyle = PAPER; g.beginPath(); g.rect(0, 0, w, h); g.rect(q, u, d - q, f - u); g.fill('evenodd');
    g.globalAlpha = clamp(e * 2 - 1, 0, 1); g.strokeStyle = BLACK; g.lineWidth = 1; g.strokeRect(q - .5, u - .5, d - q + 1, f - u + 1); g.fillStyle = PAPER; g.beginPath(); g.rect(q, u, d - q, f - u); g.rect(q + 5, u + 5, d - q - 10, f - u - 10); g.fill('evenodd'); g.fillStyle = BLACK;
    const deg = [10, 5, 2, 1, .5, 1 / 6, 1 / 12, 1 / 30, 1 / 60].find(v => v / 360 * s < 90) || 1 / 60, lo0 = (cx + (q - pc.x) / s) * 360 - 180, lo1 = (cx + (d - pc.x) / s) * 360 - 180;
    for (let k = Math.floor(lo0 / deg); k * deg < lo1; k++) if (k % 2 === 0) { const a = clamp(px(mx(k * deg)), q, d), b = clamp(px(mx((k + 1) * deg)), q, d); g.fillRect(a, u + 1, b - a, 3.4); g.fillRect(a, f - 4.4, b - a, 3.4); }
    const la = v => Math.atan(Math.sinh(Math.PI * (1 - 2 * v))) / R, l1 = la(cy + (u - pc.y) / s), l0 = la(cy + (f - pc.y) / s);
    for (let k = Math.floor(l0 / deg); k * deg < l1; k++) if (k % 2 === 0) { const a = clamp(py(my((k + 1) * deg)), u, f), b = clamp(py(my(k * deg)), u, f); g.fillRect(q + 1, a, 3.4, b - a); g.fillRect(d - 4.4, a, 3.4, b - a); }
    g.strokeRect(q + 5.5, u + 5.5, d - q - 11, f - u - 11);
  }
  g.globalAlpha = 1; return { moving, round, G: bb.G };
}
/* the frame of a branch, without the far-away exceptions */
export function extent(A, s, q0 = .03, q1 = .97) { const xs = [], ys = []; for (const p of A.branch[s].lives) for (const e of p.trail || []) { xs.push(A.places[e[1]].lon); ys.push(A.places[e[1]].lat); } if (!xs.length) return [[-8, 40], [16, 55]]; xs.sort((a, b) => a - b); ys.sort((a, b) => a - b); const k = (v, q) => v[Math.floor((v.length - 1) * q)]; const b = [[k(xs, q0), k(ys, q0)], [k(xs, q1), k(ys, q1)]]; if (b[1][0] - b[0][0] < .2) { b[0][0] -= .15; b[1][0] += .15; } if (b[1][1] - b[0][1] < .14) { b[0][1] -= .1; b[1][1] += .1; } return b; }
export function bounds(A, ids) { let a = 180, b = 90, c = -180, d = -90; for (const i of ids) { const l = A.places[i]; a = Math.min(a, l.lon); c = Math.max(c, l.lon); b = Math.min(b, l.lat); d = Math.max(d, l.lat); } return [[a, b], [c, d]]; }
