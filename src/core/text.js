export const strip = s => (s || '').replace(/œ/g, 'oe').replace(/Œ/g, 'Oe').replace(/æ/g, 'ae').replace(/ß/g, 'ss').replace(/ø/g, 'o').replace(/Ø/g, 'O').replace(/ł/g, 'l').normalize('NFD').replace(/[\u0300-\u036f]/g, '');
export const norm = s => strip(s).toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
/* scripts other than Latin keep their letters */
export const fold = s => { const n = norm(s); return n || (s || '').normalize('NFC').toLowerCase().trim(); };
export const words = s => norm(s).split(' ').filter(Boolean);

/* Ratcliff–Obershelp-like similarity, from 0 to 1, through bigrams: enough for spelling variants */
export function similar(a, b) {
  if (a === b) return 1; if (a.length < 2 || b.length < 2) return 0;
  const m = new Map(); for (let i = 0; i < a.length - 1; i++) { const g = a.slice(i, i + 2); m.set(g, (m.get(g) || 0) + 1); }
  let k = 0; for (let i = 0; i < b.length - 1; i++) { const g = b.slice(i, i + 2), n = m.get(g) || 0; if (n) { k++; m.set(g, n - 1); } }
  return 2 * k / (a.length + b.length - 2);
}
export const cap = s => s ? s[0].toUpperCase() + s.slice(1) : s;
const SMALL = new Set(['de', 'du', 'des', 'la', 'le', 'les', 'of', 'von', 'van', 'der', 'den', 'zu', 'da', 'di', 'del', 'della', 'dos', 'das', 'do', 'y', 'e', 'et', 'and', 'ou', 'dit', 'dite', 'ten', 'ter']);
/* DUPONT de la TOUR → Dupont de la Tour ; mixed-case names are left as typed */
export function surnameCase(s) {
  if (!s) return s;
  const letters = s.replace(/[^\p{L}]/gu, ''), shout = letters && letters === letters.toUpperCase();
  return s.replace(/\p{L}[\p{L}’']*/gu, (w, at) => {
    if (w.length > 1 && w !== w.toUpperCase()) return shout ? w : w;
    if (w.length < 2) return w;
    const l = w.toLowerCase(); if (at && SMALL.has(l)) return l;
    return l.replace(/^(mc|d['’]|o['’]|l['’])?(\p{L})/u, (m, p, c) => (p ? (/^d/.test(p) && at ? p : cap(p)) : '') + c.toUpperCase());
  });
}
export const givenCase = s => !s || s !== s.toUpperCase() || s.length < 3 ? s : s.toLowerCase().replace(/(^|[\s\-'’])(\p{L})/gu, (m, a, b) => a + b.toUpperCase());

export function km(a, b) {
  const r = Math.PI / 180, s = Math.sin((b.lat - a.lat) * r / 2) ** 2 + Math.cos(a.lat * r) * Math.cos(b.lat * r) * Math.sin((b.lon - a.lon) * r / 2) ** 2;
  return 12742 * Math.asin(Math.min(1, Math.sqrt(s)));
}
/* runs f over items, n at a time, and keeps the order */
export async function pool(items, n, f) {
  const out = new Array(items.length); let k = 0;
  await Promise.all(Array.from({ length: Math.min(n, items.length) }, async () => { while (k < items.length) { const i = k++; out[i] = await f(items[i], i); } }));
  return out;
}
export const chunks = (a, n) => Array.from({ length: Math.ceil(a.length / n) }, (_, i) => a.slice(i * n, i * n + n));
