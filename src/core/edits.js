/* Your corrections, and the assistant's once you accept them.  They live beside the export, never inside it:
   import a fresh export next year and they are applied again.
     { op:'place',  label, name, lat, lon, country? }                       where a place really is
     { op:'person', id, key, set:{ given?, surname?, nick?, occupation?, birth?, death?, bio? } }   birth/death: { date?, place? } in GEDCOM words
     { op:'event',  id, key, event:{ type, date?, place?, text? } }           something the tree does not say
     { op:'media',  file, people?, title?, kind?, year?, hidden? }           file = path in the export, or its hash
     { op:'story',  title, years:[from,to], text, places?:[label] }           a family or local event for the timeline
   key is the person's fingerprint: exports renumber people, so the number alone cannot be trusted. */
import { parseDate, value } from './dates.js';
import { norm } from './text.js';

export function fingerprint(p) { const n = p.names[0], d = t => { const e = p.events.find(e => t.includes(e.type) && e.date); return e ? e.date.a.join('.') : ''; }; return [norm(n.given), norm(n.surname), d(['birth', 'baptism']), d(['death', 'burial'])].join('|'); }
export function applyEdits(tree, edits = []) {
  const out = { places: {}, media: {}, bios: {}, stories: [], lost: [] }; let keys = null;
  const find = e => {
    const p = tree.people[e.id]; if (p && (!e.key || fingerprint(p) === e.key)) return p;
    if (!keys) { keys = new Map(); for (const q of Object.values(tree.people)) { const k = fingerprint(q); keys.set(k, keys.has(k) ? null : q); } }
    return (e.key && keys.get(e.key)) || null;
  };
  /* everyone is found first: a correction may change the very dates that make up the fingerprint */
  const who = new Map(edits.filter(e => e.op === 'person' || e.op === 'event').map(e => [e, find(e)]));
  for (const e of edits) {
    if (e.op === 'place' && Number.isFinite(+e.lat) && Number.isFinite(+e.lon)) out.places[e.label] = { name: e.name, lat: +e.lat, lon: +e.lon, country: e.country, code: e.code };
    else if (e.op === 'media') out.media[e.file] = { ...out.media[e.file], ...e };
    else if (e.op === 'story' && e.title && e.years) out.stories.push({ title: e.title, years: e.years, text: e.text || '', places: e.places || [] });
    else if (e.op === 'person' || e.op === 'event') {
      const p = who.get(e); if (!p) { out.lost.push(e); continue; }
      if (e.op === 'event') { p.events.push(blank(e.event)); continue; }
      const s = e.set || {}; if (s.given != null) p.names[0].given = s.given; if (s.surname != null) p.names[0].surname = s.surname; if (s.nick != null) p.names[0].nick = s.nick;
      if (s.occupation != null) { p.events = p.events.filter(x => x.type !== 'occupation'); if (s.occupation) p.events.push(blank({ type: 'occupation', text: s.occupation })); }
      for (const k of ['birth', 'death']) if (s[k]) { let x = p.events.find(v => v.type === k); if (!x) p.events.push(x = blank({ type: k })); if (s[k].date != null) x.date = parseDate(s[k].date); if (s[k].place != null) { x.place = s[k].place; delete x.lat; delete x.lon; } }
      if (s.bio != null) out.bios[p.id] = s.bio;
    }
  }
  return out;
}
const blank = e => ({ type: e.type || 'event', date: parseDate(e.date), place: e.place || null, note: null, sources: e.source ? [e.source] : [], media: [], label: e.label || null, value: e.text || null, cause: null, age: null });
/* the fingerprint as it can be computed from the finished atlas, to write a new edit */
export const keyOf = a => { const d = e => (e?.date ? e.date.a.join('.') : ''); return [norm(a.given), norm(a.surname), d(a.birth), d(a.death)].join('|'); };
export const editsFor = (edits, id) => edits.filter(e => e.id === id);
export { value };
