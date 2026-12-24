/* What the world knows about the places and days of the tree.
   Requests carry place identifiers, coordinates and bare dates. Never a name, never a family link. */
import { iso, isFullDay } from './dates.js';
import { norm, words, similar, chunks, pool, km } from './text.js';

const Q = u => u.split('/').pop();
const sparql = (net, q, pick) => net.get('https://query.wikidata.org/sparql?format=json&query=' + encodeURIComponent(q.replace(/\s+/g, ' ')), { pick: r => pick(r.results.bindings.map(b => Object.fromEntries(Object.entries(b).map(([k, v]) => [k, v.value])))), timeout: 60000 });
export const fileName = u => u && decodeURIComponent(Q(u)).replace(/_/g, ' ');
export const picture = (file, width = 960) => `https://commons.wikimedia.org/wiki/Special:FilePath/${encodeURIComponent(file)}?width=${width}`;
const LOCAL = { FR: 'fr', BE: 'fr', CH: 'de', DE: 'de', AT: 'de', IT: 'it', ES: 'es', MX: 'es', AR: 'es', PT: 'pt', BR: 'pt', NL: 'nl', PL: 'pl', SE: 'sv', NO: 'no', DK: 'da', FI: 'fi', CZ: 'cs', HU: 'hu', RU: 'ru', UA: 'uk' };

