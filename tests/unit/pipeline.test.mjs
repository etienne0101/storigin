import test from 'node:test'; import assert from 'node:assert/strict';
import { open, build } from '../../src/core/pipeline.js'; import { writeZip } from '../../src/core/zip.js'; import { check } from '../../src/core/check.js'; import { keyOf } from '../../src/core/edits.js';
import { demo, file, small, net, imaging, indi, G } from './helpers.mjs';
const make = async (files, o = {}) => build(await open(files), { net, imaging, now: 2025, ...o }), by = (r, g) => r.atlas.people.find(p => p.given?.startsWith(g));

test('living people never leave the tree, not even in someone else’s note', async () => {
  const r = await make([file('t.ged', small())], { settings: { root: 'I1' } }), s = JSON.stringify([r.atlas, [...r.blobs.keys()]]);
  assert.ok(!/Alice/.test(s), 'the living root is named'); assert.ok(!/Mary|Fenn/.test(s), 'a living parent is named'); assert.ok(!/1990|1957/.test(s), 'a living person’s birth is shown'); assert.ok(/Peter/.test(s)); assert.equal(r.report.living, 2);
});
test('no person’s name is sent to an outside service', async () => { net.asked.length = 0; await make([file('t.ged', small())], { settings: { root: 'I1' } }); assert.ok(net.asked.length); for (const u of net.asked) assert.ok(!/woodrow|marlow|fenn|alice|peter|edith/i.test(u), u); });
test('someone with no date at all counts as living when close to the living', async () => { const r = await make([file('t.ged', small(indi('I9', 'Secret', 'Woodrow', 'F', null, null), ['0 @F3@ FAM', '1 HUSB @I2@', '1 WIFE @I3@', '1 CHIL @I9@']))], { settings: { root: 'I1' } }); assert.ok(!/Secret/.test(JSON.stringify(r.atlas))); });
test('ancestors are numbered from the root', async () => { const r = await make([file('t.ged', small())], { settings: { root: 'I1' } }); assert.equal(by(r, 'Peter').sosa, 2); assert.equal(by(r, 'Thomas').sosa, 4); assert.equal(by(r, 'Edith').sosa, 5); });
test('a file with no tree says so', async () => { await assert.rejects(open([file('a.png', 'x')]), /no-gedcom/); });
test('the tree may come inside a zip, or under any name', async () => { const z = await writeZip([{ path: 'export/base.ged', data: small() }]); const r = await make([file('all.zip', new Uint8Array(await z.arrayBuffer()))], { settings: { root: 'I1' } }); assert.ok(by(r, 'Edith')); });

test('a picture is tied by the path the tree gives, and recent civil records wait', async () => {
  const obje = (f, t) => ['1 OBJE', '2 FILE ' + f, '2 FORM png', '2 TITL ' + t], t = G(indi('I1', 'Ruth', 'Olds', 'F', '1 MAR 1880', '2 MAY 1940', ...obje('C:\\Pictures\\ruth.png', 'Portrait of Ruth')), indi('I2', 'John', 'Olds', 'M', '1 MAR 1930', '2 MAY 2015', ...obje('john-death.png', 'Death record John Olds 2015')), ['0 @F1@ FAM', '1 WIFE @I1@', '1 CHIL @I2@']);
  const r = await make([file('t.ged', t), file('media/ruth.png', 'aaa'), file('media/john-death.png', 'bbb')], { settings: { root: 'I2' } });
  assert.equal(by(r, 'Ruth').media.length, 1); assert.equal(by(r, 'John').media?.length || 0, 0); assert.equal(r.report.held.recent, 1); assert.ok([...r.blobs.keys()].length <= 2);
});
test('corrections change the atlas, not the export, and follow the person', async () => {
  const f = () => [file('t.ged', small())], a = await make(f(), { settings: { root: 'I1' } }), p = by(a, 'Thomas'), key = keyOf(p);
  const r = await make(f(), { settings: { root: 'I1' }, edits: [{ op: 'person', id: p.id, key, set: { occupation: 'Blacksmith', bio: 'He sang.', death: { date: '1 DEC 1961' } } }, { op: 'event', id: p.id, key, event: { type: 'residence', date: '1911', place: 'Ashford, Kent, England', text: 'At the mill' } }] }), q = by(r, 'Thomas');
  assert.equal(q.occupation, 'Blacksmith'); assert.equal(q.bio, 'He sang.'); assert.deepEqual(q.death.date.a, [1961, 12, 1]); assert.ok(q.events.some(e => /mill/.test(e.text || ''))); assert.ok(q.trades.includes('iron'));
  const renamed = small().replace(/@I4@/g, '@I77@'), s = await make([file('t.ged', renamed)], { settings: { root: 'I1' }, edits: [{ op: 'person', id: p.id, key, set: { bio: 'He sang.' } }] }); assert.equal(by(s, 'Thomas').bio, 'He sang.', 'the correction follows the person when the export renumbers');
});
test('impossible dates are noticed', () => { const d = (y, m = 1, j = 1) => ({ date: { q: '', a: [y, m, j] } }); const k = check({ people: [{ id: 'a', given: 'A', surname: 'B', birth: d(1800), death: d(1790), unions: [] }, { id: 'b', given: 'C', surname: 'B', birth: d(1805), death: d(1860), father: 'a', unions: [] }] }).map(x => x.kind); assert.ok(k.includes('death-before-birth')); assert.ok(k.includes('father-age')); });

test('the invented family goes through whole', async () => {
  const r = await make(await demo()); assert.ok(r.report.published > 150); assert.ok(r.report.living > 0); assert.deepEqual(Object.keys(r.atlas.sides), ['A', 'B']); assert.ok(r.atlas.media.length > 10); assert.equal(r.report.waiting.length, 1, 'one picture is tied to nobody, on purpose');
  const s = JSON.stringify(r.atlas); for (const c of r.choices.filter(c => c.living)) assert.ok(!s.includes(c.name), c.name);
});
test('a side is never named after a living person whose family is unknown', async () => { const r = await make([file('t.ged', small())], { settings: { root: 'I1' } }); assert.equal(r.atlas.sides.A.name, 'Woodrow'); assert.equal(r.atlas.sides.B, null); });
test('a living parent does not hide the ancestors above them', async () => {
  const above = [indi('I6', 'Walter', 'Fenn', 'M', '1 MAY 1901', '3 JUL 1980'), indi('I7', 'Ida', 'Hale', 'F', '1 MAY 1905', '3 JUL 1990'), ['0 @F4@ FAM', '1 HUSB @I6@', '1 WIFE @I7@', '1 CHIL @I3@']], r = await make([file('t.ged', small(...above))], { settings: { root: 'I1' } });
  const get = i => r.atlas.people.find(p => p.id === i), m = get(r.atlas.sides.B.person); assert.equal(m.living, true); assert.equal(m.given, undefined); assert.equal(get(m.father).given, 'Walter'); assert.equal(get(m.mother).given, 'Ida'); assert.equal(r.atlas.sides.B.name, 'Fenn');
});
