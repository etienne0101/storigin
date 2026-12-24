/* Ties each file of an export to its people.  Four kinds of evidence, strongest first:
   user     you said so
   time     Geneanet: the entry's clock in the archive equals the ?t= stamp of the address written in the GEDCOM
   path     the file name, or the deposit number, written in the GEDCOM
   name     surname + given name + year + kind of record, read in the file name; accepted only above a threshold
   What stays unmatched is listed with the best guesses, never attached silently. */
import { norm, words, similar } from './text.js';
import { value } from './dates.js';

export const IMAGE = /\.(jpe?g|png|webp|gif|bmp|tiff?|avif|heic)$/i, DOC = /\.pdf$/i;
export const isMedia = n => IMAGE.test(n) || DOC.test(n);
const base = p => p.split(/[\\/]/).pop();
const safe = s => { try { return decodeURIComponent(s); } catch { return s; } };

/* wall clock in Paris → epoch seconds, daylight saving included */
const PARIS = new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Paris', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric', second: 'numeric', hourCycle: 'h23' });
export function parisEpoch([Y, M, D, h, m, s]) {
  const want = Date.UTC(Y, M - 1, D, h, m, s) / 1000; let t = want - 3600;
  for (let k = 0; k < 2; k++) { const p = Object.fromEntries(PARIS.formatToParts(new Date(t * 1000)).map(x => [x.type, +x.value])); t += want - Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, p.second) / 1000; }
  return t;
}

const KIND = [
  ['military', /matric|milit|combattant|conge def|services|legion|croix de|soldat|deport|mort pour|mplf|mpf\b|armee|prisonnier|resistan|poilu|medaille|army|draft|enlist|regiment|war rec|service rec|pension|kriegs|wehr|stammrolle/],
  ['marriage', /mariage|marriage|contrat|\bbans\b|banns|divorce|heirat|trauung|hochzeit|matrimon|huwelijk|casamento|wedding cert/],
  ['birth', /naiss|bapt|accouch|birth|christen|geburt|tauf|nacimiento|nascita|geboorte|doop/],
  ['death', /deces|\bdc\b|inhum|sepult|avis de|faire.?part|death|burial|obit|sterb|\btod\b|defunc|morte\b|overlijd/],
  ['grave', /tombe|grave|headstone|cemeter|cimetiere|grab|friedhof/],
  ['census', /recens|denombr|census|volksz|\bcenso\b/],
  ['work', /mineur|plm|dossier|carriere|scolaire|ecole|\bprix\b|school|diplom|apprent|employ/],
  ['justice', /condamn|ecrou|bagne|tribunal|prison|court|trial/],
  ['will', /testament|succession|notari|notaire|\bwill\b|probate|partage/],
  ['arms', /armoirie|blason|coat of arms|wappen|heraldi/],
  ['photo', /photo|portrait|\bimg|\bdsc|carte postale|postcard|\bcp\b|famille|family|classe|noces|picture|foto|bild/],
];
export const kindOf = t => { const n = norm(t); return KIND.find(([, r]) => r.test(n))?.[0] || null; };
export const isDocument = k => !!k && !['photo', 'arms', 'grave'].includes(k);
const yearsIn = s => [...(s || '').matchAll(/(?<!\d)(1[2-9]\d\d|20[0-4]\d)(?!\d)/g)].map(m => +m[1]);
const TINY = new Set('de du des la le les ou dit dite et van von der den zu da di y of the acte act record img dsc page scan copie copy'.split(' '));

