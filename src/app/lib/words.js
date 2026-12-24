/* Sentences.  Each one is built from what the tree says, and says so when it is only an estimate. */
import { t, num, list, locale } from '../../i18n/index.svelte.js';
import { when, at, man, fullName, shortName, EVENT, placeName } from '../model.svelte.js';
const g = (p, s, v) => t(man(p) ? s + ' (m)' : s, v);
const here = (A, e) => e?.place != null ? ' ' + at({ name: A.places[e.place].name }) + (A.places[e.place].hamlet || e.hamlet ? ', ' + (A.places[e.place].hamlet || e.hamlet) : '') : e?.label ? ' ' + at(e.label.split(',')[0]) : '';
const on = d => d ? ' ' + when(d) : '';
export function birthOf(A, p) { const b = p.birth; if (!b) return null; return g(p, b.kind === 'baptism' ? 'Baptised{when}{where}.' : 'Born{when}{where}.', { when: on(b.date), where: here(A, b) }); }
export function deathOf(A, p) { const d = p.death; if (!d || (!d.date && d.place == null && !d.label)) return null; return g(p, d.kind === 'burial' ? 'Buried{when}{where}{age}.' : 'Died{when}{where}{age}.', { when: on(d.date), where: here(A, d), age: p.age != null ? ', ' + (p.age < 1 ? t('less than a year old') : t('aged {n}', { n: p.age })) : '' }); }
export function unionOf(A, p, u) { const kids = u.count ? ' ' + t('{n} {n|child|children} known.', { n: u.count }) : ''; return [g(p, u.date || u.place != null ? 'Married{when}{where}' : 'Partner', { when: on(u.date), where: here(A, u) }), kids]; }
export const estimate = (A, p) => p.birth?.date || p.death?.date ? null : t('No date is known. Judging by the family, the birth was around {y}.', { y: Math.round(p.life[0] / 10) * 10 });
/* ——— weather ——— */
export function skyOf(w) { if (!w) return null; if (w.kind === 'season') return Math.abs(w.anomaly) < .6 ? 'mild' : w.anomaly > 0 ? 'hot' : 'cold'; if (w.snow > .5 || (w.rain > 1 && w.max != null && w.max < 1.5)) return 'snow'; if (w.rain >= 1) return 'rain'; if (w.max != null && w.max < 1) return 'cold'; if (w.max >= 28) return 'hot'; return w.rain === 0 ? 'dry' : 'mild'; }
export const SEASON = { winter: 'That winter', spring: 'That spring', summer: 'That summer', autumn: 'That autumn' };
export function weatherOf(w) {
  if (!w) return null; const deg = v => num(v, 0) + ' °C';
  if (w.kind === 'season') { const a = Math.abs(w.anomaly), s = t(SEASON[w.season]); return [a < .4 ? t('{s} was close to the 20th-century average.', { s }) : t(w.anomaly > 0 ? '{s} was {d} °C milder than in the 20th century.' : '{s} was {d} °C colder than in the 20th century.', { s, d: num(a) }), t('Reconstruction by Luterbacher and Xoplaki. The weather of the day itself is unknown.')]; }
  const parts = []; if (w.min != null && w.max != null) parts.push(t('between {a} and {b}', { a: deg(w.min), b: deg(w.max) })); else if (w.max != null || w.min != null) parts.push(w.max != null ? t('up to {a}', { a: deg(w.max) }) : t('down to {a}', { a: deg(w.min) }));
  if (w.snow > .5) parts.push(t('snow')); else if (w.rain >= 1) parts.push(t('{n} mm of rain', { n: num(w.rain, 0) })); else if (w.rain != null) parts.push(t('no rain'));
  if (!parts.length) return null; return [t('That day, {x}.', { x: parts.join(', ') }), w.kind === 'model' ? t('Computed afterwards by the ERA5 reanalysis.') : w.km ? t('Read at {s}, {n} km away.', { s: w.station, n: w.km }) : t('Read at {s}.', { s: w.station })];
}
export const KIND = { birth: 'Birth record', marriage: 'Marriage record', death: 'Death record', military: 'Military record', census: 'Census', work: 'Work and school', justice: 'Court record', will: 'Will', arms: 'Coat of arms', grave: 'Grave', photo: 'Photograph', document: 'Document' };
export const kindName = k => t(KIND[k] || 'Document');
export const titleOfMedia = (A, m) => m.title || `${kindName(m.kind)}${m.people?.length ? ', ' + m.people.slice(0, 2).map(i => shortName(A.get(i) || {})).join(', ') : ''}${m.year ? ', ' + m.year : ''}`;
export const eventName = k => t(EVENT[k] || 'Event');
/* how solid is this life? */
export function solidity(p) { const cites = [p.birth, p.death, p.burial, ...(p.unions || []), ...(p.events || [])].filter(Boolean).flatMap(e => e.sources || []).concat(p.sources || []); return { cited: cites.length > 0, sources: [...new Set(cites)] }; }
export { list, num, fullName, placeName, locale };
