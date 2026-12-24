/* Reads any GEDCOM: 5.5, 5.5.1, 7.0, and the dialects of Geneanet, Gramps, Ancestry, MyHeritage,
   FamilySearch, Heredis, Family Tree Maker, RootsMagic… Output is raw and complete, living people included:
   it must never leave this machine. privacy.js decides what may be shown. */
import { parseDate } from './dates.js';

/* ——— text encoding ——— */
const ANSEL_ONE = { 0xa1: 'Ł', 0xa2: 'Ø', 0xa3: 'Đ', 0xa4: 'Þ', 0xa5: 'Æ', 0xa6: 'Œ', 0xb1: 'ł', 0xb2: 'ø', 0xb3: 'đ', 0xb4: 'þ', 0xb5: 'æ', 0xb6: 'œ', 0xb8: 'ı', 0xb9: '£', 0xba: 'ð', 0xc0: '°', 0xc3: '©', 0xc5: '¿', 0xc6: '¡', 0xcf: 'ß' };
const ANSEL_MARK = { 0xe0: '\u0309', 0xe1: '\u0300', 0xe2: '\u0301', 0xe3: '\u0302', 0xe4: '\u0303', 0xe5: '\u0304', 0xe6: '\u0306', 0xe7: '\u0307', 0xe8: '\u0308', 0xe9: '\u030c', 0xea: '\u030a', 0xed: '\u0315', 0xee: '\u030b', 0xf0: '\u0327', 0xf1: '\u0328', 0xf2: '\u0323' };
function ansel(u8) {
  const out = []; let marks = '';
  for (const c of u8) {
    if (ANSEL_MARK[c]) { marks += ANSEL_MARK[c]; continue; }
    const ch = c < 128 ? String.fromCharCode(c) : ANSEL_ONE[c] || '';
    out.push(marks ? (ch + marks).normalize('NFC') : ch); marks = '';
  }
  return out.join('');
}
export function decode(u8) {
  if (u8[0] === 0xff && u8[1] === 0xfe) return new TextDecoder('utf-16le').decode(u8);
  if (u8[0] === 0xfe && u8[1] === 0xff) return new TextDecoder('utf-16be').decode(u8);
  if (u8[0] === 0x30 && u8[1] === 0) return new TextDecoder('utf-16le').decode(u8);
  const head = new TextDecoder('latin1').decode(u8.subarray(0, 4000)), said = (/^\s*1 CHAR\s+(.+)$/m.exec(head)?.[1] || '').trim().toUpperCase();
  /* what the bytes are matters more than what the header claims */
  try { return new TextDecoder('utf-8', { fatal: true }).decode(u8); } catch { }
  if (/ANSEL/.test(said)) return ansel(u8);
  if (/MAC/.test(said)) return new TextDecoder('macintosh').decode(u8);
  return new TextDecoder('windows-1252').decode(u8);
}

/* ——— lines to a tree ——— */
export function parseTree(text) {
  const roots = [], stack = []; let last = null;
  for (const line of text.replace(/^\ufeff/, '').split(/\r\n|\n|\r/)) {
    const m = /^\s*(\d{1,2})\s+(?:@([^@]+)@\s+)?([A-Za-z0-9_]+)(?: (.*))?$/.exec(line);
    /* a line without a level is the rest of a note cut by the exporter (Geneanet does this) */
    if (!m || +m[1] > stack.length) { if (last && line.trim()) last.value += '\n' + line; continue; }
    const level = +m[1], tag = m[3].toUpperCase(), value = (m[4] || '').replace(/^@@/, '@');
    if (tag === 'CONC' || tag === 'CONT') {
      const p = stack[level - 1]; if (p) { p.value += (tag === 'CONT' ? '\n' : '') + (m[4] || ''); last = p; }
      continue;
    }
    const node = { tag, value, id: m[2] || null, kids: [] };
    stack.length = level; stack.push(node); last = node;
    (level ? stack[level - 1].kids : roots).push(node);
  }
  return roots;
}
const kid = (n, ...t) => n?.kids.find(k => t.includes(k.tag));
const kids = (n, ...t) => n ? n.kids.filter(k => t.includes(k.tag)) : [];
const val = (n, ...t) => kid(n, ...t)?.value.trim() || null;
const ref = v => /^@([^@]+)@$/.exec((v || '').trim())?.[1] || null;

