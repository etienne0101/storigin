/* The finished atlas, turned into what the views need: branches, who lived when, who was where, how everyone is related. */
import { t, locale, list } from '../i18n/index.svelte.js';

export const INK = { A: '#A63D2F', B: '#2B5A78' }, PAPER = '#F6F1E6', BLACK = '#25221D', BISTRE = '#7A6148';
export const NOW = new Date().getFullYear();
let current = $state.raw(null), arrivals = $state(0);
export const atlas = () => current;
export function setAtlas(raw) { current = raw ? build(raw) : null; }
/* Wikipedia, the weather… arrive after the atlas is already on screen: they are added to the same object, then announced */
export const arrived = () => { arrivals++; };

const born = p => p.life?.[0] ?? 9999, byBirth = (a, b) => born(a) - born(b);
function build(raw) {
  const people = new Map(raw.people.map(p => [p.id, p])), places = raw.places, sides = ['A', 'B'].filter(s => raw.sides[s]), get = id => id && people.get(id) || null;
  const M = { raw, people, places, sides, media: raw.media || [], get info() { arrivals; return raw.info || {}; }, get notables() { arrivals; return raw.notables || []; }, get weather() { arrivals; return raw.weather || {}; }, get matches() { arrivals; return raw.matches || {}; }, get climate() { arrivals; return raw.climate; }, stories: raw.stories || [], root: raw.root, get };
  /* every line of ancestors from someone: n is the place in the tree, 1 the person, 2n the father, 2n+1 the mother */
  M.ascend = id => { const out = [], stack = [[1, id, 0]]; while (stack.length) { const [n, i, g] = stack.pop(), p = get(i); if (!p) continue; out.push({ n, p, g }); if (g < 30 && out.length < 60000) { stack.push([n * 2 + 1, p.mother, g + 1], [n * 2, p.father, g + 1]); } } return out; };
  M.branch = {}; M.house = {}; M.start = {};
  for (const s of sides) {
    const start = M.start[s] = raw.sides[s].person, nodes = M.ascend(start).sort((a, b) => a.g - b.g || a.n - b.n), rank = new Map(), times = new Map();
    for (const x of nodes) { if (!rank.has(x.p.id)) rank.set(x.p.id, x); times.set(x.p.id, (times.get(x.p.id) || 0) + 1); }
    const all = [...rank.values()].map(x => x.p); M.branch[s] = { nodes, rank, times, all, lives: all.filter(p => p.life) };
    M.house[s] = raw.people.filter(p => p.life && !p.living && p.sides?.includes(s));
  }
  M.on = (p, s) => p.sosa && p.sosa > 1 ? M.branch[s]?.rank.has(p.id) : !!p.sides?.includes(s);
  M.sideOf = p => sides.find(s => M.branch[s].rank.has(p.id)) || sides.find(s => p.sides?.includes(s)) || sides[0];
  M.family = s => raw.sides[s]?.name || '?';
  /* from someone down to the root */
  M.anchor = p => { let n = 0; while (p && !p.sosa && n++ < 400) p = get(p.rel?.[1]); return p?.sosa ? p : null; };
  M.path = (p, s) => { if (!p.sosa) { const a = M.anchor(p); return a && M.branch[s].rank.has(a.id) ? [p, ...M.path(a, s)] : [p]; } const x = M.branch[s].rank.get(p.id); if (!x) return [p]; let c = get(M.start[s]); const seen = [c]; for (const bit of x.n.toString(2).slice(1)) { c = get(+bit ? c.mother : c.father); seen.push(c); } return seen.reverse(); };
  M.siblings = p => [...new Set([...(get(p.father)?.children || []), ...(get(p.mother)?.children || [])])].filter(i => i !== p.id).map(get).filter(q => q && !q.living).sort(byBirth);
  M.children = p => (p.children || []).map(get).filter(q => q && !q.living).sort(byBirth);
  /* who left a trace where */
  M.at = places.map(() => []);
  for (const p of raw.people) { const add = (l, k, d) => l != null && M.at[l].push({ p, kind: k, date: d }); add(p.birth?.place, p.birth?.kind === 'baptism' ? 'Baptism' : 'Birth', p.birth?.date); add(p.death?.place, p.death?.kind === 'burial' ? 'Burial' : 'Death', p.death?.date); for (const u of p.unions || []) add(u.place, 'Marriage', u.date); for (const e of p.events || []) add(e.place, EVENT[e.type] || 'Event', e.date); }
  M.towns = new Map(); places.forEach((l, i) => { (M.towns.get(l.town) || M.towns.set(l.town, []).get(l.town)).push(i); });
  /* the ruler: crowded centuries get the room, nearly empty ones are squeezed */
  const starts = raw.people.filter(p => p.life && p.sosa).map(p => p.life[0]).sort((a, b) => a - b), ends = raw.people.filter(p => p.life).map(p => p.life[1]), first = starts[0] ?? 1800, dense = starts[Math.floor(starts.length * .035)] ?? first;
  const T0 = Math.floor((first - 12) / 10) * 10, T2 = Math.min(NOW + 2, Math.max(...ends, 1990) + 12), squeeze = dense - first > 90, T1 = squeeze ? Math.floor(dense / 20) * 20 - 20 : T0;
  M.T = [T0, T1, T2]; M.first = T0 + 5; M.last = Math.min(NOW, Math.floor(T2 - 10));
  M.scale = (w, l, r) => { const L = w - l - r, q = squeeze ? .1 : 0, x = y => l + L * (y < T1 ? (y - T0) / (T1 - T0) * q : q + (y - T1) / (T2 - T1) * (1 - q)); x.raw = v => { const f = (v - l) / L; return f < q ? T0 + f / q * (T1 - T0) : T1 + (f - q) / (1 - q) * (T2 - T1); }; x.inv = v => Math.max(M.first, Math.min(M.last, x.raw(v))); return x; };
  M.count = {}; for (const s of sides) { const c = new Uint16Array(T2 - T0 + 3); for (const p of M.branch[s].lives) for (let y = Math.ceil(p.life[0]); y <= p.life[1]; y++) if (y >= T0) c[y - T0]++; M.count[s] = y => c[y - T0] || 0; M.count[s].max = Math.max(1, ...c); }
  /* a good year to open on: the busiest one */
  M.opening = s => { let b = M.first, m = 0; for (let y = M.first; y < M.last; y++) if (M.count[s](y) > m) { m = M.count[s](y); b = y; } return b; };
  return M;
}
export const EVENT = { residence: 'Residence', census: 'Census', occupation: 'Occupation', property: 'Property', education: 'Education', military: 'Army', immigration: 'Arrival', emigration: 'Departure', naturalization: 'Naturalisation', retirement: 'Retirement', graduation: 'Education', will: 'Will', probate: 'Probate', burial: 'Burial', baptism: 'Baptism', confirmation: 'Confirmation', communion: 'First communion', cremation: 'Cremation', event: 'Event', adoption: 'Adoption', ordination: 'Ordination' };

