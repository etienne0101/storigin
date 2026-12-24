/* Writes a booklet: a list of HTML blocks that Book.svelte then lays out in pages.
   Every sentence comes from the tree or says that it is an estimate.  Nothing is invented. */
import { atlas, fullName, shortName, first, years, man, when, bare, at, placeName, kinship, hearth, distance, INK, list } from '../model.svelte.js';
import { birthOf, deathOf, unionOf, weatherOf, titleOfMedia, solidity, eventName } from '../lib/words.js';
import { lived, eventsFor, touches, titleOf, textOf } from '../lib/history.js';
import { TRADE } from '../lib/trades.js';
import { large } from '../lib/media.svelte.js';
import { picture } from '../../core/enrich.js';
import { value } from '../../core/dates.js';
import { t, num, locale } from '../../i18n/index.svelte.js';
import { paperOf, paperOfPlace, BY_TRADE } from './papers.js';
import { plate } from './engraved.js';

const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
/* links are written [[kind:id|text]] so that everything else can be escaped */
const rich = s => esc(s).replace(/\[\[([a-z]):([^\]|]+)\|([^\]]+)\]\]/g, (m, k, i, x) => `<a data-k="${k}:${i}" tabindex="0" role="link">${x}</a>`);
const P = (s, c) => s ? `<p${c ? ` class="${c}"` : ''}>${rich(s)}</p>` : '', H = s => `<h2>${rich(s)}</h2>`;
const safe = s => s.replace(/[[\]|]/g, ' '), L = p => p.living ? fullName(p) : `[[p:${p.id}|${safe(fullName(p))}]]`, Lp = l => `[[l:${l.town}|${safe(l.name)}]]`;
const figure = (src, w, h, legend, att = '', cl = '') => `<figure class="${w / h < .95 ? 'tall' : ''} ${cl}" style="--r:${(w / h).toFixed(3)}"${att}><img src="${esc(src)}" alt="${esc((legend || '').replace(/\[\[[^|]+\|([^\]]+)\]\]/g, '$1'))}" width="${w}" height="${h}"${/^https?:/.test(src) ? ' referrerpolicy="no-referrer"' : ''}>${legend ? `<figcaption>${rich(legend)}</figcaption>` : ''}</figure>`;
const doc = (A, k, legend) => { const m = A.media[k], p = m.pages[0]; return p.ext === 'pdf' ? '' : figure(large(p), p.w || 800, p.h || 600, legend ?? safe(titleOfMedia(A, m)), ` data-d="${k}" tabindex="0" role="button"`, m.kind === 'photo' ? '' : 'record'); };
const lineage = l => `<ol class="fil">${l.map(p => `<li><span>${rich(L(p))}</span><small>${esc(years(p))}</small></li>`).join('')}</ol>`;
const sources = l => l.length ? H(t('Sources')) + `<ul class="src">${l.map(x => `<li>${rich(safe(x))}</li>`).join('')}</ul>` : '';
const map = async (A, ids, o, legend) => { const pts = ids.map(i => ({ ...A.places[i], name: A.places[i].hamlet || A.places[i].name })), v = await plate(pts, o); return v ? figure(v.src, v.w, v.h, legend, '', 'chart') : ''; };
/* a Wikimedia picture is measured first: the page layout must know its shape */
const remote = async (file, legend) => { if (!file) return ''; const src = picture(file, 900), im = new Image(); im.referrerPolicy = 'no-referrer'; im.src = src; const ok = await Promise.race([im.decode().then(() => true, () => false), new Promise(r => setTimeout(r, 6000, false))]); return ok ? figure(src, im.naturalWidth, im.naturalHeight, legend) : ''; };
const credits = (...c) => c.filter(x => x?.credit).map(x => t('Picture: {x}, Wikimedia Commons', { x: x.credit }));
const cut = s => s.replace(/\s+/g, ' ').split(/[.;(]/)[0].trim(), dot = s => /[.!?…]$/.test(s) ? s : s + '.';
const towns = (A, p) => { const o = []; for (const [y, l] of p.trail || []) if (!o.length || A.places[o.at(-1)[1]].town !== A.places[l].town) o.push([y, l]); return o; };

/* ——— one life ——— */
async function life(A, p, side) {
  const B = [], h = man(p), F = A.get(p.father), Mo = A.get(p.mother), docs = [...(p.media || [])], w = A.matches[p.id], fr = locale() === 'fr', name = first(p);
  const take = f => { const i = docs.findIndex(k => f(A.media[k])); return i < 0 ? null : docs.splice(i, 1)[0]; };
  B.push(P([`${fullName(p)}. ${birthOf(A, p) || t('No birth is recorded; it was probably around {y}.', { y: Math.round(p.life[0] / 10) * 10 })}`, F || Mo ? t('Parents: {x}.', { x: list([F, Mo].filter(Boolean).map(L)) }) : t('The parents are not known. For now, the line stops here.')].join(' '), 'open'));
  const sky = p.birth?.date && weatherOf(A.weather[p.id]); if (sky) B.push(P(sky.join(' ')));
  const sib = A.siblings(p); if (sib.length) { const older = sib.filter(q => q.life?.[0] < p.life[0]).length; B.push(P(older ? t('{n} {n|brother or sister|brothers and sisters} known, {m} older.', { n: sib.length, m: older }) : t('The eldest of {n} known children.', { n: sib.length + 1 }))); }
  const face = take(m => m.kind === 'photo'); if (face != null) B.push(doc(A, face)); else if (w?.image) B.push(await remote(w.image, w.name));
  const birth = take(m => m.kind === 'birth'); if (birth != null) B.push(doc(A, birth));
  const way = towns(A, p); if (way.length) B.push(await map(A, way.map(x => x[1]), { side, route: true }, way.length > 1 ? way.map(x => `${Lp(A.places[x[1]])}, ${Math.floor(x[0])}`).join(' · ') + '.' : dot(safe(placeName(A.places[way[0][1]])))));
  if (p.occupation) { const K = p.trades || []; B.push(H(K.length === 1 ? t(TRADE[K[0]][0]) : t('Work'))); B.push(P(t('The records say: {x}.', { x: safe(p.occupation) }))); for (const k of K.slice(0, 2)) B.push(P(t(TRADE[k][1]) + (F?.trades?.includes(k) ? ' ' + t('The father already lived from it.') : ''))); }
  for (const u of (p.unions || []).filter(u => !u.hidden && (u.with || u.name))) {
    const q = A.get(u.with), [a, b] = unionOf(A, p, u); B.push(H(safe(q ? shortName(q) : u.name))); const y = u.date && value(u.date), n = y && p.birth?.date ? Math.floor(y - p.life[0]) : 0, m = y && q?.birth?.date ? Math.floor(y - q.life[0]) : 0;
    B.push(P(`${a} ${t('to')} ${q ? L(q) : safe(u.name)}.${n > 11 && n < 90 ? ' ' + (m > 11 && m < 90 ? t('They were {n} and {m} years old.', { n, m }) : t('Age: {n}.', { n })) : ''}${b}`));
    if (q?.occupation) B.push(P(`${first(q)}: ${safe(cut(q.occupation))}.`)); const r = take(m => m.kind === 'marriage'); if (r != null) B.push(doc(A, r));
    const kids = A.children(p).filter(c => !q || c.father === q.id || c.mother === q.id); if (kids.length) { const small = kids.filter(c => c.age != null && c.age < 6).length; if (small) B.push(P(t('{n} of them died before the age of six.', { n: small }))); B.push(lineage(kids)); }
  }
  const E = (p.events || []).filter(e => e.type !== 'occupation' && (e.date || e.text)); if (E.length) { B.push(H(t('Along the way'))); for (const e of E.slice(0, 30)) B.push(P(dot(`${eventName(e.type)}${e.date ? ', ' + bare(e.date) : ''}${e.place != null ? ', ' + Lp(A.places[e.place]) : ''}${e.text ? '. ' + safe(e.text) : ''}`))); }
  const V = lived(A, p, side, 5); if (V.length) { B.push(H(t('Meanwhile'))); for (const v of V) B.push(P(`[[e:${v.e.id}|${safe(titleOf(v.e))}]], ${Math.floor(v.e.years[0])}. ${name}: ${v.age < 1 ? t('less than a year old') : t('aged {n}', { n: Math.floor(v.age) })}. ${safe(textOf(v.e))}`)); }
  if (p.bio) { B.push(H(t('In the family’s words'))); for (const x of p.bio.split('\n').filter(x => x.trim())) B.push(P(safe(x))); }
  const N = (p.notes || []).join('\n').split('\n').map(x => x.trim()).filter(Boolean); if (N.length) { B.push(H(t('Notes from the tree'))); for (const x of N.slice(0, 60)) B.push(P(safe(x))); }
  if (deathOf(A, p)) { B.push(H(t('The end'))); B.push(P(deathOf(A, p) + (p.death?.cause ? ' ' + dot(safe(p.death.cause)) : ''))); const q = (p.unions || []).map(u => A.get(u.with)).find(q => q?.death?.date && p.death?.date); if (q) { const d = value(q.death.date) - value(p.death.date); if (Math.abs(d) > 1) B.push(P(d > 0 ? t('{x} lived on for {n} {n|year|years}.', { x: L(q), n: Math.floor(d) }) : t('{x} had died {n} {n|year|years} before.', { x: L(q), n: Math.floor(-d) }))); } const r = take(m => ['death', 'grave'].includes(m.kind)); if (r != null) B.push(doc(A, r)); }
  if (docs.length) { B.push(H(t('Papers'))); for (const k of docs.slice(0, 14)) B.push(doc(A, k)); }
  const path = A.path(p, side); if (path.length > 2) { B.push(H(p.sosa ? t('From {a} to {b}', { a: name, b: first(path.at(-1)) }) : t('In the family'))); B.push(P(`${fullName(p)}: ${kinship(A, p, side)}.`)); B.push(lineage(path)); }
  const S = solidity(p).sources; B.push(sources([...(S.length ? S : [t('The tree cites no source for this life.')]), ...(sky ? [t('Weather: see “Sources” on the cover page')] : []), ...credits(w)]));
  return { title: fullName(p), sub: years(p), paper: paperOf(p), side, html: B };
}
/* ——— one place ——— */
async function place(A, town, side) {
  const ids = new Set(A.towns.get(town) || []); if (!ids.size) return null; const l = A.places[[...ids][0]], G = A.info[town], here = s => A.house[s].filter(p => p.trail?.some(e => ids.has(e[1]))); let all = here(side); if (!all.length) { side = A.sides.find(s => here(s).length); if (!side) return null; all = here(side); }
  const y = p => p.trail.find(e => ids.has(e[1]))[0], by = [...all].sort((a, b) => y(a) - y(b)), y0 = Math.floor(y(by[0])), y1 = Math.floor(Math.max(...all.map(p => Math.max(...p.trail.filter(e => ids.has(e[1])).map(e => e[0]))))), B = [];
  B.push(P(t('{l} enters the tree around {y}.', { l: l.name, y: y0 }) + (G?.text ? ' ' + safe(G.text) : ''), 'open')); if (G?.image) B.push(await remote(G.image, l.name + '.'));
  const near = new Map(); for (const p of all) for (const [, j] of p.trail) if (!ids.has(j) && distance(A.places[j], l) < 60 && A.places[j].town !== town) near.set(A.towns.get(A.places[j].town)[0], (near.get(A.towns.get(A.places[j].town)[0]) || 0) + 1);
  B.push(await map(A, [[...ids][0], ...[...near].sort((a, b) => b[1] - a[1]).slice(0, 7).map(x => x[0])], { side }, near.size ? t('The places nearby where the family also lived.') : ''));
  B.push(H(t('The family here'))); B.push(P(t('{n} {n|person|people} left a trace here between {a} and {b}. The first is {x}.', { n: all.length, a: String(y0), b: String(y1), x: L(by[0]) })));
  const names = new Map(); for (const p of all) if (p.surname) names.set(p.surname, (names.get(p.surname) || 0) + 1); const top = [...names].sort((a, b) => b[1] - a[1]).filter(x => x[1] > 1).slice(0, 6).map(x => x[0]); if (top.length > 1) B.push(P(t('The most frequent names are {x}.', { x: list(top) })));
  const T = new Map(); for (const p of all) for (const k of p.trades || []) (T.get(k) || T.set(k, []).get(k)).push(p); const best = [...T].sort((a, b) => b[1].length - a[1].length).filter(x => x[1].length > 1).slice(0, 3);
  if (best.length) { B.push(H(t('How they made a living'))); for (const [k, g] of best) B.push(P(`[[t:${k}|${t(TRADE[k][0])}]]. ${t(TRADE[k][1])} ${t('Here: {x}.', { x: list(g.slice(0, 4).map(L)) })}`)); }
  const ev = eventsFor(A, side).filter(e => e.circles.some(c => c[2] < 720) && touches(e, l)).slice(0, 8); if (ev.length) { B.push(H(t('What passed through here'))); for (const e of ev) B.push(P(`[[e:${e.id}|${safe(titleOf(e))}]], ${Math.floor(e.years[0])}. ${safe(textOf(e))}`)); }
  const born = A.notables.filter(n => n.town === town).slice(0, 8); if (born.length) { B.push(H(t('Also born here'))); for (const n of born) B.push(P(dot(`${safe(n.name)} (${n.born}–${n.died}), ${safe(n.about)}`))); }
  const docs = [...new Set(all.flatMap(p => p.media || []))].slice(0, 16); if (docs.length) { B.push(H(t('Papers'))); for (const k of docs) B.push(doc(A, k)); }
  B.push(H(t('Everyone from here'))); B.push(lineage(by.slice(0, 160))); B.push(sources([t('The family tree'), ...(G?.text ? [t('Wikipedia, article “{x}”, CC BY-SA 4.0', { x: G.wiki?.[G.lang] || l.name })] : []), ...credits(G)]));
  return { title: l.name, sub: l.region || '', paper: paperOfPlace(l), side, html: B };
}
async function trade(A, k, side) {
  const all = A.house[side].filter(p => p.trades?.includes(k)).sort((a, b) => a.life[0] - b.life[0]); if (!all.length || !TRADE[k]) return null; const B = [P(t(TRADE[k][1]), 'open'), P(t('{n} {n|person|people} of the family, from {a} to {b}.', { n: all.length, a: String(Math.floor(all[0].life[0] + 20)), b: String(Math.floor(all.at(-1).life[0] + 20)) }))];
  const T = new Map(); for (const p of all) { const h = hearth(p); if (h != null) { const i = A.towns.get(A.places[h].town)[0]; T.set(i, (T.get(i) || 0) + 1); } } const top = [...T].sort((a, b) => b[1] - a[1]).slice(0, 8).map(x => x[0]); if (top.length) B.push(await map(A, top, { side }, t('Where they lived.')));
  const by = new Map(); for (const p of all) { const c = 50 * Math.floor((p.life[0] + 25) / 50); (by.get(c) || by.set(c, []).get(c)).push(p); }
  for (const [c, g] of by) { B.push(H(`${c} – ${c + 49}`)); B.push(`<ol class="fil">${g.slice(0, 40).map(p => `<li><span>${rich(L(p))}</span><small>${esc(cut(p.occupation).slice(0, 34))}</small></li>`).join('')}</ol>`); }
  B.push(sources([t('Occupations as written in the family tree')])); return { title: t(TRADE[k][0]), sub: t('The {x} side', { x: A.family(side) }), paper: [BY_TRADE[k], 'sienna'], side, html: B };
}
/* ——— the family at a glance ——— */
async function family(A, side) {
  const b = A.branch[side], S = b.lives.filter(p => !p.living), G = Math.max(...b.nodes.map(x => x.g)), old = [...S].sort((a, c) => a.life[0] - c.life[0])[0], B = []; if (!old) return null;
  B.push(P(t('This side of the tree holds {n} known ancestors over {g} generations. The earliest, {x}, was born around {y}.', { n: b.all.length, g: G, x: L(old), y: Math.floor(old.life[0]) }), 'open'));
  const names = new Map(); for (const p of S) if (p.surname) names.set(p.surname, (names.get(p.surname) || 0) + 1); const top = [...names].sort((a, c) => c[1] - a[1]).slice(0, 12).map(x => x[0]); if (top.length > 2) { B.push(H(t('The names'))); B.push(P(t('The most frequent names are {x}.', { x: list(top) }))); }
  const T = new Map(); for (const p of S) for (const c of new Set((p.trail || []).map(e => A.towns.get(A.places[e[1]].town)[0]))) T.set(c, (T.get(c) || 0) + 1); const P8 = [...T].sort((a, c) => c[1] - a[1]).slice(0, 8);
  if (P8.length) { B.push(H(t('The places'))); B.push(await map(A, P8.map(x => x[0]), { side }, '')); B.push(P(t('Most of them lived in {x}.', { x: list(P8.slice(0, 5).map(x => Lp(A.places[x[0]]))) }))); }
  const W = new Map(); for (const p of S) for (const k of p.trades || []) W.set(k, (W.get(k) || 0) + 1); const K = [...W].sort((a, c) => c[1] - a[1]).slice(0, 4); if (K.length) { B.push(H(t('The work'))); for (const [k, n] of K) B.push(P(`[[t:${k}|${t(TRADE[k][0])}]] (${n}). ${t(TRADE[k][1])}`)); }
  const ages = S.filter(p => p.age != null), eldest = [...ages].sort((a, c) => c.age - a.age).slice(0, 5); if (eldest.length > 2) { B.push(H(t('The longest lives'))); B.push(`<ol class="fil">${eldest.map(p => `<li><span>${rich(L(p))}</span><small>${esc(t('{n} years', { n: p.age }))}</small></li>`).join('')}</ol>`); }
  const deep = b.nodes.filter(x => x.p === old)[0], line = A.path(old, side); if (line.length > 3) { B.push(H(t('The longest line'))); B.push(lineage(line)); }
  B.push(sources([t('The family tree')])); return { title: t('The {x} family', { x: A.family(side) }), sub: `${Math.floor(old.life[0])} – ${Math.floor(Math.max(...S.filter(p => p.death?.date).map(p => p.life[1]), old.life[1]))}`, paper: ['leaves', side === 'A' ? 'garnet' : 'blue'], side, html: B };
}
/* ——— those who went furthest ——— */
export const travellers = (A, side) => A.house[side].filter(p => p.trail?.length > 1).map(p => { const w = towns(A, p); let d = 0; for (let i = 1; i < w.length; i++) d += distance(A.places[w[i - 1][1]], A.places[w[i][1]]); return { p, w, d }; }).filter(x => x.d > 60).sort((a, b) => b.d - a.d).slice(0, 10);
async function journeys(A, side) {
  const T = travellers(A, side); if (!T.length) return null; const B = [P(t('Most people married within a few miles of their birthplace. These are the ones who went furthest, as far as the records tell. The distances are measured in a straight line.'), 'open')];
  for (const { p, w, d } of T) { B.push(H(safe(shortName(p)))); B.push(P(`${L(p)}, ${years(p)}. ${t('{n} km, from {a} to {b}.', { n: Math.round(d), a: Lp(A.places[w[0][1]]), b: Lp(A.places[w.at(-1)[1]]) })}`)); B.push(await map(A, w.map(x => x[1]), { side, route: true }, w.map(x => `${safe(A.places[x[1]].name)}, ${Math.floor(x[0])}`).join(' · ') + '.')); if (p.occupation) B.push(P(dot(safe(cut(p.occupation))))); }
  B.push(sources([t('Births, marriages, homes and deaths recorded in the family tree')])); return { title: t('The travellers'), sub: t('The {x} side', { x: A.family(side) }), paper: ['suns', 'ochre'], side, html: B };
}
export const pictures = (A, side, photo) => { const s = new Set(); const o = []; for (const p of A.house[side]) for (const k of p.media || []) if (!s.has(k) && (A.media[k].kind === 'photo') === photo && A.media[k].pages[0].ext !== 'pdf') { s.add(k); o.push([p, k]); } return o.sort((a, b) => (A.media[a[1]].year || a[0].life[0] + 30) - (A.media[b[1]].year || b[0].life[0] + 30)); };
function album(A, side, photo) { const l = pictures(A, side, photo); if (!l.length) return null; const B = [P(photo ? t('The faces, in the order in which they stood before the camera. Touch a picture to look closely, a name to read a life.') : t('The records themselves, oldest first. Touch one to read it.'), 'open')]; for (const [p, k] of l) { const m = A.media[k]; B.push(doc(A, k, `${m.people.map(A.get).filter(Boolean).map(L).join(', ')}${m.year ? ', ' + m.year : ''}. ${safe(m.title || '')}`)); } return { title: photo ? t('The album') : t('The records'), sub: t('The {x} side', { x: A.family(side) }), paper: photo ? ['ovals', 'plum'] : ['veins', 'ink'], side, html: B, plates: photo }; }

export async function compose(id, side) {
  const A = atlas(), rest = id.slice(1); let b = null;
  if (id === 'family') b = await family(A, side); else if (id === 'journeys') b = await journeys(A, side); else if (id === 'album') b = album(A, side, true); else if (id === 'records') b = album(A, side, false);
  else if (id[0] === 'p') { const p = A.get(rest); if (p?.life && !p.living) b = await life(A, p, A.on(p, side) ? side : A.sideOf(p)); } else if (id[0] === 'l') b = await place(A, rest, side); else if (id[0] === 't') b = await trade(A, rest, side);
  if (!b) return null; b.html = b.html.filter(Boolean).flatMap(h => { const m = /^(<h2>.*?<\/h2>)(.+)$/s.exec(h); return m ? [m[1], m[2]] : [h]; }); return b;
}
/* the shelf */
const rich_ = p => (p.media?.length || 0) * 2 + (p.events?.length || 0) + (p.occupation ? 2 : 0) + (p.trail?.length || 0) + (p.notes?.join('').length > 200 ? 3 : 0) + (p.bio ? 4 : 0) + (p.life?.[2] ? 1 : 0);
export function shelf(A, side) {
  const o = [{ id: 'family', title: t('The {x} family', { x: A.family(side) }), paper: ['leaves', side === 'A' ? 'garnet' : 'blue'] }]; if (!A.branch[side].lives.length) return [];
  if (pictures(A, side, true).length) o.push({ id: 'album', title: t('The album'), paper: ['ovals', 'plum'] }); if (pictures(A, side, false).length) o.push({ id: 'records', title: t('The records'), paper: ['veins', 'ink'] }); if (travellers(A, side).length) o.push({ id: 'journeys', title: t('The travellers'), paper: ['suns', 'ochre'] });
  const T = new Map(), L_ = new Map(); for (const p of A.house[side]) { for (const k of p.trades || []) T.set(k, (T.get(k) || 0) + 1); for (const c of new Set((p.trail || []).map(e => A.places[e[1]].town))) L_.set(c, (L_.get(c) || 0) + 1); }
  for (const [c, n] of [...L_].sort((a, b) => b[1] - a[1]).slice(0, 5)) if (n > 3) { const l = A.places[A.towns.get(c)[0]]; o.push({ id: 'l' + c, title: l.name, paper: paperOfPlace(l) }); }
  for (const [k, n] of [...T].sort((a, b) => b[1] - a[1]).slice(0, 4)) if (n > 3) o.push({ id: 't' + k, title: t(TRADE[k][0]), paper: [BY_TRADE[k], 'sienna'] });
  for (const p of [...A.branch[side].lives].filter(p => !p.living && p.trail?.length).sort((a, b) => rich_(b) - rich_(a)).slice(0, 7)) o.push({ id: 'p' + p.id, title: shortName(p), paper: paperOf(p) }); return o;
}
export const random = (A, side) => { const c = A.house[side].filter(p => p.trail?.length && rich_(p) > 4), l = c.length ? c : A.house[side].filter(p => p.trail?.length); return l.length ? 'p' + l[Math.floor(Math.random() * l.length)].id : null; };
export { INK };
