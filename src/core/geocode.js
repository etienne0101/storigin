/* From place names to points on a map.  Only place names ever leave the machine: never a person, never a date.
   1. coordinates already in the file                       4. the world: Open-Meteo / GeoNames
   2. what you corrected by hand                            5. last resort: Nominatim (OpenStreetMap), one per second
   3. France: the whole list of communes is downloaded once and searched here
   An answer that does not agree with the rest of the label is marked unsure and shown for review. */
import { parsePlace } from './places.js';
import { norm, similar, pool, km } from './text.js';

const FRENCH = ['FR', 'RE', 'GP', 'MQ', 'GF', 'YT'];
const town = s => norm(s).replace(/\b(saint|sainte|st|ste)\b/g, m => m.startsWith('sainte') || m === 'ste' ? 'ste' : 'st').replace(/\b(sur|sous|les|lez|le|la|l|en|de|du|des|d|a|aux?)\b/g, ' ').replace(/ +/g, ' ').trim() || norm(s);

async function frenchIndex(net) {
  const F = 'https://geo.api.gouv.fr/', slim = l => l.filter(c => c.centre).map(c => [c.nom, c.code, +c.centre.coordinates[0].toFixed(4), +c.centre.coordinates[1].toFixed(4), c.population || 0]);
  const [now, old] = await Promise.all([net.get(F + 'communes?fields=nom,code,centre,population&format=json', { key: 'fr-communes', pick: slim }), net.get(F + 'communes_associees_deleguees?fields=nom,code,centre&format=json', { key: 'fr-communes-old', pick: slim }).catch(() => [])]);
  const byCode = new Map(), byName = new Map();
  for (const c of [...old, ...now]) { byCode.set(c[1], c); const k = town(c[0]); (byName.get(k) || byName.set(k, []).get(k)).push(c); }
  return { byCode, byName };
}
function inFrance(ix, p) {
  const point = (c, sure) => ({ name: c[0], code: c[1], country: 'FR', lon: c[2], lat: c[3], sure });
  const want = town(p.name), dept = c => /^97/.test(c) ? c.slice(0, 3) : c.slice(0, 2);
  const all = [p.name, p.hamlet, ...p.admin].filter(Boolean).map(town);
  if (p.code) {
    const c = ix.byCode.get(p.code);
    /* the number is an INSEE code when the names agree, otherwise a postcode */
    if (c) { const k = town(c[0]), hit = all.findIndex(a => a === k || similar(a, k) > .62 || (a.length > 3 && (k.includes(a) || a.includes(k)))); if (hit >= 0) return point(c, true); }
  }
  const d = p.code ? dept(p.code) : p.dept || null, same = (ix.byName.get(want) || []).filter(c => !d || dept(c[1]) === d.replace(/^(\d)$/, '0$1'));
  const uniq = [...new Map(same.map(c => [c[1], c])).values()];
  if (uniq.length === 1) return point(uniq[0], true);
  if (uniq.length > 1) { uniq.sort((a, b) => b[4] - a[4]); return point(uniq[0], uniq[0][4] > 20 * (uniq[1][4] || 1)); }
  if (d) { // spelling variants inside the department
    let best = null, s0 = .74; for (const [k, l] of ix.byName) for (const c of l) if (dept(c[1]) === d) { const s = similar(k, want); if (s > s0) { s0 = s; best = c; } } if (best) return point(best, s0 > .88);
    if (p.code && ix.byCode.get(p.code)) return point(ix.byCode.get(p.code), false);
  }
  if (/^paris\b/i.test(p.name)) return point(ix.byCode.get('75056') || ['Paris', '75056', 2.3522, 48.8566], true);
  if (/^lyon\b/i.test(p.name)) return point(ix.byCode.get('69123'), true); if (/^marseille\b/i.test(p.name)) return point(ix.byCode.get('13055'), true);
  return null;
}
async function inWorld(net, p) {
  const u = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(p.name)}&count=20&language=en&format=json`;
  const list = await net.get(u, { pick: r => (r.results || []).map(x => [x.name, x.country_code, +x.latitude.toFixed(4), +x.longitude.toFixed(4), x.population || 0, x.admin1 || '', x.admin2 || '', x.admin3 || '', x.id, x.feature_code || '']) });
  const want = norm(p.name), admin = p.admin.map(norm).filter(Boolean); let best = null;
  for (const [name, cc, lat, lon, pop, a1, a2, a3, id, fc] of list) {
    if (!/^PPL|^ADM/.test(fc) && fc !== '') continue; if (p.country && cc !== p.country) continue;
    const A = [a1, a2, a3].map(norm).filter(Boolean), hit = admin.filter(a => A.some(b => a === b || (a.length > 3 && (b.includes(a) || a.includes(b))) || similar(a, b) > .7)).length;
    let s = similar(norm(name), want) * 3 + hit * 2.2 + Math.log10(pop + 10) * .22; if (admin.length && !hit) s -= 1.4;
    if (!best || s > best.s) best = { s, hit, name, cc, lat, lon, pop, a1, id };
  }
  if (!best) return null;
  const alone = list.filter(x => norm(x[0]) === want && (!p.country || x[1] === p.country)).length < 2;
  return { name: best.name, country: best.cc, region: best.a1, lat: best.lat, lon: best.lon, geonames: best.id, sure: best.hit > 0 || (!!p.country && (alone || best.pop > 50000)) || best.pop > 400000 };
}
async function lastResort(net, p) {
  const q = [p.name, ...p.admin, p.country].filter(Boolean).join(', '), r = await net.get('https://nominatim.openstreetmap.org/search?format=jsonv2&limit=1&accept-language=en&q=' + encodeURIComponent(q), { pick: l => l[0] ? { name: l[0].name, lat: +(+l[0].lat).toFixed(4), lon: +(+l[0].lon).toFixed(4), t: l[0].addresstype } : null });
  return r && !/^(country|state|continent|region|ocean|sea)$/.test(r.t) ? { name: r.name || p.name, country: p.country, lat: r.lat, lon: r.lon, sure: false } : null;
}
async function hamletIn(net, h, t) {
  if (!t.code || !/^\d|^2[AB]/.test(t.code)) return null;
  const r = await net.get(`https://data.geopf.fr/geocodage/search?limit=3&citycode=${t.code}&q=${encodeURIComponent(h)}`, { pick: j => (j.features || []).map(f => [f.properties.type, f.properties.name || f.properties.label, f.properties.score || 0, ...f.geometry.coordinates]) }).catch(() => []);
  const f = r.find(x => x[0] === 'locality' && similar(norm(x[1]), norm(h)) > .6); return f && km({ lat: t.lat, lon: t.lon }, { lat: f[4], lon: f[3] }) < 15 ? { hlat: +f[4].toFixed(4), hlon: +f[3].toFixed(4) } : null;
}