/* ——— people in words ——— */
export const man = p => p.sex === 'M';
export const fullName = p => [p.given, p.surname].filter(Boolean).join(' ') || (p.living ? t('Living person') : t('Name unknown'));
export const shortName = p => [(p.given || '').split(' ')[0], p.surname].filter(Boolean).join(' ') || fullName(p);
export const first = p => (p.given || '').split(' ')[0] || fullName(p);
export const alive = (p, y) => p.life && p.life[0] <= y && y <= p.life[1];
export function where(p, y) { const e = p.trail; if (!e?.length) return null; let k = 0; while (k + 1 < e.length && e[k + 1][0] <= y) k++; const n = e[k + 1]; if (n && n[1] !== e[k][1] && n[0] - y < 2.4 && y >= e[k][0]) { const u = 1 - (n[0] - y) / 2.4; return [e[k][1], n[1], u * u * (3 - 2 * u)]; } return [e[k][1], -1, 0]; }
export const hearth = p => p.birth?.place ?? p.trail?.[0]?.[1] ?? null;
export const placeName = l => l.hamlet ? `${l.hamlet}, ${l.name}` : l.name;
export function distance(a, b) { const r = Math.PI / 180, s = Math.sin((b.lat - a.lat) * r / 2) ** 2 + Math.cos(a.lat * r) * Math.cos(b.lat * r) * Math.sin((b.lon - a.lon) * r / 2) ** 2; return 12742 * Math.asin(Math.sqrt(s)); }