/* everything the GEDCOM says about media */
export function references(tree) {
  const R = [], add = (m, who, fam, event) => R.push({ ...m, name: norm(safe(base(m.file.split(/[?#]/)[0]))), who, fam, event });
  for (const p of Object.values(tree.people)) { for (const m of p.media) add(m, [p.id]); for (const e of p.events) for (const m of e.media) add(m, [p.id], null, e); }
  for (const f of Object.values(tree.families)) { const who = [f.husband, f.wife].filter(Boolean); for (const m of f.media) add(m, who, f.id); for (const e of f.events) for (const m of e.media) add(m, who, f.id, e); }
  return R;
}

function nameIndex(tree) {
  const T = [];
  for (const p of Object.values(tree.people)) {
    const sur = [...new Set(p.names.flatMap(n => words(n.surname + ' ' + n.nick)))].filter(w => w.length > 2 && !TINY.has(w)), giv = words(p.names[0].given).filter(w => !TINY.has(w)); if (!sur.length) continue;
    const y = t => p.events.filter(e => t.includes(e.type) && e.date).map(e => e.date.a[0]);
    T.push({ id: p.id, sur, giv, birth: y(['birth', 'baptism']), death: y(['death', 'burial']), first: Math.min(...y(['birth', 'baptism']), 9999), unions: p.families.map(f => { const F = tree.families[f], o = F.husband === p.id ? F.wife : F.husband; return { other: o, sur: o ? words(tree.people[o].names[0].surname).filter(w => w.length > 2 && !TINY.has(w)) : [], years: F.events.filter(e => e.date).map(e => e.date.a[0]) }; }) });
  }
  const by = new Map(); for (const t of T) for (const s of t.sur) (by.get(s) || by.set(s, []).get(s)).push(t);
  return { T, by, keys: [...by.keys()] };
}
const near = (a, b) => a === b || (a.length > 4 && b.length > 4 && Math.abs(a.length - b.length) < 3 && similar(a, b) >= .78);
/* the surnames a word may stand for: the same words come back in file after file */
const bearers = (ix, x) => { const m = ix.memo ||= new Map(); if (!m.has(x)) m.set(x, ix.keys.filter(k => near(x, k))); return m.get(x); };
export function guess(ix, title) {
  const w = words(title.replace(/\.\w{3,4}$/, '').replace(/([a-z])([A-Z])/g, '$1 $2')).filter(x => !TINY.has(x)), Y = yearsIn(title), kind = kindOf(title), who = new Set();
  for (const x of w) if (x.length > 2 && !/^\d/.test(x)) for (const k of bearers(ix, x)) for (const t of ix.by.get(k)) who.add(t);
  const out = [];
  for (const t of who) {
    const rest = w.filter(x => !t.sur.some(s => near(x, s))), g = t.giv.filter(z => rest.some(x => near(x, z))); let s = 2 + 1.6 * g.length + (g[0] && g[0] === t.giv[0] ? .6 : 0);
    if (kind === 'marriage') { let ok = false; for (const u of t.unions) { if (u.sur.some(z => w.some(x => near(x, z)))) { ok = true; s += 3; } if (Y.some(y => u.years.includes(y))) { ok = true; s += 3.5; } } if (!ok) { if (!g.length) continue; s -= 2; } }
    else if (kind === 'birth' || kind === 'death') { const D = t[kind], hit = Y.some(y => D.includes(y)); if (Y.length && D.length) s += hit ? 4 : -3; if (!g.length && !hit) continue; }
    else { if (!g.length) continue; if (Y.some(y => t.birth.includes(y))) s += 2.5; if (Y.length && Y.every(y => y < t.first) && t.first < 9999) s -= 5; }
    out.push([+s.toFixed(1), t.id, t]);
  }
  out.sort((a, b) => b[0] - a[0]); return { kind, year: Y[0] || null, list: out };
}

/* files: [{ path, clock?, source? }]  ·  fixes: path-or-hash → { people, title, kind, hidden, place } */
export function matchMedia(tree, files, fixes = {}) {
  const R = references(tree), ix = nameIndex(tree), byTime = new Map(), byName = new Map(), byNumber = new Map(), used = new Set();
  R.forEach((r, i) => {
    const t = /[?&]t=(\d{9,11})\b/.exec(r.file); if (t) (byTime.get(+t[1]) || byTime.set(+t[1], []).get(+t[1])).push(i);
    if (r.name && isMedia(base(safe(r.file.split(/[?#]/)[0])))) (byName.get(r.name) || byName.set(r.name, []).get(r.name)).push(i);
    for (const n of new Set(r.file.split('?')[0].match(/\d{6,}/g) || [])) (byNumber.get(n) || byNumber.set(n, []).get(n)).push(i);
  });
  const surOf = id => ix.T.find(t => t.id === id)?.sur || [];
  return files.map(f => {
    const name = base(f.path), fix = fixes[f.path] || fixes[f.hash], out = { path: f.path, people: [], evidence: null };
    const g = guess(ix, name); out.kind = g.kind; out.year = g.year;
    let hits = [];
    if (f.clock && byTime.size) { const t = parisEpoch(f.clock); for (const d of [0, 1, -1, 2, -2, 3, -3]) if (byTime.has(t + d)) { hits = byTime.get(t + d); out.evidence = 'time'; break; }
      /* several deposits in the same second: the file name decides */
      if (hits.length > 1) { const w = words(name), some = hits.filter(i => R[i].who.some(id => surOf(id).some(s => w.some(x => near(x, s))))); if (some.length) hits = some; } }
    if (!hits.length) { const c = byName.get(norm(name)) || [], path = norm(f.path); const full = c.filter(i => { const r = norm(safe(R[i].file.replace(/^[a-z]+:\/\/[^/]*|^[A-Z]:/i, ''))); return path.endsWith(r) || r.endsWith(path); }); hits = full.length ? full : new Set(c.map(i => R[i].file)).size < 2 ? c : []; if (hits.length) out.evidence = 'path'; }
    if (!hits.length) for (const n of f.path.match(/\d{6,}/g) || []) if (byNumber.has(n) && new Set(byNumber.get(n).map(i => R[i].file)).size === 1) { hits = byNumber.get(n); out.evidence = 'path'; break; }
    if (hits.length) {
      hits.forEach(i => used.add(i)); out.people = [...new Set(hits.flatMap(i => R[i].who))]; const r = R[hits[0]];
      out.title = r.title && norm(r.title) !== norm(name.replace(/\.\w+$/, '')) ? r.title : null; out.note = r.note; out.kind = kindOf(r.title || '') || out.kind || ({ birth: 'birth', baptism: 'birth', marriage: 'marriage', death: 'death', burial: 'death', census: 'census', military: 'military' }[r.event?.type] ?? null); out.year = r.date?.a[0] || yearsIn(r.title)[0] || out.year || (r.event?.date ? r.event.date.a[0] : null); out.main = r.main;
    } else if (g.list.length) {
      const top = g.list[0][0], need = ['birth', 'death', 'marriage'].includes(g.kind) ? 5.5 : 4.2; out.guesses = g.list.slice(0, 4).map(([s, id]) => ({ id, score: s }));
      const best = g.list.filter(x => x[0] >= top - .3);
      if (top >= need && (best.length === 1 || (g.kind === 'marriage' && best.length === 2 && best[0][2].unions.some(u => u.other === best[1][1])))) {
        let who = best.map(x => x[1]);
        if (g.kind === 'marriage' && who.length === 1) { const u = best[0][2].unions.find(u => g.list.some(x => x[1] === u.other && x[0] >= top - 3.3)); if (u) who.push(u.other); }
        out.people = who; out.evidence = 'name';
      }
    }
    if (fix) { if (fix.people) { out.people = fix.people.filter(p => tree.people[p]); out.evidence = 'user'; } for (const k of ['title', 'kind', 'year', 'place', 'hidden']) if (fix[k] !== undefined) out[k] = fix[k]; }
    if (out.evidence) delete out.guesses;
    return out;
  }).concat().map((m, i, all) => { if (i === all.length - 1) all.missing = R.filter((r, k) => !used.has(k)).length; return m; });
}
/* page 1, page 2, (2), recto, verso… belong to one document */
export const pageKey = n => norm(base(n).replace(/\.\w+$/, '').replace(/[\s_-]*(\(\d+\)|\b(p|page|f|folio|vue|seite)\s?\.?\d+(\s?(sur|of|\/)\s?\d+)?|recto|verso|front|back)\s*$/i, '').replace(/-0\d$/, ''));
export function documentsAllowed(tree, who, kind, years, now) { if (!isDocument(kind)) return true; return who.every(i => { const d = tree.people[i].events.filter(e => ['death', 'burial'].includes(e.type)).map(e => value(e.date)).find(x => x != null); return d == null || d < now - years; }); }
