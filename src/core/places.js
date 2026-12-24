/* A GEDCOM place is one string. This turns "Mill Lane - Ashford, Kent, England" or
   "[Le Moulin] - Trifouilly, 07999, Ardèche, Rhône-Alpes, France" into its parts. Nothing is looked up here. */
import { norm } from './text.js';

/* DD, YD, VD… are codes of former countries that still answer to today's name */
const now = c => new Intl.Locale('und-' + c).region || c;
let COUNTRY = null;
function countries() {
  if (COUNTRY) return COUNTRY;
  COUNTRY = new Map(); const A = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
  for (const lang of ['en', 'fr', 'de', 'es', 'it', 'nl', 'pt', 'pl']) {
    const n = new Intl.DisplayNames([lang], { type: 'region', fallback: 'none' });
    for (const a of A) for (const b of A) { let t; try { t = n.of(a + b); } catch { } if (t && !/^(X[A-Z]|Q[A-Z]|EU|EZ|UN|ZZ)$/.test(a + b)) { const k = norm(t), c = now(a + b); if (k && !COUNTRY.has(k)) COUNTRY.set(k, c); } }
  }
  const more = { usa: 'US', us: 'US', 'u s a': 'US', america: 'US', 'etats unis d amerique': 'US', 'united states of america': 'US', uk: 'GB', 'great britain': 'GB', 'grande bretagne': 'GB', england: 'GB', angleterre: 'GB', scotland: 'GB', ecosse: 'GB', wales: 'GB', 'pays de galles': 'GB', 'northern ireland': 'GB', eire: 'IE', holland: 'NL', hollande: 'NL', prussia: 'DE', prusse: 'DE', preussen: 'DE', bavaria: 'DE', deutschland: 'DE', allemagne: 'DE', schweiz: 'CH', suisse: 'CH', belgie: 'BE', belgique: 'BE', bohemia: 'CZ', boheme: 'CZ', czechoslovakia: 'CZ', russia: 'RU', russie: 'RU', fra: 'FR', deu: 'DE', gbr: 'GB', ita: 'IT', esp: 'ES', bel: 'BE', che: 'CH', can: 'CA', nld: 'NL', irl: 'IE', lux: 'LU', 'hrvatska': 'HR', 'polska': 'PL', 'norge': 'NO', 'sverige': 'SE', 'danmark': 'DK', suomi: 'FI', osterreich: 'AT', guyane: 'GF', 'la reunion': 'RE' };
  for (const [k, v] of Object.entries(more)) COUNTRY.set(k, v);
  /* names that are far more often a US state than a country */
  COUNTRY.delete('georgia'); COUNTRY.delete('jersey');
  return COUNTRY;
}
export const countryCode = s => countries().get(norm(s)) || null;
const US = 'alabama alaska arizona arkansas california colorado connecticut delaware florida georgia hawaii idaho illinois indiana iowa kansas kentucky louisiana maine maryland massachusetts michigan minnesota mississippi missouri montana nebraska nevada newhampshire newjersey newmexico newyork northcarolina northdakota ohio oklahoma oregon pennsylvania rhodeisland southcarolina southdakota tennessee texas utah vermont virginia washington westvirginia wisconsin wyoming'.split(' ');
const CA = 'quebec ontario novascotia newbrunswick manitoba saskatchewan alberta britishcolumbia newfoundland princeedwardisland'.split(' ');
const FR_CODE = /^(?:F-?)?((?:0[1-9]|[1-9]\d|2[AB])\d{3})$/i;

export function parsePlace(label, form) {
  const raw = (label || '').replace(/_/g, '-').trim(), cut = raw.split(',').map(s => s.trim());
  const parts = cut.filter(Boolean); if (!parts.length) return null;
  const out = { raw, name: '', hamlet: null, code: null, admin: [], country: null, vague: false };
  let rest = [...parts];
  const cc = countryCode(rest.at(-1)); if (cc && rest.length > 0) { out.country = cc; const said = rest.pop(); if (/^(england|scotland|wales|northern ireland|prussia|preussen|bavaria)$/i.test(said)) out.admin.push(said); if (!rest.length) return { ...out, name: said, vague: true }; }
  const k = rest.findIndex(p => FR_CODE.test(p));
  if (k >= 0 && (!out.country || ['FR', 'RE', 'GP', 'MQ', 'GF', 'YT'].includes(out.country)) && (out.country || k > 0)) { out.code = FR_CODE.exec(rest[k])[1].toUpperCase(); out.country ||= 'FR'; rest.splice(k, 1); }
  else if (k >= 0) rest.splice(k, 1);
  rest = rest.filter(p => !/^\d{4,6}([- ]\d+)?$/.test(p));
  /* "Town (62)", a habit of French genealogists */
  if (!out.code && rest[0]) { const m = /^(.*?)\s*\((\d{2,3}|2[AB])\)$/i.exec(rest[0]); if (m) { rest[0] = m[1]; out.dept = m[2]; out.country ||= 'FR'; } }
  const flat = p => norm(p).replace(/ /g, '');
  if (!out.country) { if (rest.some((p, i) => i && US.includes(flat(p)))) out.country = 'US'; else if (rest.some((p, i) => i && CA.includes(flat(p)))) out.country = 'CA'; }
  let first = rest.shift() || '';
  /* hamlet or quarter before the town: "[Mill] - Town", "Mill - Town" */
  const h = /^\[?([^\]]+?)\]?\s+[-–]\s+(.+)$/.exec(first) || /^\[([^\]]+)\]\s*(.+)$/.exec(first);
  if (h) { out.hamlet = h[1].trim(); first = h[2].trim(); }
  out.name = first.replace(/^\[|\]$/g, '').replace(/\s*\?$/, '').trim(); out.admin.push(...rest);
  /* a leading blank means the town is unknown: ", Kent, England" */
  if (!cut[0] && cut.length > 1) out.vague = true;
  return out.name ? out : null;
}
