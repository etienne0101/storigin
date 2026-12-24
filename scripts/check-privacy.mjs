#!/usr/bin/env node
/* Before you push: is anything about your family about to leave this machine?
   Looks at what git would publish (tracked and new files, not the ignored ones):
     - family trees, archives, finished atlases, corrections
     - pictures that still carry a GPS position, a camera, an author
     - API keys
     - words of your own: one per line in .private-words (ignored by git), for instance your surnames and villages
   Usage: npm run check:privacy        Exit code 1 when something is found. */
import { execFileSync } from 'node:child_process'; import { readFileSync, existsSync, statSync } from 'node:fs';
const git = (...a) => execFileSync('git', a, { encoding: 'utf8', maxBuffer: 1e9 }), files = [...new Set(git('ls-files', '-z', '--cached', '--others', '--exclude-standard').split('\0').filter(Boolean))].filter(f => existsSync(f) && statSync(f).isFile());
const strip = s => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase(), words = existsSync('.private-words') ? readFileSync('.private-words', 'utf8').split(/\r?\n/).map(w => strip(w.trim())).filter(w => w.length > 2 && !w.startsWith('#')) : [];
const edge = words.length ? new RegExp('(?<![\\p{L}])(' + words.map(w => w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|') + ')(?![\\p{L}])', 'gu') : null, found = [], say = (f, w) => found.push(`${f}: ${w}`);
const KEYS = /sk-ant-[\w-]{20,}|sk-(?:proj-)?[A-Za-z0-9_-]{32,}|AIza[\w-]{35}|ghp_\w{36}|github_pat_\w{40,}/;
for (const f of files) {
  if (/^(sources\/(?!README\.md)|out\/|atlas\/|\.cache\/)/.test(f) || /\.(ged|gedcom|gw)$/i.test(f) || /(^|\/)edits\.json$/.test(f) || (/\.zip$/i.test(f) && !f.startsWith('public/demo/'))) say(f, 'this kind of file holds a family');
  if (edge) for (const m of new Set([...strip(f).matchAll(edge)].map(m => m[1]))) say(f, `the file name contains “${m}”`);
  const b = readFileSync(f); if (/\.(jpe?g|png|webp|tiff?|heic|avif)$/i.test(f)) { if (b.includes('Exif\0\0') || b.includes('eXIf') || b.includes('EXIF') || b.includes('http://ns.adobe.com/xap')) say(f, 'the picture carries hidden data (EXIF or XMP)'); continue; }
  if (b.subarray(0, 4000).includes(0)) continue; const s = b.toString('utf8'); if (KEYS.test(s)) say(f, 'looks like an API key'); if (/^0 HEAD\r?\n1 (SOUR|GEDC|CHAR)/m.test(s) && !/^(public\/demo|tests|src)\//.test(f)) say(f, 'looks like a GEDCOM file');
  if (edge) { const n = new Map(); for (const m of strip(s).matchAll(edge)) n.set(m[1], (n.get(m[1]) || 0) + 1); for (const [w, k] of n) say(f, `“${w}” ×${k}`); }
}
if (edge) for (const m of new Set([...strip(git('log', '--all', '--format=%an %ae %s %b')).matchAll(edge)].map(m => m[1]))) say('git history', `“${m}” in a commit message or author`);
console.log(found.length ? found.join('\n') : `Nothing found in ${files.length} files${words.length ? '' : '. Add your surnames and villages to .private-words for a real check'}.`); process.exit(found.length ? 1 : 0);
