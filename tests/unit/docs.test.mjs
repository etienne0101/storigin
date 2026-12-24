import test from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync, existsSync, readdirSync } from 'node:fs'; import { join, dirname } from 'node:path';
import { bundle } from '../../scripts/bundle-prompts.mjs';
const walk = d => readdirSync(d, { withFileTypes: true }).flatMap(e => e.isDirectory() ? walk(join(d, e.name)) : e.name.endsWith('.md') ? [join(d, e.name)] : []), files = ['README.md', 'README.fr.md', 'AGENTS.md', ...walk('docs'), ...walk('prompts')];
test('prompts/all-in-one.md is up to date (npm run prompts)', () => assert.equal(readFileSync('prompts/all-in-one.md', 'utf8'), bundle()));
test('every link and picture of the documentation exists', () => { for (const f of files) for (const [, to] of readFileSync(f, 'utf8').matchAll(/\]\((?!https?:|#)([^)#]+)[^)]*\)/g)) assert.ok(existsSync(join(dirname(f), to)), `${f} points to ${to}`); });
test('every npm command of the documentation exists', () => { const S = JSON.parse(readFileSync('package.json')).scripts; for (const f of files) for (const [, c] of readFileSync(f, 'utf8').matchAll(/npm run ([\w:]+)/g)) assert.ok(S[c], `${f}: npm run ${c}`); });