/* ——— places: Wikidata item, picture, arms, encyclopaedia introduction ——— */
export async function placeInfo(net, places, { lang = 'en', progress = () => { } } = {}) {
  const info = {}, towns = new Map(); places.forEach(p => { if (!towns.has(p.town)) towns.set(p.town, p); });
  const fr = [...towns.values()].filter(p => p.code), geo = [...towns.values()].filter(p => !p.code && p.geonames), langs = [...new Set([lang, 'en', 'fr', ...[...towns.values()].map(p => LOCAL[p.country]).filter(Boolean)])];
  const ask = async (list, prop, key) => {
    for (const part of chunks(list, 80)) {
      const rows = await sparql(net, `SELECT ?k ?i ?img ?arms ?a WHERE { VALUES ?k { ${part.map(p => `"${key(p)}"`).join(' ')} } ?i wdt:${prop} ?k . OPTIONAL { ?i wdt:P18 ?img } OPTIONAL { ?i wdt:P94 ?arms } OPTIONAL { ?a schema:about ?i ; schema:isPartOf ?w . VALUES ?w { ${langs.map(l => `<https://${l}.wikipedia.org/>`).join(' ')} } } }`, r => r);
      const by = new Map(part.map(p => [String(key(p)), p.town]));
      for (const r of rows) { const o = info[by.get(r.k)] ||= { q: Q(r.i), wiki: {} }; if (r.img && !o.image) o.image = fileName(r.img); if (r.arms && !o.arms) o.arms = fileName(r.arms); if (r.a) { const m = /\/\/(\w+)\.wikipedia\.org\/wiki\/(.+)$/.exec(r.a); if (m) o.wiki[m[1]] ||= decodeURIComponent(m[2]).replace(/_/g, ' '); } }
      progress(Object.keys(info).length, towns.size);
    }
  };
  await ask(fr, 'P374', p => p.code); await ask(geo, 'P1566', p => p.geonames);
  /* the introduction, in the reader's language first, otherwise in the language of the country */
  const want = {}; for (const [t, o] of Object.entries(info)) { const l = [lang, LOCAL[towns.get(t).country], 'en', 'fr', ...Object.keys(o.wiki)].find(l => o.wiki[l]); if (l) (want[l] ||= []).push([t, o.wiki[l]]); }
  let n = 0; const total = Object.values(want).flat().length;
  for (const [l, list] of Object.entries(want)) for (const part of chunks(list, 20)) {
    const got = await extracts(net, l, part.map(x => x[1])).catch(() => ({}));
    for (const [t, title] of part) if (got[title]) { info[t].text = got[title]; info[t].lang = l; } progress(n += part.length, total);
  }
  await credits(net, Object.values(info)).catch(() => { });
  return info;
}
export async function extracts(net, lang, titles, sentences = 5) {
  return net.get(`https://${lang}.wikipedia.org/w/api.php?action=query&prop=extracts&exintro=1&explaintext=1&exsentences=${sentences}&exlimit=20&redirects=1&format=json&formatversion=2&origin=*&titles=${encodeURIComponent(titles.join('|'))}`, {
    pick: r => { const q = r.query || {}, back = {}; for (const x of [...(q.normalized || []), ...(q.redirects || [])]) back[x.to] = back[x.from] || x.from; const o = {}; for (const p of q.pages || []) if (p.extract) { const t = p.extract.replace(/\s*\([^()]*(\/|\[|ⓘ|prono|Écouter|listen)[^()]*\)/g, '').replace(/\s+/g, ' ').trim(); o[p.title] = t; if (back[p.title]) o[back[p.title]] = t; } return o; }
  });
}
/* authors and licences of the pictures shown: an obligation, not an ornament */
export async function credits(net, items) {
  const names = [...new Set(items.flatMap(o => [o.image]).filter(Boolean))], C = {};
  for (const part of chunks(names, 40)) Object.assign(C, await net.get('https://commons.wikimedia.org/w/api.php?action=query&prop=imageinfo&iiprop=extmetadata|size&iiextmetadatafilter=Artist|LicenseShortName&format=json&formatversion=2&origin=*&titles=' + encodeURIComponent(part.map(n => 'File:' + n).join('|')), { pick: r => Object.fromEntries((r.query?.pages || []).filter(p => p.imageinfo).map(p => { const m = p.imageinfo[0].extmetadata || {}, t = v => (v?.value || '').replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim().slice(0, 90); return [p.title.slice(5), [t(m.Artist), t(m.LicenseShortName)].filter(Boolean).join(', ')]; })) }));
  for (const o of items) if (o.image && C[o.image]) o.credit = C[o.image];
}

/* ——— famous people born in the same towns ——— */
export async function notables(net, atlas, info, { lang = 'en', max = 45, progress = () => { } } = {}) {
  const weight = {}; for (const p of atlas.people) for (const t of new Set((p.trail || []).map(x => atlas.places[x[1]].town))) weight[t] = (weight[t] || 0) + (p.sosa ? 3 : 1);
  const towns = Object.keys(info).filter(t => info[t].q && weight[t]).sort((a, b) => weight[b] - weight[a]).slice(0, max), out = []; let n = 0;
  await pool(towns, 2, async t => {
    const rows = await sparql(net, `SELECT ?h ?hLabel ?hDescription ?b ?d ?n ?img WHERE { { SELECT ?h (MAX(?s) AS ?n) (MIN(?b0) AS ?b) (MAX(?d0) AS ?d) (SAMPLE(?i) AS ?img) WHERE { ?h wdt:P19 wd:${info[t].q} ; wikibase:sitelinks ?s ; wdt:P569 ?b0 ; wdt:P570 ?d0 . FILTER(?s > 7) OPTIONAL { ?h wdt:P18 ?i } } GROUP BY ?h ORDER BY DESC(?n) LIMIT 8 } SERVICE wikibase:label { bd:serviceParam wikibase:language "${lang},en,fr,mul" } } ORDER BY DESC(?n)`, r => r).catch(() => []);
    for (const r of rows) if (!/^Q\d+$/.test(r.hLabel)) out.push({ q: Q(r.h), name: r.hLabel, about: r.hDescription || '', born: +r.b.slice(0, r.b.indexOf('-', 1)), died: +r.d.slice(0, r.d.indexOf('-', 1)), fame: +r.n, image: fileName(r.img), town: t });
    progress(++n, towns.length);
  });
  await credits(net, out).catch(() => { });
  return out.filter(x => Number.isFinite(x.born)).sort((a, b) => b.fame - a.fame);
}

/* ——— members of the tree who have a Wikidata entry: both full dates must be equal, then the names are compared here ——— */
export async function findMatches(net, atlas, { lang = 'en', now = new Date().getFullYear(), progress = () => { } } = {}) {
  const by = new Map(); for (const p of atlas.people) { const b = iso(p.birth?.date), d = iso(p.death?.date); if (b && d && p.birth.kind === 'birth' && p.death.date.a[0] < now - 30) (by.get(b + ' ' + d) || by.set(b + ' ' + d, []).get(b + ' ' + d)).push(p); }
  const out = {}; let n = 0;
  for (const part of chunks([...by.keys()], 45)) {
    const rows = await sparql(net, `SELECT ?h ?hLabel ?hDescription ?b ?d ?img ?a WHERE { VALUES (?b ?d) { ${part.map(k => '(' + k.split(' ').map(x => `"${x}T00:00:00Z"^^xsd:dateTime`).join(' ') + ')').join(' ')} } ?h wdt:P569 ?b ; wdt:P570 ?d ; wdt:P31 wd:Q5 . OPTIONAL { ?h wdt:P18 ?img } OPTIONAL { ?a schema:about ?h ; schema:isPartOf <https://${lang}.wikipedia.org/> } SERVICE wikibase:label { bd:serviceParam wikibase:language "${lang},en,fr,mul" } }`, r => r);
    for (const r of rows) for (const p of by.get(r.b.slice(0, 10) + ' ' + r.d.slice(0, 10)) || []) {
      const w = words(r.hLabel), s = words(p.surname).filter(x => x.length > 2), g = words(p.given);
      if (s.some(x => w.some(y => similar(x, y) > .75)) || (g.length && g.filter(x => w.includes(x)).length >= Math.min(2, g.length) && w.length < 3)) out[p.id] ||= { q: Q(r.h), name: r.hLabel, about: r.hDescription || '', image: fileName(r.img), url: r.a || 'https://www.wikidata.org/wiki/' + Q(r.h) };
    }
    progress(n += part.length, by.size);
  }
  await credits(net, Object.values(out)).catch(() => { });
  return out;
}

/* ——— the weather on the day of a birth ———
     station  read that day by an instrument nearby (Météo-France before 1950, GHCN-Daily elsewhere)
     model    ERA5 reanalysis, since 1940
     season   the season's temperature, reconstructed for Europe since 1500, against the 20th-century average */
const seasonOf = m => m === 12 || m < 3 ? 0 : m < 6 ? 1 : m < 9 ? 2 : 3;
export function seasonReader(meta, bin) {
  const cells = new Map(meta.land.map((c, i) => [c, i])), N = meta.land.length, memo = {};
  const cell = (lat, lon) => { const k = lat.toFixed(1) + lon.toFixed(1); if (k in memo) return memo[k]; const r0 = Math.floor((meta.north - lat) / meta.step), c0 = Math.floor((lon - meta.west) / meta.step); let best = null, d0 = 1.6; for (let r = r0 - 1; r <= r0 + 1; r++) for (let c = c0 - 1; c <= c0 + 1; c++) { const i = c >= 0 && c < meta.cols ? cells.get(r * meta.cols + c) : undefined; if (i === undefined) continue; const d = Math.hypot(r + .5 - (meta.north - lat) / meta.step, c + .5 - (lon - meta.west) / meta.step); if (d < d0) { d0 = d; best = i; } } return (memo[k] = best); };
  const at = (y, s, i) => bin[((y - meta.from) * 4 + s) * N + i] / meta.scale;
  return { at: (lat, lon, y, m) => { const s = seasonOf(m), yy = m === 12 ? y + 1 : y; if (yy < meta.from || yy > meta.to) return null; const i = cell(lat, lon); return i == null ? null : { season: meta.seasons[s], anomaly: +at(yy, s, i).toFixed(1), mean: meta.mean[s][i] }; }, cell, year: (y, s, i) => at(y, s, i), from: meta.from, to: meta.to };
}
const F = v => v == null || v === '' || Number.isNaN(+v) ? null : +v;
async function meteoFrance(net, dept, days) {
  const key = 'mf:' + dept + ':' + [...days].sort().join(), had = await net.cache?.get(key); if (had !== undefined) return had;
  const buf = await net.request(`https://meteofrance.s3.sbg.io.cloud.ovh.net/data/synchro_ftp/BASE/QUOT/Q_${dept}_avant-1949_RR-T-Vent.csv.gz`, { as: 'buffer', timeout: 90000 });
  const reader = new Blob([buf]).stream().pipeThrough(new DecompressionStream('gzip')).pipeThrough(new TextDecoderStream()).getReader(), out = {}; let rest = '';
  const line = l => { const c = l.split(';', 21); if (!days.has(c[5])) return; const rr = c[7] === '2' ? null : F(c[6]), tn = c[9] === '2' ? null : F(c[8]), tx = c[13] === '2' ? null : F(c[12]); if ((tn == null && tx == null && rr == null) || (tn != null && tx != null && tn > tx)) return; (out[c[5]] ||= []).push([c[1], +c[2], +c[3], tn, tx, rr]); };
  for (; ;) { const { done, value } = await reader.read(); if (done) break; const L = (rest + value).split('\n'); rest = L.pop(); for (const l of L) line(l); } if (rest) line(rest);
  await net.cache?.set(key, out); return out;
}
const title = s => s.toLowerCase().replace(/(^|[\s\-/(’'])(\p{L})/gu, (m, a, b) => a + b.toUpperCase());
export async function weather(net, atlas, { seasons = null, stations = [], max = 900, progress = () => { } } = {}) {
  const out = {}, L = atlas.places;
  const births = atlas.people.filter(p => !p.living && p.birth?.place != null && p.birth.date && !p.birth.date.q && p.birth.date.a[1] && p.birth.date.a[0] >= 1500).sort((a, b) => !!b.sosa - !!a.sosa || (a.sosa || 0) - (b.sosa || 0)).slice(0, max);
  for (const p of births) { const [y, m] = p.birth.date.a, l = L[p.birth.place], s = seasons?.at(l.lat, l.lon, y, m); if (s) out[p.id] = { kind: 'season', ...s }; }
  const day = p => p.birth.date.a.map((x, i) => String(x).padStart(i ? 2 : 4, '0')).join('-'), full = births.filter(p => isFullDay(p.birth.date)); let n = 0;
  const step = () => progress(++n, full.length), put = (p, w) => (out[p.id] = { ...(out[p.id] ? { season: out[p.id].season, anomaly: out[p.id].anomaly } : {}), ...w });
  const dep = p => { const l = L[p.birth.place]; return l.code && !/^97/.test(l.code) ? l.code.slice(0, 2).replace(/2[AB]/, '20') : null; };
  /* France before 1950: one file per department */
  const D = {}; for (const p of full) { const y = p.birth.date.a[0], d = dep(p); if (d && y >= 1850 && y < 1950) (D[d] ||= []).push(p); }
  const seen = new Set();
  await pool(Object.entries(D).sort((a, b) => b[1].length - a[1].length).slice(0, 30), 2, async ([d, list]) => {
    const T = await meteoFrance(net, d, new Set(list.map(p => day(p).replace(/-/g, '')))).catch(() => ({}));
    for (const p of list) { const l = L[p.birth.place], c = (T[day(p).replace(/-/g, '')] || []).map(s => [km(l, { lat: s[1], lon: s[2] }), s]).filter(x => x[0] < 45).sort((a, b) => ((a[1][3] == null) * 60 + a[0]) - ((b[1][3] == null) * 60 + b[0]))[0]; if (c) { const [k, s] = c; seen.add(p.id); step(); put(p, { kind: 'station', station: title(s[0]), km: Math.round(k), min: s[3], max: s[4], rain: s[5], from: 'mf' }); } }
  });
  await pool(full.filter(p => !seen.has(p.id)), 5, async p => {
    const [y] = p.birth.date.a, l = L[p.birth.place], d = day(p);
    try {
      if (y >= 1940) { const r = await net.get(`https://archive-api.open-meteo.com/v1/archive?latitude=${l.lat.toFixed(2)}&longitude=${l.lon.toFixed(2)}&start_date=${d}&end_date=${d}&daily=temperature_2m_max,temperature_2m_min,precipitation_sum,snowfall_sum&timezone=auto`, { pick: r => [r.daily.temperature_2m_min[0], r.daily.temperature_2m_max[0], r.daily.precipitation_sum[0], r.daily.snowfall_sum[0]] }); if (r[1] != null) put(p, { kind: 'model', min: r[0], max: r[1], rain: r[2], snow: r[3], from: 'era5' }); }
      else {
        const near = stations.filter(s => s[3] <= y && s[4] >= y && Math.abs(s[1] - l.lat) < .6 && Math.abs(s[2] - l.lon) < .9).map(s => [km(l, { lat: s[1], lon: s[2] }), s]).filter(x => x[0] < 55).sort((a, b) => a[0] - b[0]).slice(0, 2);
        for (const [k, s] of near) { const r = await net.get(`https://www.ncei.noaa.gov/access/services/data/v1?dataset=daily-summaries&stations=${s[0]}&startDate=${d}&endDate=${d}&format=json&units=metric`, { pick: a => a[0] ? [F(a[0].TMIN), F(a[0].TMAX), F(a[0].PRCP), F(a[0].SNOW)] : null }); if (r && (r[0] != null || r[1] != null)) { put(p, { kind: 'station', station: s[5], km: Math.round(k), min: r[0], max: r[1], rain: r[2], snow: r[3] == null ? null : r[3] / 10, from: 'ghcn' }); break; } }
      }
    } catch { } step();
  });
  for (const w of Object.values(out)) for (const k in w) if (w[k] == null) delete w[k];
  return out;
}
/* five centuries of winters and summers where the family lived: each village counts as many times as it saw births */
export function climate(atlas, seasons) {
  if (!seasons) return null; const out = {};
  for (const side of ['A', 'B']) {
    const w = new Map(); for (const p of atlas.people) if (p.sosa && p.sides?.includes(side) && p.birth?.place != null) { const l = atlas.places[p.birth.place], c = seasons.cell(l.lat, l.lon); if (c != null) w.set(c, (w.get(c) || 0) + 1); }
    if (!w.size) continue; const t = [...w.values()].reduce((a, b) => a + b, 0);
    out[side] = { from: seasons.from, winter: [], summer: [] }; for (let y = seasons.from; y <= seasons.to; y++) for (const [k, s] of [['winter', 0], ['summer', 2]]) out[side][k].push(+([...w].reduce((a, [c, n]) => a + seasons.year(y, s, c) * n, 0) / t).toFixed(1));
  }
  return Object.keys(out).length ? out : null;
}