/* ——— dates in words ——— */
const MONTHS = { en: 'January February March April May June July August September October November December'.split(' '), fr: 'janvier février mars avril mai juin juillet août septembre octobre novembre décembre'.split(' ') };
export function point([y, m, d]) { const M = MONTHS[locale()] || MONTHS.en, Y = y < 0 ? `${-y} ${t('BC')}` : y; return !m ? `${Y}` : !d ? `${M[m - 1]} ${Y}` : `${d === 1 && locale() === 'fr' ? '1er' : d} ${M[m - 1]} ${Y}`; }
/* "on 3 May 1802", "around 1700", "before 1822" */
export function when(d) {
  if (!d) return ''; const a = point(d.a), full = d.a[2], fr = locale() === 'fr', on = x => fr ? (x[2] ? 'le ' : 'en ') + point(x) : (x[2] ? 'on ' : 'in ') + point(x);
  const le = fr && full ? 'le ' + a : a; if (d.q === 'about') return t('around {d}', { d: le }); if (d.q === 'before') return t('before {d}', { d: le }); if (d.q === 'after') return t('after {d}', { d: le });
  if (d.q === 'between') return t('between {a} and {b}', { a: fr && full ? 'le ' + a : a, b: fr && d.b[2] ? 'le ' + point(d.b) : point(d.b) }); if (d.q === 'span') return t('from {a} to {b}', { a, b: point(d.b) }); return on(d.a);
}
export const bare = d => !d ? '' : d.q === '' ? point(d.a) : when(d);
const y4 = d => d ? (d.q === '' ? '' : locale() === 'fr' ? 'v. ' : 'c. ') + d.a[0] : null;
export function years(p) { if (p.living) return ''; const b = y4(p.birth?.date), d = y4(p.death?.date); return b && d ? `${b} – ${d}` : b ? (man(p) ? t('born {b} (m)', { b }) : t('born {b}', { b })) : d ? (man(p) ? t('died {d} (m)', { d }) : t('died {d}', { d })) : ''; }
export const at = l => { const n = typeof l === 'string' ? l : l.name; return locale() !== 'fr' ? 'in ' + n : /^Le /.test(n) ? 'au ' + n.slice(3) : /^Les /.test(n) ? 'aux ' + n.slice(4) : 'à ' + n; };
export const aged = n => n < 1 ? t('less than a year old') : t('aged {n}', { n: Math.floor(n) });

/* ——— kinship in words: "great-grandfather on the mother's side" ——— */
export function kinship(M, p, s) {
  const fr = locale() === 'fr', m = man(p), who = M.raw.rootName;
  if (p.id === M.root) return fr ? 'la personne au pied de l’arbre' : 'the person at the foot of the tree';
  if (p.sosa) {
    const bits = p.sosa.toString(2).slice(1), d = bits.length, up = bits[0] === '0';
    if (fr) { const de = who ? ' de ' + who : ''; if (d === 1) return (m ? 'père' : 'mère') + de; const g = d - 2, base = m ? 'grand-père' : 'grand-mère', c = up ? 'paternel' : 'maternel', side = m ? c : c + 'le'; return (g < 4 ? 'arrière-'.repeat(g) + base : `ancêtre, ${d} générations plus haut,`) + (d === 2 ? ' ' + side : g < 4 ? ` du côté ${c}` : ` côté ${c}`) + de; }
    const of = who ? ' of ' + who : ''; if (d === 1) return (m ? 'father' : 'mother') + of; const g = d - 2, base = m ? 'grandfather' : 'grandmother', side = up ? 'paternal' : 'maternal'; return (d === 2 ? `${side} ${base}` : g < 3 ? `${'great-'.repeat(g)}${base} on the ${side} side` : `${g}× great-${base} on the ${side} side`) + of;
  }
  const [k, a, depth] = p.rel || [], q = M.get(a), name = q && !q.living ? shortName(q) : null; if (!k || k === 'allied' || !q) return t('related by marriage');
  const of = name ? (fr ? ` de ${name}` : ` of ${name}`) : ''; const w = (e, f) => (fr ? f : e) + of;
  if (k === 'sibling') return m ? w('brother', 'frère') : w('sister', 'sœur'); if (k === 'child') return m ? w('son', 'fils') : w('daughter', 'fille'); if (k === 'spouse') return m ? w('husband', 'époux') : w('wife', 'épouse');
  if (k === 'descendant') return depth === 1 ? m ? w('nephew', 'neveu') : w('niece', 'nièce') : depth === 2 ? m ? w('great-nephew', 'petit-neveu') : w('great-niece', 'petite-nièce') : fr ? `descendance des frères et sœurs${of}` : `descended from a sibling${of}`;
  return fr ? `descendance${of}` : `descended from${name ? ' ' + name : ' an ancestor'}`;
}
export { list };
