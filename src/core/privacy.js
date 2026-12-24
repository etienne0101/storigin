/* Who may still be alive?  When in doubt, alive.
   - a death or burial record, even undated: dead
   - no death, and born less than 111 years ago: living
   - no date at all: the birth is estimated from parents, spouses and children; without any clue, living
   Living people are removed here, before anything is written, displayed, exported or sent to an AI. */
import { value, year } from './dates.js';

export const LIVING_YEARS = 111;
const DEAD = ['death', 'burial', 'probate'];
const last = d => d ? Math.max(d.a[0], d.b ? d.b[0] : -9999) : null;

export function estimateBirths(tree) {
  const { people: P, families: F } = tree, E = {};
  const ev = (p, ...t) => p.events.find(e => t.includes(e.type) && e.date)?.date;
  for (const [i, p] of Object.entries(P)) {
    const b = ev(p, 'birth', 'baptism'), d = ev(p, 'death', 'burial');
    if (b) E[i] = b.q === 'before' ? value(b) - 1 : value(b); else if (d) E[i] = value(d) - 60;
  }
  const G = Object.values(F).map(f => ({ parents: [f.husband, f.wife].filter(Boolean), kids: f.children, m: value(f.events.find(e => ['marriage', 'contract', 'banns'].includes(e.type) && e.date)?.date) }));
  for (let turn = 0, moved = true; moved && turn < 60; turn++) {
    moved = false;
    for (const g of G) {
      const kids = g.kids.filter(k => k in E).map(k => E[k]), pars = g.parents.filter(k => k in E).map(k => E[k]);
      /* the earliest guess for parents, the latest for children: errors lean towards "living" for the young */
      for (const x of g.parents) if (!(x in E)) { const c = [...kids.map(k => k - 29), ...(g.m ? [g.m - 26] : []), ...pars]; if (c.length) { E[x] = Math.min(...c); moved = true; } }
      for (const x of g.kids) if (!(x in E)) { const c = [...pars.map(k => k + 30), ...kids, ...(g.m ? [g.m + 4] : [])]; if (c.length) { E[x] = Math.max(...c); moved = true; } }
    }
  }
  return E;
}
export const isDead = p => p.events.some(e => DEAD.includes(e.type));
export function findLiving(tree, now = new Date().getFullYear(), limit = LIVING_YEARS) {
  const E = estimateBirths(tree), living = new Set();
  for (const [i, p] of Object.entries(tree.people)) {
    if (p.restricted) { living.add(i); continue; }
    if (isDead(p)) continue;
    const b = p.events.find(e => ['birth', 'baptism'].includes(e.type) && e.date)?.date;
    if (b ? last(b) > now - limit : (E[i] ?? 9999) > now - limit - 2) living.add(i);
  }
  return { living, births: E };
}

/* Second lock: search everything that is about to be published for a living person's full name.
   A name also borne by someone who died long ago is not a leak in itself. */
import { norm } from './text.js';
const memo = new WeakMap();
/* the living people's names, prepared once per set of living people: a large tree asks for them thousands of times */
function wantedNames(tree, living) {
  const had = memo.get(living); if (had && had.tree === tree && had.size === living.size) return had;
  const forms = p => p.names.flatMap(n => { const g = norm(n.given).split(' '), s = norm(n.surname); return !g[0] || !s ? [] : [...new Set([g[0] + ' ' + s, g.join(' ') + ' ' + s, s + ' ' + g[0], s + ' ' + g.join(' ')])]; }).filter(x => x.length > 6);
  const dead = new Set(), wanted = new Map();
  for (const [i, p] of Object.entries(tree.people)) if (!living.has(i)) forms(p).forEach(f => dead.add(f));
  for (const i of living) for (const f of forms(tree.people[i])) if (!dead.has(f)) wanted.set(f, i);
  const r = { tree, size: living.size, wanted, sizes: [...new Set([...wanted.keys()].map(f => f.split(' ').length))] }; memo.set(living, r); return r;
}
export function audit(tree, living, texts) {
  const { wanted, sizes } = wantedNames(tree, living), leaks = []; if (!wanted.size) return leaks;
  for (const [where, text] of texts) {
    const w = norm(text).split(' ');
    for (const n of sizes) for (let i = 0; i + n <= w.length; i++) { const f = w.slice(i, i + n).join(' '); if (wanted.has(f)) leaks.push({ where, person: wanted.get(f), name: f }); }
  }
  return leaks;
}
/* removes the names found by audit(): notes about the dead often list their living descendants */
export function redact(tree, living, text, mark = '[…]') {
  if (!text) return text;
  const hits = audit(tree, living, [['', text]]); if (!hits.length) return text;
  let out = text;
  for (const name of [...new Set(hits.map(h => h.name))].sort((a, b) => b.length - a.length)) {
    const any = { a: 'aàâäáãå', c: 'cç', e: 'eéèêë', i: 'iîïí', n: 'nñ', o: 'oôöóõø', u: 'uùûüú', y: 'yÿ' };
    out = out.replace(new RegExp('(?<![\\p{L}])' + [...name].map(c => c === ' ' ? '[^\\p{L}\\p{N}]+' : any[c] ? `[${any[c]}]` : c).join('') + '(?![\\p{L}])', 'giu'), mark);
  }
  return out;
}
export { year };