/* ——— notes may carry HTML (Geneanet, Ancestry, MyHeritage): keep the words and the paragraphs ——— */
const ENTITY = { amp: '&', lt: '<', gt: '>', quot: '"', apos: '’', nbsp: ' ', eacute: 'é', egrave: 'è', agrave: 'à', ecirc: 'ê', ccedil: 'ç', ocirc: 'ô', ucirc: 'û', ugrave: 'ù', icirc: 'î', iuml: 'ï', euml: 'ë', ouml: 'ö', uuml: 'ü', auml: 'ä', szlig: 'ß', oelig: 'œ', laquo: '«', raquo: '»', rsquo: '’', lsquo: '‘', ldquo: '“', rdquo: '”', ndash: '–', mdash: '—', hellip: '…', deg: '°' };
export function cleanText(s) {
  if (!s) return '';
  const once = t => t.replace(/&(#x?[0-9a-f]+|[a-z]+);/gi, (m, e) => e[0] === '#' ? (() => { const c = /^#x/i.test(e) ? parseInt(e.slice(2), 16) : +e.slice(1); return c > 0 && c < 0x110000 ? String.fromCodePoint(c) : ''; })() : ENTITY[e] ?? ENTITY[e.toLowerCase()] ?? m);
  let t = /&lt;\/?[a-z]/i.test(s) ? once(s) : s;
  t = t.replace(/<(style|script)[\s\S]*?<\/\1>/gi, '').replace(/<br\s*\/?>|<\/(p|div|li|tr|h\d)>/gi, '\n').replace(/<li[^>]*>/gi, '– ').replace(/<\/?[a-z][^>]*>/gi, '');
  return once(t).replace(/[ \t\u00a0]+/g, ' ').replace(/ *\n */g, '\n').replace(/\n{3,}/g, '\n\n').trim();
}

const EVENTS = { BIRT: 'birth', CHR: 'baptism', BAPM: 'baptism', DEAT: 'death', BURI: 'burial', CREM: 'burial', OCCU: 'occupation', RESI: 'residence', CENS: 'census', EDUC: 'education', GRAD: 'education', EMIG: 'emigration', IMMI: 'immigration', NATU: 'naturalisation', ORDN: 'ordination', RETI: 'retirement', WILL: 'will', PROB: 'probate', PROP: 'property', TITL: 'title', RELI: 'religion', NATI: 'nationality', DSCR: 'description', CONF: 'confirmation', FCOM: 'communion', BARM: 'barmitzvah', BASM: 'batmitzvah', ADOP: 'adoption', EVEN: 'event', FACT: 'event', _MILT: 'military', _MILI: 'military', _DEG: 'award' };
const UNIONS = { MARR: 'marriage', MARB: 'banns', MARC: 'contract', MARL: 'licence', ENGA: 'engagement', DIV: 'divorce', ANUL: 'annulment', EVEN: 'event', CENS: 'census', RESI: 'residence' };

export function parseGedcom(bytes) {
  const text = typeof bytes === 'string' ? bytes : decode(bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes));
  const roots = parseTree(text);
  if (!roots.some(r => r.tag === 'INDI')) throw new Error('No person was found: is this really a GEDCOM file?');
  const by = new Map(roots.filter(r => r.id).map(r => [r.id, r])), head = roots.find(r => r.tag === 'HEAD');
  const src = kid(head, 'SOUR'), program = [val(src, 'NAME') || src?.value, val(src, 'VERS')].filter(Boolean).join(' ');
  const placeForm = val(kid(head, 'PLAC'), 'FORM');

  const noteText = n => { const r = ref(n.value), t = r ? by.get(r) : n; return cleanText(t?.value || val(t, 'TEXT') || ''); };
  const notes = n => kids(n, 'NOTE', 'SNOTE', '_NOTE', '_TEXT', '_BIO').map(noteText).filter(Boolean);
  const source = s => {
    const r = ref(s.value), t = r ? by.get(r) : null, page = val(s, 'PAGE'), data = val(kid(s, 'DATA'), 'TEXT') || val(s, 'TEXT');
    if (!t) return cleanText(s.value);
    const title = val(t, 'TITL') || val(t, 'ABBR') || cleanText(t.value), url = val(t, 'WWW', '_LINK') || val(s, 'WWW', '_LINK');
    return cleanText([[val(t, 'AUTH'), title].filter(Boolean).join(', '), page, data?.slice(0, 400), url].filter(Boolean).join(' · '));
  };
  const sources = n => [...new Set(kids(n, 'SOUR').map(source).filter(Boolean))];
  const media = n => [...kids(n, 'OBJE'), ...kids(n, 'SOUR').flatMap(s => kids(s, 'OBJE'))].flatMap(o => {
    const r = ref(o.value), t = r ? by.get(r) : o; if (!t) return [];
    const title = val(o, 'TITL') || val(t, 'TITL') || val(kid(t, 'FILE'), 'TITL');
    const main = /^y/i.test(val(o, '_PRIM', '_PRIMARY') || val(t, '_PRIM', '_PRIMARY') || '');
    return kids(t, 'FILE').filter(f => f.value.trim()).map(f => ({ file: f.value.trim(), title: title ? cleanText(title) : null, date: parseDate(val(t, 'DATE', '_DATE') || val(o, 'DATE')), note: notes(t).join('\n') || null, ...(main ? { main } : {}) }));
  });
  const event = (k, type) => {
    const p = kid(k, 'PLAC'), map = kid(p, 'MAP'), deg = v => { const m = /^([NSEW])?\s*(-?[\d.,]+)/i.exec(v || ''); return m ? parseFloat(m[2].replace(',', '.')) * (/[SW]/i.test(m[1] || '') ? -1 : 1) : null; };
    const a = kid(k, 'ADDR'), lat = deg(val(map, 'LATI')), lon = deg(val(map, 'LONG'));
    const addr = a ? [a.value, ...kids(a, 'ADR1', 'ADR2', 'ADR3', 'CITY', 'STAE', 'POST', 'CTRY').map(x => x.value)].map(x => x.trim()).filter(Boolean).join(', ') : null;
    const raw = val(k, 'DATE'), rawPlace = p?.value.trim() || addr, desc = k.value && !/^y$/i.test(k.value.trim()) ? cleanText(k.value) : null;
    return {
      type, date: parseDate(raw), ...(raw ? { rawDate: raw } : {}), place: rawPlace ? rawPlace.replace(/\s+/g, ' ') : null, ...(p && addr ? { address: addr } : {}),
      ...(lat != null && lon != null && (lat || lon) ? { lat, lon } : {}), ...(val(p, 'FORM') ? { form: val(p, 'FORM') } : {}),
      note: notes(k).join('\n\n') || null, sources: sources(k), media: media(k), label: val(k, 'TYPE') || null, value: desc, cause: val(k, 'CAUS'), age: val(k, 'AGE'),
    };
  };
  const person = r => {
    const names = kids(r, 'NAME').map(n => {
      const m = /^([^/]*)\/([^/]*)\/?\s*(.*)$/.exec(n.value), tidy = s => (s || '').replace(/\s+/g, ' ').trim();
      const g = tidy(val(n, 'GIVN')?.replace(/,/g, ' ') || (m ? m[1] : n.value)), prefix = tidy(val(n, 'SPFX')), s = tidy(m ? m[2] : val(n, 'SURN'));
      return { given: /^(\?+|n+\.?\s?n\.?|x+|unknown|inconnue?|sans prénom)$/i.test(g) ? '' : g, surname: /^(\?+|n+\.?\s?n\.?|x+|unknown|inconnue?)$/i.test(s) ? '' : prefix && !s.toLowerCase().startsWith(prefix.toLowerCase()) ? prefix + ' ' + s : s, suffix: tidy(val(n, 'NSFX') || m?.[3]), nick: tidy(val(n, 'NICK')), type: (val(n, 'TYPE') || '').toLowerCase(), married: tidy(val(n, '_MARNM')) };
    });
    return {
      id: r.id, names: names.length ? names : [{ given: '', surname: '', suffix: '', nick: '', type: '', married: '' }],
      sex: (val(r, 'SEX') || 'U')[0].toUpperCase(),
      events: r.kids.filter(k => EVENTS[k.tag]).map(k => event(k, EVENTS[k.tag])),
      /* ALIA, RESN and the flags some programs use for the living */
      restricted: /conf|priv|locked/i.test(val(r, 'RESN') || '') || /^y/i.test(val(r, '_LIVING', '_PRIV') || ''),
      parentsIn: kids(r, 'FAMC').map(k => ({ family: ref(k.value), pedigree: (val(k, 'PEDI') || '').toLowerCase() })).filter(f => f.family),
      families: kids(r, 'FAMS').map(k => ref(k.value)).filter(Boolean),
      notes: notes(r), sources: sources(r), media: media(r),
      links: kids(r, 'ASSO').map(k => ({ to: ref(k.value), role: val(k, 'RELA', 'ROLE') })).filter(a => a.to),
    };
  };
  const people = {}, families = {};
  for (const r of roots) {
    if (!r.id) continue;
    if (r.tag === 'INDI') people[r.id] = person(r);
    else if (r.tag === 'FAM') families[r.id] = {
      id: r.id, husband: ref(val(r, 'HUSB')), wife: ref(val(r, 'WIFE')), children: kids(r, 'CHIL').map(k => ref(k.value)).filter(Boolean),
      events: r.kids.filter(k => UNIONS[k.tag]).map(k => event(k, UNIONS[k.tag])), notes: notes(r), sources: sources(r), media: media(r),
    };
  }
  /* repair one-way links: some exporters write only one side */
  for (const f of Object.values(families)) {
    for (const k of ['husband', 'wife']) if (f[k] && !people[f[k]]) f[k] = null;
    f.children = [...new Set(f.children)].filter(c => people[c]);
    for (const x of [f.husband, f.wife]) if (x && !people[x].families.includes(f.id)) people[x].families.push(f.id);
    for (const c of f.children) if (!people[c].parentsIn.some(q => q.family === f.id)) people[c].parentsIn.push({ family: f.id, pedigree: '' });
  }
  for (const p of Object.values(people)) {
    p.families = p.families.filter(f => families[f]); p.parentsIn = p.parentsIn.filter(f => families[f.family]);
    for (const q of p.parentsIn) if (!families[q.family].children.includes(p.id)) families[q.family].children.push(p.id);
    for (const f of p.families) { const F = families[f]; if (F.husband !== p.id && F.wife !== p.id) { if (!F.husband && p.sex !== 'F') F.husband = p.id; else if (!F.wife) F.wife = p.id; else if (!F.husband) F.husband = p.id; } }
    /* blood parents first; adoptive and foster families only when nothing else is known */
    p.parentsIn.sort((a, b) => /adop|foster/.test(a.pedigree) - /adop|foster/.test(b.pedigree));
  }
  const hint = ref(val(head, '_ROOT', '_HOME')) || ref(roots.find(r => r.tag === '_ROOT')?.value);
  return { program, placeForm, rootHint: people[hint] ? hint : null, people, families, order: Object.keys(people) };
}
