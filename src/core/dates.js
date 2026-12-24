/* GEDCOM dates, read once and kept as numbers. Words are added at display time, in the reader's language.

   A date is { q, a:[y,m,d], b?:[y,m,d], t?, cal? }
     q  ''        exact as written          'about'   ABT, CAL, EST, INT
        'before'  BEF, TO                   'after'   AFT, FROM
        'between' BET … AND …               'span'    FROM … TO …
     a, b        [year, month|0, day|0], always converted to the Gregorian calendar
     t           the original text, only when something was lost in translation
     cal         'julian' | 'republican' when the record used another calendar */

const MONTHS = {};
['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'].forEach((m, i) => (MONTHS[m] = i + 1));
/* Some programs translate the keywords although the standard forbids it. */
const FOREIGN = {
  janv: 1, janvier: 1, fev: 2, fevr: 2, fevrier: 2, mars: 3, avr: 4, avril: 4, mai: 5, juin: 6, juil: 7, juillet: 7, aout: 8, sept: 9, septembre: 9, octobre: 10, novembre: 11, decembre: 12,
  january: 1, february: 2, march: 3, april: 4, june: 6, july: 7, august: 8, september: 9, october: 10, november: 11, december: 12,
  januar: 1, februar: 2, marz: 3, mrz: 3, maerz: 3, juni: 6, juli: 7, okt: 10, oktober: 10, dez: 12, dezember: 12, mei: 5, maart: 3, mrt: 3, augustus: 8,
  ene: 1, enero: 1, febrero: 2, marzo: 3, abr: 4, abril: 4, mayo: 5, junio: 6, julio: 7, ago: 8, agosto: 8, septiembre: 9, octubre: 10, noviembre: 11, dic: 12, diciembre: 12,
  gen: 1, gennaio: 1, febbraio: 2, aprile: 4, mag: 5, maggio: 5, giu: 6, giugno: 6, lug: 7, luglio: 7, settembre: 9, ott: 10, ottobre: 10, dicembre: 12,
};
const REPUBLICAN = ['vend', 'brum', 'frim', 'nivo', 'pluv', 'vent', 'germ', 'flor', 'prai', 'mess', 'ther', 'fruc', 'comp'];
const plain = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const month = w => MONTHS[w] || FOREIGN[w] || 0;

/* Julian day arithmetic: the shortest reliable way from one calendar to another. */
export function toJdn(y, m, d, julian = false) {
  const a = Math.floor((14 - m) / 12), yy = y + 4800 - a, mm = m + 12 * a - 3;
  const base = d + Math.floor((153 * mm + 2) / 5) + 365 * yy + Math.floor(yy / 4);
  return julian ? base - 32083 : base - Math.floor(yy / 100) + Math.floor(yy / 400) - 32045;
}
export function fromJdn(j) {
  const a = j + 32044, b = Math.floor((4 * a + 3) / 146097), c = a - Math.floor((146097 * b) / 4);
  const d = Math.floor((4 * c + 3) / 1461), e = c - Math.floor((1461 * d) / 4), m = Math.floor((5 * e + 2) / 153);
  return [100 * b + d - 4800 + Math.floor(m / 10), m + 3 - 12 * Math.floor(m / 10), e - Math.floor((153 * m + 2) / 5) + 1];
}
/* 1 Vendémiaire of years I to XIV, in September of 1791 + year */
const NEW_YEAR = [22, 22, 22, 23, 22, 22, 22, 23, 23, 23, 23, 24, 23, 23];
function fromRepublican(y, m, d) {
  if (y < 1 || y > 14) return null;
  if (!m) return [1791 + y, 0, 0];
  const g = fromJdn(toJdn(1791 + y, 9, NEW_YEAR[y - 1]) + (m - 1) * 30 + ((d || 1) - 1));
  return d ? g : [g[0], g[1], 0];
}

