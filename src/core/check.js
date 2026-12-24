/* What looks wrong in a tree: impossible dates, improbable ages, possible duplicates.
   It works on the finished atlas, so it never mentions a living person. */
import { value } from './dates.js';
import { norm } from './text.js';
export function check(atlas) {
  const P = new Map(atlas.people.map(p => [p.id, p])), out = [], add = (kind, id, data = {}) => out.push({ kind, id, ...data }), exact = d => d && d.q === '' ? value(d) : null;
  const seen = new Map();
  for (const p of atlas.people) {
    if (p.living) continue; const b = exact(p.birth?.date), d = exact(p.death?.date);
    if (b != null && d != null && d < b - .01) add('death-before-birth', p.id); if (p.age > 104) add('very-old', p.id, { n: Math.floor(p.age) });
    for (const u of p.unions || []) { const w = exact(u.date); if (w == null) continue; if (b != null && w - b < 12) add('young-wedding', p.id, { n: Math.floor(w - b) }); if (d != null && w > d + .01) add('wedding-after-death', p.id); }
    for (const [k, lo, hi] of [['father', 13, 78], ['mother', 12, 52]]) { const q = P.get(p[k]); if (!q || q.living || b == null) continue; const qb = exact(q.birth?.date), qd = exact(q.death?.date); if (qb != null && (b - qb < lo || b - qb > hi)) add(k + '-age', p.id, { with: q.id, n: Math.floor(b - qb) }); if (qd != null && b > qd + (k === 'mother' ? .01 : .8)) add('born-after-' + k, p.id, { with: q.id }); }
    if (b != null && p.given && p.surname) { const k = [norm(p.given), norm(p.surname), p.birth.date.a.join('.')].join('|'); if (seen.has(k)) add('duplicate', p.id, { with: seen.get(k) }); else seen.set(k, p.id); }
  }
  return out;
}
