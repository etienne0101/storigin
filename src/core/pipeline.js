/* The one click.  Files in, atlas out.  The same code runs in the browser and in Node:
   the caller provides the network, the image tool, and the static climate tables. */
import { parseGedcom } from './gedcom.js';
import { readZip } from './zip.js';
import { findLiving, audit } from './privacy.js';
import { geocode } from './geocode.js';
import { guessRoot } from './tree.js';
import { compile } from './compile.js';
import { matchMedia, isMedia, IMAGE, pageKey, documentsAllowed } from './media.js';
import { placeInfo, notables, findMatches, weather, climate, seasonReader } from './enrich.js';
import { applyEdits, editsFor } from './edits.js';
import { pool } from './text.js';

const hex = b => [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('');
export const hash = async blob => hex(await crypto.subtle.digest('SHA-1', await blob.arrayBuffer())).slice(0, 12);
const GED = /\.(ged|gedcom|uged)$/i, ZIP = /\.(zip|gdz|gedzip)$/i;

/* 1. open everything: a tree, loose or zipped, and any number of media, loose or zipped */
export async function open(files, progress = () => { }) {
  const trees = [], media = [], ignored = []; let n = 0;
  const visit = async (name, blob, clock, archive, depth) => {
    if (GED.test(name)) trees.push({ name, blob });
    else if (ZIP.test(name) && depth < 3) {
      let list; try { list = await readZip(blob); } catch { ignored.push(name); return; }
      for (const e of list) { if (GED.test(e.path) || ZIP.test(e.path)) await visit(e.path, await e.blob(), e.clock, name, depth + 1); else if (isMedia(e.path)) media.push({ path: e.path, clock: e.clock, archive: name, size: e.size, blob: e.blob }); else ignored.push(e.path); }
    } else if (isMedia(name)) media.push({ path: name, size: blob.size, blob: async () => blob });
    else ignored.push(name);
  };
  for (const f of files) { progress(++n, files.length); await visit(f.path || f.webkitRelativePath || f.name, f.blob || f, null, null, 0); }
  if (!trees.length) throw Object.assign(new Error('no-gedcom'), { media: media.length });
  /* several trees: keep the largest and say so */
  trees.sort((a, b) => b.blob.size - a.blob.size);
  /* Geneanet splits media in numbered archives: a hole means a missing download */
  const parts = {}; for (const f of files) { const m = /^(.*_images)_(\d+)\.zip$/i.exec(f.name || f.path?.split('/').pop() || ''); if (m) (parts[m[1]] ||= []).push(+m[2]); }
  const missing = Object.entries(parts).flatMap(([k, v]) => { const s = new Set(v), o = []; for (let i = 1; i < Math.max(...v); i++) if (!s.has(i)) o.push(`${k}_${i}.zip`); return o; });
  return { tree: trees[0], others: trees.slice(1).map(t => t.name), media, ignored, missing };
}

export async function build(input, { net, imaging, tables = {}, settings = {}, edits = [], progress = () => { }, known = null, now = new Date().getFullYear() }) {
  const report = { missingArchives: input.missing || [], ignored: (input.ignored || []).slice(0, 200), otherTrees: input.others || [] };
  progress('read', 0, 1);
  const raw = parseGedcom(new Uint8Array(await input.tree.blob.arrayBuffer())); const fixed = applyEdits(raw, edits); progress('read', 1, 1);
  const root = raw.people[settings.root] ? settings.root : guessRoot(raw), { living, births } = findLiving(raw, now, settings.livingYears);

  /* 2. places — only those of people who may be shown */
  const labels = new Map(), use = e => { if (!e.place) return; const h = labels.get(e.place) || labels.set(e.place, { n: 0, form: e.form || raw.placeForm }).get(e.place); h.n++; if (e.lat != null && h.lat == null) Object.assign(h, { lat: e.lat, lon: e.lon }); };
  for (const p of Object.values(raw.people)) if (!living.has(p.id)) { p.events.forEach(use); }
  for (const f of Object.values(raw.families)) if ([f.husband, f.wife].every(x => !x || !living.has(x))) f.events.forEach(use);
  const geo = await geocode(labels, { net, fixes: fixed.places, progress: (a, b) => progress('places', a, b) });
  Object.assign(report, { unplaced: geo.unplaced.map(l => ({ label: l, n: labels.get(l).n })).sort((a, b) => b.n - a.n), unsure: geo.unsure.map(l => ({ label: l, n: labels.get(l).n, ...geo.places[l] })).sort((a, b) => b.n - a.n) });
  const atlas = compile(raw, { root, living, births, places: geo.places, settings, bios: fixed.bios, now });
  const gone = new Set(atlas.livingIds); delete atlas.livingIds;

  /* 3. media */
  const blobs = new Map(), published = new Map(atlas.people.filter(p => !p.living).map(p => [p.id, p]));
  if (input.media.length && imaging) {
    progress('media', 0, input.media.length);
    const M = matchMedia(raw, input.media, fixed.media), docs = new Map(), waiting = [], held = { living: 0, recent: 0 }; let n = 0; report.missingFiles = M.missing;
    await pool(M, imaging.lanes || 3, async (m, i) => {
      const f = input.media[i]; progress('media', ++n, M.length); if (m.hidden) return;
      const who = m.people.filter(p => published.has(p));
      if (m.people.some(p => gone.has(p))) { held.living++; return; }
      if (!who.length && m.place == null) { waiting.push({ path: f.path, archive: f.archive, kind: m.kind, year: m.year, guesses: (m.guesses || []).filter(g => published.has(g.id)) }); return; }
      if (!documentsAllowed(raw, m.people, m.kind, settings.documentYears ?? 25, now)) { held.recent++; return; }
      try {
        const blob = await f.blob(), id = await hash(blob); let page = known?.get?.(id) || null;
        if (!page) { page = await imaging.process(blob, f.path); if (!page) return; for (const k of ['large', 'small']) if (page[k]) blobs.set(`${id}${k === 'small' ? '-s' : ''}.${page.ext}`, page[k]); page = { id, w: page.w, h: page.h, ext: page.ext, ...(page.small ? {} : { bare: true }) }; }
        docs.set(i, { m, f, who, page });
      } catch (e) { report.ignored.push(f.path); }
    });
    const groups = new Map(), done = new Set();
    for (const i of [...docs.keys()].sort((a, b) => docs.get(a).f.path.localeCompare(docs.get(b).f.path, undefined, { numeric: true }))) {
      const d = docs.get(i), once = d.page.id + d.who.join(); if (done.has(once)) continue; done.add(once);
      const k = pageKey(d.f.path) + '|' + d.who.join() + '|' + (d.m.title || ''), g = groups.get(k);
      if (g && pageKey(d.f.path)) g.pages.push(d.page);
      else groups.set(k, { id: d.page.id, title: d.m.title || null, kind: d.m.kind || (IMAGE.test(d.f.path) ? 'photo' : 'document'), year: d.m.year, people: d.who, by: d.m.evidence, note: d.m.note || null, main: d.m.main, file: d.f.path.split(/[\\/]/).pop(), pages: [d.page] });
    }
    atlas.media = [...groups.values()].map(g => { for (const k in g) if (g[k] == null) delete g[k]; return g; }).sort((a, b) => (b.main ? 1 : 0) - (a.main ? 1 : 0) || (a.kind === 'photo' ? 0 : 1) - (b.kind === 'photo' ? 0 : 1) || (a.year || 9999) - (b.year || 9999));
    atlas.media.forEach((g, k) => { for (const id of g.people) (published.get(id).media ||= []).push(k); });
    /* a file name may itself name someone living: such a file is never shown to an assistant */
    for (const w of waiting) if (audit(raw, gone, [['', w.path]]).length) w.private = true;
    report.waiting = waiting.sort((a, b) => a.path.localeCompare(b.path)); report.held = held;
  }
  for (const s of fixed.stories) (atlas.stories ||= []).push(s);

  /* 4. nothing about the living, checked again on the finished text */
  const leaks = audit(raw, gone, [['media', atlas.media.map(m => [m.title, m.note, m.file].join(' ')).join('\n')], ...atlas.people.map(p => [p.id, JSON.stringify([p.notes, p.events, p.unions, p.sources, p.bio, p.birth, p.death, p.occupation])])]);
  for (const l of leaks) if (l.where === 'media') for (const m of atlas.media) if (audit(raw, gone, [['', [m.title, m.note, m.file].join(' ')]]).length) { delete m.title; delete m.note; delete m.file; }
  report.leaks = leaks.filter(l => l.where !== 'media').length; if (report.leaks) for (const p of atlas.people) if (leaks.some(l => l.where === p.id)) for (const k of ['notes', 'sources', 'events', 'bio']) delete p[k];
  Object.assign(report, atlas.counts); atlas.settings = { title: settings.title || null, documentYears: settings.documentYears ?? 25 };
  return { atlas, blobs, report, choices: rootChoices(raw, living) };
}
/* who can stand at the foot of the tree — shown only in the workshop, never exported */
const rootChoices = (raw, living) => Object.values(raw.people).map(p => ({ id: p.id, name: [p.names[0].given, p.names[0].surname].filter(Boolean).join(' '), year: p.events.find(e => e.type === 'birth')?.date?.a[0] || null, living: living.has(p.id) }));

/* 5. the outside world: each step may fail without spoiling the others */
export async function enrich(atlas, { net, tables = {}, lang = 'en', progress = () => { }, onStep = () => { } }) {
  const failed = []; const step = async (name, f) => { try { progress(name, 0, 1); await f((a, b) => progress(name, a, b)); onStep(name); } catch (e) { failed.push({ step: name, why: e.message }); } };
  const S = tables.seasons ? seasonReader(tables.seasons.meta, tables.seasons.bin) : null;
  atlas.climate = climate(atlas, S) || undefined;
  await Promise.all([
    (async () => { await step('towns', async p => { atlas.info = await placeInfo(net, atlas.places, { lang, progress: p }); }); await step('matches', async p => { atlas.matches = await findMatches(net, atlas, { lang, progress: p }); }); await step('notables', async p => { atlas.notables = await notables(net, atlas, atlas.info, { lang, progress: p }); }); })(),
    step('weather', async p => { atlas.weather = await weather(net, atlas, { seasons: S, stations: tables.stations || [], progress: p }); }),
  ]);
  return { failed, hosts: [...net.down].map(([host, why]) => ({ host, why })) };
}
export { editsFor };