/* labels: Map label → { lat?, lon?, form?, n }  ·  fixes: label → { name, lat, lon, country? }  →  label → place | null */
export async function geocode(labels, { net, fixes = {}, progress = () => { } }) {
  const out = {}, todo = [], failed = []; let ix = null, done = 0;
  const parsed = [...labels].map(([label, hint]) => [label, hint, parsePlace(label, hint.form)]);
  if (parsed.some(([l, h, p]) => p && !fixes[l] && h.lat == null && (!p.country || FRENCH.includes(p.country)))) ix = await frenchIndex(net).catch(() => null);
  await pool(parsed, 5, async ([label, hint, p]) => {
    progress(++done, parsed.length);
    if (fixes[label]) { const f = fixes[label]; out[label] = { name: f.name || p?.name || label, country: f.country || p?.country || null, region: p?.admin[0] || null, lat: f.lat, lon: f.lon, code: f.code || null, sure: true, by: 'you' }; return; }
    if (!p) { out[label] = null; return; }
    let r = null; const base = { name: p.name, country: p.country, region: p.admin[0] || null };
    if (hint.lat != null) r = { ...base, lat: hint.lat, lon: hint.lon, sure: true, by: 'file' };
    if (p.vague && !r) { out[label] = null; return; }
    const french = FRENCH.includes(p.country);
    try {
      if (ix && (french || !p.country)) { const f = inFrance(ix, p); if (f && r) { r.code = f.code; } else if (french) r = f; else if (f?.sure && !r) r = { ...f, sure: false, maybe: true }; }
      if (!r || r.maybe) { const w = await inWorld(net, p); if (w && (!r || w.sure)) r = w; }
      if (!r) todo.push([label, p]);
      if (r && p.hamlet && r.code) Object.assign(r, await hamletIn(net, p.hamlet, r));
    } catch (e) { failed.push(label); if (!r) { out[label] = null; return; } }
    if (r) { delete r.maybe; r.region ||= base.region; if (p.hamlet && norm(p.hamlet) !== norm(r.name)) r.hamlet = p.hamlet; }
    out[label] = r;
  });
  /* the most used first: the budget of the last resort is limited out of courtesy */
  todo.sort((a, b) => (labels.get(b[0]).n || 0) - (labels.get(a[0]).n || 0));
  for (const [label, p] of todo.slice(0, 90)) { try { out[label] = await lastResort(net, p); } catch { break; } }
  return { places: out, unplaced: Object.keys(out).filter(l => !out[l]), unsure: Object.keys(out).filter(l => out[l] && !out[l].sure), failed };
}
