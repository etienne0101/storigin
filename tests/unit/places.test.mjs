import test from 'node:test'; import assert from 'node:assert/strict';
import { parsePlace, countryCode } from '../../src/core/places.js';
test('Geneanet labels', () => { const p = parsePlace('[Le Moulin] - Trifouilly, 07999, Ardèche, Rhône-Alpes, France'); assert.equal(p.name, 'Trifouilly'); assert.equal(p.hamlet, 'Le Moulin'); assert.equal(p.code, '07999'); assert.equal(p.country, 'FR'); });
test('English and American labels', () => { assert.equal(parsePlace('Mill Lane - Ashford, Kent, England').country, 'GB'); const b = parsePlace('Boston, Suffolk, Massachusetts'); assert.equal(b.name, 'Boston'); assert.equal(b.country, 'US'); });
test('Georgia is more often a state than a country', () => { assert.equal(parsePlace('Savannah, Chatham, Georgia, USA').country, 'US'); });
test('country names in several languages', () => { for (const n of ['Germany', 'Allemagne', 'Deutschland', 'Alemania']) assert.equal(countryCode(n), 'DE'); });
test('nothing in, nothing out', () => { assert.equal(parsePlace(''), null); assert.equal(parsePlace(' , , '), null); });
