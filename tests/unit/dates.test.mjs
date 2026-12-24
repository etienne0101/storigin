import test from 'node:test'; import assert from 'node:assert/strict';
import { parseDate, iso, value } from '../../src/core/dates.js';
const P = (s, q, a) => { const d = parseDate(s); assert.ok(d, s); assert.equal(d.q, q, s); assert.deepEqual(d.a.filter(x => x), a, s); };
test('plain and approximate dates', () => { P('3 MAY 1802', '', [1802, 5, 3]); P('MAY 1802', '', [1802, 5]); P('1802', '', [1802]); P('ABT 1700', 'about', [1700]); P('EST 1700', 'about', [1700]); P('BEF 3 MAY 1802', 'before', [1802, 5, 3]); P('AFT 1822', 'after', [1822]); });
test('ranges', () => { const d = parseDate('BET 1780 AND 1785'); assert.equal(d.q, 'between'); assert.equal(d.b[0], 1785); const s = parseDate('FROM 1905 TO 1910'); assert.equal(s.q, 'span'); assert.equal(s.b[0], 1910); });
test('the French Republican calendar becomes the ordinary one', () => { assert.equal(iso(parseDate('@#DFRENCH R@ 1 VEND 1')), '1792-09-22'); assert.equal(iso(parseDate('@#DFRENCH R@ 18 BRUM 8')), '1799-11-09'); });
test('Julian dates are moved to the same day in the Gregorian calendar', () => { assert.equal(iso(parseDate('@#DJULIAN@ 25 OCT 1917')), '1917-11-07'); });
test('words that are not dates', () => { assert.equal(parseDate(''), null); assert.equal(parseDate('unknown'), null); });
test('only a full exact day gives an ISO date', () => { assert.equal(iso(parseDate('MAY 1802')), null); assert.equal(iso(parseDate('ABT 3 MAY 1802')), null); assert.ok(value(parseDate('3 MAY 1802')) > 1802.3); });
