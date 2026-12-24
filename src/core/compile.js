/* From the raw tree to the atlas: one plain JSON object, without a single living person's details.
   See docs/DATA-MODEL.md for every field. */
import { value, isExact, isFullDay, age } from './dates.js';
import { parentsOf, childrenOf, number, sideOf, relate } from './tree.js';
import { surnameCase, givenCase, norm } from './text.js';
import { tradesOf } from './trades.js';
import { redact, LIVING_YEARS } from './privacy.js';

export const VERSION = 1;
const HOME = ['residence', 'census', 'occupation', 'property', 'education', 'retirement', 'military', 'immigration'];

export function displayName(p) {
  const n = p.names.find(x => x.type !== 'married') || p.names[0];
  let g = givenCase(n.given), s = surnameCase(n.surname), nick = n.nick || null;
  /* « Jean "Petit Jean" » and « Jean dit Petit » */
  g = g.replace(/["“«]\s*([^"”»]+?)\s*["”»]/, (m, x) => { nick ||= x; return ''; }).replace(/\s+/g, ' ').trim();
  const variants = [...new Set([...s.split(/\s+ou\s+|\s*\/\s*|\s+alias\s+/i).slice(1), ...p.names.slice(1).filter(x => x.type !== 'married').map(x => surnameCase(x.surname))])].filter(v => v && norm(v) !== norm(s));
  s = s.split(/\s+ou\s+|\s+alias\s+/i)[0].replace(/\s*\(.*?\)\s*/g, ' ').trim();
  return { given: g, surname: s, nick, variants, suffix: n.suffix || null };
}

export function compile(tree, { root, living, births, places, settings = {}, bios = {}, now = new Date().getFullYear() }) {
  const P = tree.people, F = tree.families, par = parentsOf(tree), kid = childrenOf(tree), limit = settings.livingYears || LIVING_YEARS;
  living = new Set(living); const { sosa, alias, all } = number(tree, root), { rel, anchor } = relate(tree, sosa);

  /* ——— places in use ——— */
  const L = [], index = new Map();
  const place = label => {
    const g = label && places[label]; if (!g || g.lat == null) return null;
    const town = g.code || (g.geonames ? 'g' + g.geonames : g.lat.toFixed(2) + ',' + g.lon.toFixed(2)), precise = g.hlat != null, k = town + (precise ? '~' + norm(g.hamlet) : '');
    if (!index.has(k)) { index.set(k, L.length); L.push({ name: g.name, town, lat: precise ? g.hlat : g.lat, lon: precise ? g.hlon : g.lon, ...(g.country ? { country: g.country } : {}), ...(g.region ? { region: g.region } : {}), ...(g.code ? { code: g.code } : {}), ...(g.geonames ? { geonames: g.geonames } : {}), ...(precise ? { hamlet: g.hamlet } : {}), ...(g.sure ? {} : { unsure: true }), label }); }
    return index.get(k);
  };
  const hamlet = label => { const g = label && places[label]; return g?.hamlet && g.hlat == null ? g.hamlet : null; };

  const ev = (p, ...t) => { for (const k of t) { const e = p.events.find(e => e.type === k && e.date); if (e) return e; } for (const k of t) { const e = p.events.find(e => e.type === k); if (e) return e; } return null; };
  const wedding = f => ev(f, 'marriage') || ev(f, 'contract', 'licence', 'banns', 'engagement');

  /* ——— how long did they live?  Known dates first, then what the family allows ——— */
  const start = new Map();
  const begin = (i, trail = new Set()) => {
    if (start.has(i)) return start.get(i); if (trail.has(i) || trail.size > 300) return null; const down = new Set(trail).add(i);
    const p = P[i], man = p.sex !== 'F', e = ev(p, 'birth', 'baptism'), b = e?.date;
    if (b && b.q !== 'before') { const r = [value(b), isExact(b) ? 1 : 0]; start.set(i, r); return r; }
    const w = p.families.map(f => value(wedding(F[f])?.date)).filter(x => x != null), d = value(ev(p, 'death', 'burial')?.date);
    let v = null;
    if (w.length) v = Math.min(...w) - (man ? 27 : 24);
    else { const k = kid(i).map(c => begin(c, down)?.[0]).filter(x => x != null); if (k.length) v = Math.min(...k) - (man ? 32 : 28); }
    if (v == null) { const q = par(i).filter(Boolean).map(a => start.get(a)?.[0]).filter(x => x != null); v = q.length ? Math.max(...q) + 30 : births[i] ?? null; }
    if (v == null && d != null) v = d - 60; if (v == null) return null;
    if (b) v = Math.min(v, value(b) - 1); if (d != null && v > d - 18) v = d - 30;
    const r = [v, 0]; start.set(i, r); return r;
  };
  for (const i of tree.order) begin(i);
  /* a finer estimate may still make someone young enough to be alive */
  for (const i of tree.order) if (!living.has(i) && !P[i].events.some(e => ['death', 'burial', 'probate'].includes(e.type)) && (start.get(i)?.[0] ?? 9999) > now - limit) living.add(i);

  const clean = t => t ? redact(tree, living, t) : null;
  const direct = i => sosa.has(i);
  const publish = i => i && !living.has(i) && start.has(i);
  const sidesOf = i => { const a = sosa.has(i) ? i : anchor(i); return a ? [...new Set(all.get(a).map(sideOf))].filter(Boolean).sort().join('') || (rel.get(i) ? 'AB' : '') : ''; };
  const names = {}; const nameOf = i => names[i] ||= displayName(P[i]), full = i => { const n = nameOf(i); return [n.given, n.surname].filter(Boolean).join(' '); };

  const compact = o => { for (const k in o) { const v = o[k]; if (v == null || v === '' || (Array.isArray(v) && !v.length)) delete o[k]; } return o; };
  const life = e => e && compact({ date: e.date, place: place(e.place), hamlet: hamlet(e.place), kind: e.type, note: clean([e.value, e.note].filter(Boolean).join('\n')), sources: e.sources.map(clean), label: e.place && place(e.place) == null ? e.place : null, cause: e.cause });

  const out = [];
  for (const i of tree.order) {
    if (!direct(i) && !publish(i)) continue;
    const p = P[i], n = nameOf(i), o = { id: i, sex: p.sex };
    if (direct(i)) { o.sosa = sosa.get(i); if (all.get(i).length > 1) o.also = all.get(i).filter(s => s !== sosa.get(i)); }
    o.sides = sidesOf(i);
    /* a living parent stays a nameless link: without it, everyone above them would be out of reach */
    const [fa, mo] = par(i); o.father = fa && (publish(fa) || direct(fa)) ? fa : null; o.mother = mo && (publish(mo) || direct(mo)) ? mo : null;
    if (living.has(i) || !start.has(i)) { o.living = true; if (settings.showLiving) { o.given = n.given.split(' ')[0]; o.surname = n.surname; } out.push(compact(o)); continue; }
    Object.assign(o, { given: n.given, surname: n.surname, nick: n.nick, variants: n.variants, suffix: n.suffix });
    const birth = ev(p, 'birth', 'baptism'), bapt = ev(p, 'baptism'), death = ev(p, 'death', 'burial'), bury = ev(p, 'burial');
    /* a dated baptism is better than an undated birth, but the birthplace stays */
    o.birth = life(birth?.date ? birth : bapt?.date ? { ...bapt, place: birth?.place || bapt.place } : birth || bapt); if (birth && !birth.place && bapt?.place) Object.assign(o.birth, { place: place(bapt.place) ?? undefined });
    o.death = life(death?.date ? death : bury?.date ? { ...bury, place: death?.place || bury.place } : death || bury);
    if (death?.type === 'death' && bury && bury !== death) o.burial = life(bury);
    const [s0, s1] = start.get(i), man = p.sex !== 'F', kids = kid(i).filter(c => start.has(c));
    /* ——— unions ——— */
    o.unions = p.families.map(f => {
      const z = F[f], other = z.husband === i ? z.wife : z.husband, w = wedding(z), D = z.events.find(e => ['divorce', 'annulment'].includes(e.type));
      if ((other && living.has(other)) || (!other && (value(w?.date) ?? s0 + 30) > now - 75)) return { hidden: true, date: null };
      return compact({ with: publish(other) ? other : null, name: other ? full(other) : null, date: w?.date, place: place(w?.place), hamlet: hamlet(w?.place), kind: w?.type, children: z.children.filter(publish), count: z.children.length, note: clean([w?.note, ...z.notes].filter(Boolean).join('\n\n')), sources: [...(w?.sources || []), ...z.sources].map(clean), ended: D && (D.date || true), family: f });
    }).filter(u => u.hidden || u.with || u.name || u.date || u.place != null || u.children).sort((a, b) => (value(a.date) ?? 9999) - (value(b.date) ?? 9999));
    const wed = o.unions.map(u => value(u.date)).filter(x => x != null);
    /* ——— end of life ——— */
    const least = Math.max(s0 + (kids.length || wed.length ? man ? 45 : 50 : 40), ...kids.map(c => start.get(c)[0]), ...wed.map(x => x + 1)), d = o.death?.date; let e0, e1 = 0;
    if (d) { const v = value(d); if (d.q === '') { e0 = v; e1 = 1; } else if (d.q === 'before') e0 = Math.min(v, Math.max(least, s0 + 58)); else if (d.q === 'after') e0 = Math.max(v + 2, s0 + 60); else e0 = v; }
    else e0 = Math.min(Math.max(least, s0 + 62), now - 1);
    if (e0 < s0) e0 = s0;
    o.life = [+s0.toFixed(1), +e0.toFixed(1), s1 && e1 ? 1 : 0];
    const a = age(o.birth?.date, o.death?.date); if (a != null) o.age = a;
    /* ——— where they were, year after year: only what a record says ——— */
    let trail = []; const step = (y, l) => l != null && y != null && trail.push([+y.toFixed(1), l]);
    step(s0, o.birth?.place); for (const u of o.unions) step(value(u.date) ?? s0 + 26, u.place);
    for (const e of p.events) if (HOME.includes(e.type) && e.date) step(value(e.date), place(e.place));
    for (const c of kids) if (!living.has(c) && start.get(c)[1]) step(start.get(c)[0], place(ev(P[c], 'birth', 'baptism')?.place));
    if (o.death?.place != null) trail.push([+e0.toFixed(1), o.death.place]);
    trail = trail.sort((a, b) => a[0] - b[0]).filter(t => t[0] <= e0 + .05); o.trail = trail.filter((t, k) => !k || t[1] !== trail[k - 1][1]);
    /* ——— what they did ——— */
    const jobs = p.events.filter(e => e.type === 'occupation' && e.value).sort((x, y) => (value(x.date) ?? 0) - (value(y.date) ?? 0));
    o.occupation = clean([...new Set(jobs.map(e => e.value))].join(', ')); o.trades = tradesOf(o.occupation || '');
    o.title = p.events.find(e => e.type === 'title')?.value || null;
    o.events = p.events.filter(e => !['birth', 'baptism', 'death', 'burial', 'title', 'occupation'].includes(e.type) || (e.type === 'occupation' && e.date) || (e.type === 'baptism' && birth?.type === 'birth' && birth.date)).map(e => compact({ type: e.type, date: e.date, place: place(e.place), label: e.label, text: clean([e.value, e.note].filter(Boolean).join('\n')), sources: e.sources.map(clean) })).filter(e => e.date || e.text || e.place != null).sort((x, y) => (value(x.date) ?? 9999) - (value(y.date) ?? 9999));
    o.notes = p.notes.map(clean); o.sources = p.sources.map(clean); o.bio = bios[i] ? clean(bios[i]) : null;
    /* ——— family ——— */
    o.children = kid(i).filter(c => publish(c)).sort((x, y) => start.get(x)[0] - start.get(y)[0]);
    const r = rel.get(i); if (r) o.rel = r.slice(0, 2).concat(r[2] || []); else if (!direct(i)) o.rel = ['allied', null, 9];
    out.push(compact(o));
  }
  /* links to people who are not published must not dangle */
  const ids = new Set(out.map(o => o.id)); for (const o of out) if (o.rel && !ids.has(o.rel[1])) o.rel = ['allied', null, 9];
  /* a side takes the name of its first person; if they are living, of their nearest published ancestor; and it only exists if someone on it can be shown */
  const label = s => {
    const at = new Map([...sosa].map(([i, x]) => [x, i])), id = at.get(s); if (!id) return null; const shown = i => i && publish(i) && nameOf(i).surname;
    const up = [...sosa].filter(([i, x]) => sideOf(x) === (s === 2 ? 'A' : 'B') && publish(i)).sort((a, b) => a[1] - b[1]); if (!up.length) return null;
    if (shown(id) || settings.showLiving) return { person: id, name: nameOf(id).surname || '?' };
    for (let x = s * 2; at.has(x); x *= 2) if (shown(at.get(x))) return { person: id, name: nameOf(at.get(x)).surname }; return { person: id, name: up.map(([i]) => nameOf(i).surname).find(Boolean) || '?' };
  };
  return {
    version: VERSION, made: new Date().toISOString().slice(0, 10), program: tree.program, root, rootName: settings.showLiving || !living.has(root) ? nameOf(root).given.split(' ')[0] : null,
    sides: { A: label(2), B: label(3) }, people: out, places: L, alias, media: [], info: {}, notables: [], weather: {}, matches: {},
    counts: { inFile: tree.order.length, published: out.filter(o => !o.living).length, living: living.size, ancestors: sosa.size },
    livingIds: [...living],
  };
}
