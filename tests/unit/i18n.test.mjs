import test from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync } from 'node:fs';
import fr from '../../src/i18n/fr.js'; import { literals } from '../../scripts/i18n-keys.mjs';
const { keys } = literals(), src = f => readFileSync(f, 'utf8'), all = (s, r) => [...s.matchAll(r)].map(m => (m[1] ?? m[2]).replace(/\\'/g, "'"));
const block = (f, a, b) => { const s = src(f), i = s.indexOf(a); assert.ok(i >= 0, a); return s.slice(i, s.indexOf(b, i)); };
const quoted = s => all(s, /'((?:[^'\\]|\\.)*)'/g);
for (const [f, a, b] of [['src/app/lib/trades.js', 'export const TRADE', '\n};'], ['src/app/assistant/Assistant.svelte', 'const NAMES', '};'], ['src/app/assistant/Assistant.svelte', 'const IDEAS', '];'], ['src/app/lib/words.js', 'export const SEASON', '};'], ['src/app/lib/words.js', 'export const KIND', '};'], ['src/app/model.svelte.js', 'export const EVENT', '};']]) for (const k of quoted(block(f, a, b))) keys.add(k);
for (const [, v] of block('src/app/studio/Studio.svelte', ', IS = {', '};').matchAll(/: '([^']+)'/g)) keys.add(v);
for (const m of block('src/app/lib/history.js', 'export const EVENTS', '\n];').matchAll(/E\('[^']+', \d+, \d+, '([^']+)', '([^']+)'/g)) { keys.add(m[1]); keys.add(m[2]); }
for (const k of quoted(block('src/app/App.svelte', 'NAV = [', ']];')).filter(k => /^[A-Z]/.test(k))) keys.add(k);
for (const [, s] of src('src/app/lib/words.js').matchAll(/(return (?:\[)?g\(p, .*)/g)) for (const k of quoted(s).filter(k => /^[A-Z]/.test(k) && k !== 'M')) { keys.add(k); keys.add(k + ' (m)'); }
for (const k of ['Baptism', 'Birth', 'Burial', 'Death', 'Marriage', 'Document', 'Event', '{s} was {d} °C milder than in the 20th century.', '{s} was {d} °C colder than in the 20th century.']) keys.add(k);
test('every sentence has its French', () => { const miss = [...keys].filter(k => k && !(k in fr) && !/^[a-z-]+$/.test(k) || (['to', 'snow', 'men', 'women', 'winters', 'summers', 'further', 'unchanged'].includes(k) && !(k in fr))); assert.deepEqual(miss, []); });
test('no French sentence is left without a use', () => { const gone = Object.keys(fr).filter(k => !keys.has(k)); assert.deepEqual(gone, []); });
test('a translation keeps the same blanks', () => { const B = s => [...new Set([...s.matchAll(/\{(\w+)/g)].map(m => m[1]))].sort().join(); for (const [k, v] of Object.entries(fr)) assert.equal(B(v), B(k), k); });