function single(text) {
  let s = text.trim(), cal = '';
  const c = /@#D([A-Z ]+)@/i.exec(s) || /^(JULIAN|GREGORIAN|FRENCH_R|HEBREW)\b/i.exec(s);
  if (c) { const k = c[1].toUpperCase(); cal = k.startsWith('JUL') ? 'julian' : k.startsWith('FRENCH') ? 'republican' : k.startsWith('HEB') ? 'hebrew' : ''; s = s.replace(c[0], '').trim(); }
  const bc = /\bB\.?\s?C\.?E?\.?$/i.test(s); s = s.replace(/\bB\.?\s?C\.?E?\.?$/i, '').trim();
  let m;
  if ((m = /^(\d{4})-(\d{1,2})(?:-(\d{1,2}))?$/.exec(s))) return { a: [+m[1], +m[2], +(m[3] || 0)], cal };
  /* day first, as in every country that writes figures only, unless it cannot be */
  if ((m = /^(\d{1,2})[/.-](\d{1,2})[/.-](\d{3,4})$/.exec(s))) { let d = +m[1], mo = +m[2]; if (mo > 12) [d, mo] = [mo, d]; return mo > 12 || d > 31 ? null : { a: [+m[3], mo, d], cal }; }
  if ((m = /^(\d{1,2})[/.-](\d{3,4})$/.exec(s)) && +m[1] <= 12) return { a: [+m[2], +m[1], 0], cal };
  const w = plain(s).replace(/[.,]|\ban\b/g, ' ').split(/\s+/).filter(Boolean);
  if (!w.length) return null;
  /* dual years: 1700/01 is 1701 in our count */
  let y = w.pop(); const dual = /^(\d{3,4})\/(\d{1,4})$/.exec(y);
  if (dual) y = dual[2].length < 3 ? String(+dual[1] + 1) : dual[2];
  if (!/^\d{1,4}$/.test(y)) return null;
  y = +y;
  if (cal === 'republican' || (w.length && REPUBLICAN.includes(w.at(-1)))) {
    const k = w.length ? REPUBLICAN.indexOf(w.at(-1).slice(0, 4)) + 1 : 0, a = fromRepublican(y, k, w.length > 1 ? +w[0] || 0 : 0);
    return a && { a, cal: 'republican' };
  }
  if (cal === 'hebrew') return y > 3761 ? { a: [y - 3761, 0, 0], cal } : null;
  if (bc) return { a: [-y, 0, 0], cal };
  let mo = 0, d = 0;
  if (w.length) { mo = month(w.at(-1).slice(0, 12)) || month(w.at(-1).slice(0, 3)); if (!mo) return null; }
  if (w.length > 1) { d = +w.at(-2).replace(/(er|st|nd|rd|th)$/, '') || 0; if (d > 31) d = 0; }
  if (cal === 'julian' && mo) { const g = fromJdn(toJdn(y, mo, d || 15, true)); return { a: d ? g : [g[0], g[1], 0], cal }; }
  return { a: [y, mo, d], cal };
}

const LEAD = [
  [/^(abt|about|circa|ca|c|cal|est|env|environ|vers|um|hacia|cerca|cir)\b\.?\s*/i, 'about'],
  [/^(bef|before|avant|vor|antes de|to)\b\.?\s*/i, 'before'],
  [/^(aft|after|apres|après|nach|despues de|from)\b\.?\s*/i, 'after'],
];
export function parseDate(raw) {
  if (!raw) return null;
  let s = raw.trim().replace(/\s+/g, ' ');
  if (!s) return null;
  const pair = /^(bet|between|entre|zwischen|btw|from)\b\.?\s+(.+?)\s+(?:and|et|und|y|to|-)\s+(.+)$/i.exec(s);
  if (pair) {
    const a = single(pair[2]), b = single(pair[3]);
    if (a && b) return pack({ q: /^from/i.test(pair[1]) ? 'span' : 'between', a: a.a, b: b.a }, a.cal);
  }
  const int = /^int\b\.?\s+([^(]+)\s*(\(.*\))?$/i.exec(s);
  if (int) { const a = single(int[1]); if (a) return pack({ q: 'about', a: a.a, t: int[2]?.slice(1, -1) }, a.cal); }
  let q = '';
  for (const [re, k] of LEAD) if (re.test(s)) { q = k; s = s.replace(re, ''); break; }
  const a = single(s.replace(/^\(|\)$/g, ''));
  if (a) return pack({ q, a: a.a }, a.cal);
  /* free text: keep the words, and the year if there is one */
  const y = /\b(1\d{3}|20\d\d)\b/.exec(s);
  return y ? { q: 'about', a: [+y[1], 0, 0], t: raw.trim() } : null;
}
function pack(d, cal) { if (!d.t) delete d.t; if (cal) d.cal = cal; return d; }

/* One number for drawing and sorting: a bare year sits in its middle. */
export const point = ([y, m, d]) => m ? y + (m - 1) / 12 + (d ? (d - 1) / 372 : .04) : y + .5;
export const value = d => !d ? null : d.b ? (point(d.a) + point(d.b)) / 2 : point(d.a);
export const year = d => d ? d.a[0] : null;
export const isExact = d => !!d && d.q === '';
export const isFullDay = d => isExact(d) && !!(d.a[1] && d.a[2]);
export const iso = d => isFullDay(d) ? `${String(d.a[0]).padStart(4, '0')}-${String(d.a[1]).padStart(2, '0')}-${String(d.a[2]).padStart(2, '0')}` : null;
/* Whole years between two full days; null otherwise. */
export function age(b, d) {
  if (!isFullDay(b) || !isFullDay(d)) return null;
  const n = d.a[0] - b.a[0] - (d.a[1] < b.a[1] || (d.a[1] === b.a[1] && d.a[2] < b.a[2]) ? 1 : 0);
  return n >= 0 && n < 125 ? n : null;
}
