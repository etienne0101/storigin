#!/usr/bin/env node
/* The same one click, from a terminal:   put your export in sources/  then   npm run atlas
     --root "Given Surname" | I123    who stands at the foot of the tree
     --lang en|fr                     language of the encyclopaedia texts
     --offline                        no request at all: the map will only know the places already in the cache
     --in folder  --out folder        defaults: sources/ and out/
     --title "…"  --document-years 25  --living-years 111  --edits edits.json
   Writes a complete static site in out/: open out/index.html, or put the folder on any web host. */
import { readdirSync, readFileSync, writeFileSync, mkdirSync, existsSync, rmSync, openAsBlob } from 'node:fs';
import { join, basename, relative } from 'node:path';
import { execFileSync } from 'node:child_process';
import { open, build, enrich } from '../src/core/pipeline.js';
import { createNet } from '../src/core/net.js';
import { norm } from '../src/core/text.js';

const A = process.argv.slice(2), opt = (k, d) => { const i = A.indexOf('--' + k); return i < 0 ? d : A[i + 1]; }, has = k => A.includes('--' + k), here = new URL('..', import.meta.url).pathname;
if (has('help')) { console.log(readFileSync(new URL(import.meta.url), 'utf8').split('*/')[0].replace(/^.*\/\* /s, '')); process.exit(0); }
const src = opt('in', join(here, 'sources')), out = opt('out', join(here, 'out')), lang = opt('lang', 'en');
const walk = d => readdirSync(d, { withFileTypes: true }).flatMap(e => e.name.startsWith('.') ? [] : e.isDirectory() ? walk(join(d, e.name)) : [join(d, e.name)]);
const list = existsSync(src) ? walk(src).filter(f => !/README\.md$|edits\.json$/.test(f)) : [];
if (!list.length) { console.error(`Nothing in ${src}. Put your GEDCOM file and your media zips there, then run this again.`); process.exit(1); }
const files = await Promise.all(list.map(async f => ({ name: basename(f), path: relative(src, f), blob: await openAsBlob(f) })));

mkdirSync(join(here, '.cache'), { recursive: true }); const store = join(here, '.cache', 'net.json'), memo = existsSync(store) ? JSON.parse(readFileSync(store)) : {}; let dirty = 0;
const save = () => writeFileSync(store, JSON.stringify(memo)), cache = { get: async k => memo[k], set: async (k, v) => { memo[k] = v; if (++dirty % 40 === 0) save(); } };
const net = createNet({ cache, agent: 'storigin/0.1 (genealogy atlas generator)', offline: has('offline') });
let last = ''; const progress = (s, a, b) => { const t = `${s} ${Math.floor(100 * a / (b || 1))}%`; if (t !== last && process.stdout.isTTY) process.stdout.write('\r\x1b[K' + t); last = t; };

let sharp = null; try { sharp = (await import('sharp')).default; } catch { console.warn('sharp is not installed: images are copied as they are, with the hidden data they may carry (date, camera, GPS position).'); }
const imaging = { lanes: 4, async process(blob, path) {
  const buf = Buffer.from(await blob.arrayBuffer()), ext = path.split('.').pop().toLowerCase(); if (ext === 'pdf') return { ext: 'pdf', large: buf };
  if (!sharp) return /^(jpe?g|png|webp|gif)$/.test(ext) ? { ext, large: buf } : null;
  /* re-encoding also drops EXIF: no GPS position, no camera, no author */
  const im = sharp(buf, { failOn: 'none', limitInputPixels: 4e8 }).rotate(), big = await im.clone().resize(1800, 1800, { fit: 'inside', withoutEnlargement: true }).webp({ quality: 80 }).toBuffer({ resolveWithObject: true });
  return { ext: 'webp', w: big.info.width, h: big.info.height, large: big.data, small: await im.clone().resize(420, 420, { fit: 'inside', withoutEnlargement: true }).webp({ quality: 74 }).toBuffer() };
} };
const editFile = opt('edits', join(src, 'edits.json')), edits = existsSync(editFile) ? JSON.parse(readFileSync(editFile)) : [];
const input = await open(files, progress), settings = { title: opt('title', null), livingYears: +opt('living-years', 111), documentYears: +opt('document-years', 25) };
let r = await build(input, { net, imaging, settings, edits, progress });
const who = opt('root', null);
if (who) { const c = r.choices.filter(x => x.id === who || norm(x.name) === norm(who)); if (c.length !== 1) { console.error(c.length ? `\nSeveral people are called ${who}:\n` + c.map(x => `  ${x.id}  ${x.name}  ${x.year || ''}`).join('\n') : `\nNobody is called ${who} in this tree.`); process.exit(1); } r = await build(input, { net, imaging, settings: { ...settings, root: c[0].id }, edits, progress }); }
const S = f => join(here, 'public/climate', f), tables = { stations: JSON.parse(readFileSync(S('stations.json'))), seasons: { meta: JSON.parse(readFileSync(S('seasons.json'))), bin: new Int8Array(readFileSync(S('seasons.bin'))) } };
const e = has('offline') ? { failed: [], hosts: [] } : await enrich(r.atlas, { net, tables, lang, progress }); save();

if (!existsSync(join(here, 'dist/index.html')) || has('rebuild')) execFileSync('npm', ['run', 'build'], { cwd: here, stdio: 'ignore' });
rmSync(join(out, 'media'), { recursive: true, force: true }); mkdirSync(join(out, 'media'), { recursive: true }); mkdirSync(join(out, 'atlas'), { recursive: true });
writeFileSync(join(out, 'index.html'), readFileSync(join(here, 'dist/index.html')));
writeFileSync(join(out, 'atlas/data.js'), 'window.STORIGIN=' + JSON.stringify(r.atlas).replace(/</g, '\\u003c').replace(/\u2028|\u2029/g, ' ') + ';');
for (const [n, b] of r.blobs) writeFileSync(join(out, 'media', n), b instanceof Blob ? Buffer.from(await b.arrayBuffer()) : b);
/* the report names living people's files and places: it stays beside your sources, not in the site */
writeFileSync(join(here, '.cache', 'report.json'), JSON.stringify({ ...r.report, enrichment: e }, null, 1));
const R = r.report; console.log(`\r\x1b[K${R.published} people on the atlas, ${R.living} living left out, ${r.atlas.places.length} places, ${r.atlas.media.length} documents and photographs.`);
if (R.unplaced.length) console.log(`${R.unplaced.length} places not found, for instance: ${R.unplaced.slice(0, 3).map(x => x.label).join(' · ')}`);
if (R.waiting?.length) console.log(`${R.waiting.length} files could not be tied to anyone; see .cache/report.json`);
if (R.missingArchives.length) console.log('Missing archives: ' + R.missingArchives.join(', '));
for (const f of e.failed) console.log(`Not completed: ${f.step} (${f.why}). Run the command again later, what was found is kept.`); for (const h of e.hosts) console.log(`${h.host}: ${h.why}`);
console.log('Open ' + relative(process.cwd(), join(out, 'index.html')));
