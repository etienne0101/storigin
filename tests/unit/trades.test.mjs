import test from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync } from 'node:fs';
import { tradesOf, TRADES } from '../../src/core/trades.js';
const is = (s, k) => assert.ok(tradesOf(s).includes(k), `${s} → ${tradesOf(s)}`);
test('French and English occupations', () => { is('Laboureur', 'land'); is('cultivatrice', 'land'); is('Farm labourer', 'land'); is('tisserand', 'textile'); is('Weaver', 'textile'); is('mineur de fond', 'mine'); is('coal miner', 'mine'); is('sabotier', 'wood'); is('Blacksmith', 'iron'); is('maçon', 'earth'); is('Boulanger', 'food'); is('Shoemaker', 'leather'); is('marin', 'water'); is('instituteur', 'learning'); is('notaire royal', 'office'); });
test('an unknown word gives no trade', () => assert.deepEqual(tradesOf('zzz'), []));
test('every trade has a title and a text', () => { const s = readFileSync('src/app/lib/trades.js', 'utf8'); for (const k of TRADES) assert.match(s, new RegExp(`\\n  ${k}: \\[`), k); });
