/* The workshop: from the files dropped on the page to the atlas on screen, and back to a zip to publish. */
import { open, build, enrich } from '../../core/pipeline.js';
import { createNet } from '../../core/net.js';
import { writeZip } from '../../core/zip.js';
import { keyOf } from '../../core/edits.js';
import { setAtlas, arrived, atlas } from '../model.svelte.js';
import { setBlobs } from '../lib/media.svelte.js';
import { locale } from '../../i18n/index.svelte.js';
import { imaging } from './imaging.js';
import * as store from './store.js';

export const workshop = $state({ on: false, busy: false, steps: {}, error: null, report: null, choices: [], settings: {}, edits: [], outside: null, demo: false, news: null });
let input = null, blobs = new Map(), known = new Map(), net = null, shell = null, raw = null, run = 0;
const network = () => net ||= createNet({ cache: store.netCache() });
/* the page itself, before anything was added to it: it goes into the exported atlas */
export const keepShell = () => { shell = '<!doctype html>\n' + document.documentElement.outerHTML; };
let tables; const climate = () => tables ||= Promise.all([fetch('climate/stations.json').then(r => r.json()), fetch('climate/seasons.json').then(r => r.json()), fetch('climate/seasons.bin').then(r => r.arrayBuffer())]).then(([stations, meta, b]) => ({ stations, seasons: { meta, bin: new Int8Array(b) } })).catch(() => { tables = null; return {}; });
const plain = x => JSON.parse(JSON.stringify(x));

export async function resume() {
  workshop.on = true;
  try { const s = await store.get('kv', 'state'); if (!s) return false; Object.assign(workshop, { settings: s.settings, edits: s.edits, report: s.report, choices: s.choices, outside: s.outside, demo: s.demo }); blobs = new Map(await store.all('blobs')); known = new Map(s.known); raw = s.atlas; setBlobs(blobs); setAtlas(raw); return true; } catch { return false; }
}
const save = () => store.set('kv', 'state', { atlas: raw, known: [...known], ...plain({ settings: workshop.settings, edits: workshop.edits, report: workshop.report, choices: workshop.choices, outside: workshop.outside, demo: workshop.demo }) }).catch(e => console.warn('not kept in this browser:', e.message));
const files = async () => input ||= await open((await store.all('files')).map(([, f]) => f));

export async function importFiles(list, { demo = false } = {}) {
  const F = [...list].map(f => f.blob ? f : { name: f.name, path: f.webkitRelativePath || f.name, blob: f }); if (!F.length) return;
  workshop.busy = true; workshop.error = null; workshop.steps = { open: [0, F.length] };
  try {
    let opened;
    try { opened = await open(F, (a, b) => workshop.steps.open = [a, b]); }
    catch (e) { /* only media this time: add them to the tree that is already here */ if (e.message !== 'no-gedcom' || !raw || workshop.demo || !e.media) throw e; const had = (await store.all('files')).map(([, f]) => f).filter(f => !F.some(x => x.path === f.path)); F.unshift(...had); opened = await open(F); }
    input = opened; if (demo !== workshop.demo || demo) { workshop.edits = []; workshop.settings = {}; known = new Map(); blobs = new Map(); await store.clear('blobs').catch(() => { }); }
    workshop.demo = demo; await store.clear('files').catch(() => { }); for (const f of F) await store.set('files', f.path, f).catch(() => { });
    return await rebuild();
  } catch (e) { console.error(e); workshop.error = e.message; workshop.busy = false; return false; }
}
export const demo = async () => { workshop.busy = true; const g = async (u, n) => ({ name: n, path: n, blob: await (await fetch(u)).blob() }); try { return await importFiles([await g('demo/demo-family.gedcom.txt', 'demo-family.ged'), await g('demo/demo-family_media_images_1.zip', 'demo-family_media_images_1.zip')], { demo: true }); } catch (e) { workshop.error = 'demo'; workshop.busy = false; } };

