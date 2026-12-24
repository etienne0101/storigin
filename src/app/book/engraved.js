/* A small engraved map for a booklet page: the same tiles as the big one, drawn once into a picture. */
import { engrave } from '../map/style.js';
import { mx, my } from '../map/bubbles.js';
import { INK, PAPER, BLACK } from '../model.svelte.js';
const wait = (p, ms) => Promise.race([p, new Promise((_, no) => setTimeout(() => no(Error('slow')), ms))]);
export async function plate(points, { side = 'A', route = false, w = 900, ratio = 1.32 } = {}) {
  if (!points.length) return null; const h = Math.round(w / ratio), X = points.map(p => mx(p.lon)), Y = points.map(p => my(p.lat)), x0 = Math.min(...X), x1 = Math.max(...X), y0 = Math.min(...Y), y1 = Math.max(...Y);
  const scale = Math.min(w * .66 / Math.max(1e-9, x1 - x0), h * .62 / Math.max(1e-9, y1 - y0), 512 * 2 ** 9.4), z = Math.max(1, Math.min(10, Math.round(Math.log2(scale / 512)))), T = 2 ** z, size = scale / T, ox = (x0 + x1) / 2 * scale - w / 2, oy = (y0 + y1) / 2 * scale - h / 2;
  const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); g.fillStyle = '#EDEBDB'; g.fillRect(0, 0, w, h); const jobs = [];
  for (let i = Math.floor(ox / size); i * size < ox + w; i++) for (let j = Math.floor(oy / size); j * size < oy + h; j++) if (j >= 0 && j < T) jobs.push(wait(engrave(z, i, j), 9000).then(b => { g.drawImage(b, i * size - ox, j * size - oy, size + .6, size + .6); b.close(); }).catch(() => { }));
  await Promise.all(jobs);
  const P = points.map((p, i) => ({ ...p, x: X[i] * scale - ox, y: Y[i] * scale - oy })); g.strokeStyle = INK[side]; g.lineCap = 'round';
  if (route) for (const [q, e] of [[8, 'rgba(246,241,230,.8)'], [4, INK[side]]]) { g.lineWidth = q; g.strokeStyle = e; g.beginPath(); P.forEach((p, i) => { if (!i) return g.moveTo(p.x, p.y); const o = P[i - 1], dx = p.x - o.x, dy = p.y - o.y; g.quadraticCurveTo((o.x + p.x) / 2 - dy * .16, (o.y + p.y) / 2 + dx * .16, p.x, p.y); }); g.stroke(); }
  const taken = []; g.lineJoin = 'round'; g.textBaseline = 'middle';
  P.forEach((p, i) => { const r = i ? 6.5 : 10; g.beginPath(); g.arc(p.x, p.y, r, 0, 7); g.fillStyle = i ? INK[side] : PAPER; g.fill(); g.lineWidth = 4; g.strokeStyle = INK[side]; g.stroke(); taken.push([p.x - r, p.y - r, p.x + r, p.y + r]); });
  P.forEach((p, i) => { g.font = `${i ? 500 : 700} 32px "Alegreya Sans"`; const tw = g.measureText(p.name).width; for (const [x, y] of [[p.x + 18, p.y], [p.x - 18 - tw, p.y], [p.x - tw / 2, p.y + 32], [p.x - tw / 2, p.y - 32]]) { const b = [x - 4, y - 17, x + tw + 4, y + 17]; if (b[0] < 16 || b[2] > w - 16 || b[1] < 14 || b[3] > h - 14 || taken.some(t => b[0] < t[2] && b[2] > t[0] && b[1] < t[3] && b[3] > t[1])) continue; taken.push(b); g.lineWidth = 8; g.strokeStyle = 'rgba(243,238,224,.9)'; g.strokeText(p.name, x, y); g.fillStyle = BLACK; g.fillText(p.name, x, y); break; } });
  g.strokeStyle = BLACK; g.lineWidth = 2; g.strokeRect(1, 1, w - 2, h - 2); g.strokeStyle = '#FBF7ED'; g.lineWidth = 9; g.strokeRect(7, 7, w - 14, h - 14); g.strokeStyle = BLACK; g.lineWidth = 2; g.strokeRect(12, 12, w - 24, h - 24);
  return { src: c.toDataURL('image/jpeg', .86), w, h };
}