export async function rebuild() {
  const me = ++run; workshop.busy = true; workshop.error = null; workshop.outside = null;
  try {
    const r = await build(await files(), { net: network(), imaging, settings: plain(workshop.settings), edits: plain(workshop.edits), known, progress: (s, a, b) => { if (me === run) workshop.steps[s] = [a, b]; } }); if (me !== run) return false;
    for (const [k, b] of r.blobs) { blobs.set(k, b); store.set('blobs', k, b).catch(() => { }); } for (const m of r.atlas.media) for (const p of m.pages) known.set(p.id, p);
    if (raw) for (const k of ['info', 'notables', 'weather', 'matches']) r.atlas[k] = raw[k] || r.atlas[k]; // until the fresh answers arrive
    raw = r.atlas; workshop.report = r.report; workshop.choices = r.choices; setBlobs(blobs); setAtlas(raw); workshop.busy = false; await save(); outside(me); return true;
  } catch (e) { console.error(e); if (me === run) { workshop.error = e.message; workshop.busy = false; } return false; }
}
/* Wikipedia, weather, portraits: in the background, while the atlas can already be read */
async function outside(me = run) {
  const target = raw; workshop.outside = { running: true, failed: [], hosts: [] }; const T = await climate(); if (net?.down.size) net.down.clear();
  const r = await enrich(target, { net: network(), tables: T, lang: locale(), progress: (s, a, b) => { if (me === run) workshop.steps[s] = [a, b]; }, onStep: () => { if (me === run) arrived(); } });
  if (me !== run) return; workshop.outside = { running: false, ...r }; arrived(); save();
}
export const retry = () => outside();
export const setting = (k, v) => { if (v === '' || v == null || v === false) delete workshop.settings[k]; else workshop.settings[k] = v; return rebuild(); };
const same = (a, b) => a.op === b.op && (a.op === 'place' ? a.label === b.label : a.op === 'media' ? a.file === b.file : a.op === 'person' ? a.id === b.id : false);
/* corrections of the same thing replace one another; those of a person are merged */
export function addEdits(list) { const A = atlas(); for (const e of list) { if ((e.op === 'person' || e.op === 'event') && !e.key) { const p = A?.get(e.id); if (p) e.key = keyOf(p); } const i = workshop.edits.findIndex(x => same(x, e)); if (i < 0) workshop.edits.push(e); else workshop.edits[i] = e.op === 'person' ? { ...workshop.edits[i], set: { ...workshop.edits[i].set, ...e.set } } : { ...workshop.edits[i], ...e }; } return rebuild(); }
export const dropEdit = i => { workshop.edits.splice(i, 1); return rebuild(); };
export async function forget() { run++; await store.wipe().catch(() => { }); input = null; blobs = new Map(); known = new Map(); raw = null; net = null; setBlobs(null); setAtlas(null); Object.assign(workshop, { busy: false, steps: {}, error: null, report: null, choices: [], settings: {}, edits: [], outside: null, demo: false }); }

/* ——— taking it away ——— */
export function give(blob, name) { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 60000); }
export async function bundle() {
  let html = shell; if (location.protocol.startsWith('http')) try { const r = await fetch(location.pathname, { cache: 'no-cache' }); if (r.ok) html = await r.text(); } catch { }
  if (/src="\/(src|@vite)\//.test(html)) throw Error('dev'); // the development server serves loose files, not the finished page
  const used = new Set(raw.media.flatMap(m => m.pages.flatMap(p => [`${p.id}.${p.ext}`, `${p.id}-s.${p.ext}`]))), text = s => new Blob([s]);
  return writeZip([{ path: 'atlas/index.html', data: text(html) }, { path: 'atlas/atlas/data.js', data: text('window.STORIGIN=' + JSON.stringify(raw).replace(/</g, '\\u003c').replace(/\u2028|\u2029/g, ' ') + ';') }, ...[...blobs].filter(([k]) => used.has(k)).map(([k, b]) => ({ path: 'atlas/media/' + k, data: b }))]);
}
export const exportSite = async () => give(await bundle(), 'atlas.zip');
export const exportEdits = () => give(new Blob([JSON.stringify(workshop.edits, null, 1)], { type: 'application/json' }), 'edits.json');
export async function importEdits(f) { const l = JSON.parse(await f.text()); if (!Array.isArray(l)) throw Error('edits'); return addEdits(l.filter(e => ['place', 'person', 'event', 'media', 'story'].includes(e?.op))); }
export async function preview(w) { const F = await files(), f = F.media.find(x => x.path === w.path && x.archive === w.archive); return f && !/\.(pdf|heic|tiff?)$/i.test(f.path) ? URL.createObjectURL(await f.blob()) : null; }

/* ——— looking for a place ——— */
export async function findPlace(q, lang = locale()) {
  const n = network(), out = []; try { const r = await n.get(`https://geocoding-api.open-meteo.com/v1/search?count=6&language=${lang}&format=json&name=${encodeURIComponent(q)}`, { pick: r => r.results || [] }); for (const x of r) out.push({ name: x.name, lat: x.latitude, lon: x.longitude, country: x.country_code, region: [x.admin2, x.admin1, x.country].filter(Boolean).join(', ') }); } catch { }
  if (!out.length) try { const r = await n.get(`https://nominatim.openstreetmap.org/search?format=jsonv2&limit=5&addressdetails=1&accept-language=${lang}&q=${encodeURIComponent(q)}`); for (const x of r) out.push({ name: x.name || x.display_name.split(',')[0], lat: +x.lat, lon: +x.lon, country: x.address?.country_code?.toUpperCase(), region: x.display_name.split(', ').slice(1).join(', ') }); } catch { }
  return out;
}
export { network };
