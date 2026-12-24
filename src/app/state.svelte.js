/* What is on screen.  Everything worth sharing is in the address: #/side/view/year/selection */
import { atlas } from './model.svelte.js';
import { noteOf } from './lib/history.js';
import { TRADES } from '../core/trades.js';

export const S = $state({ view: 'cover', side: 'A', year: 1780, person: null, root: null, place: null, event: null, trade: null, notable: null, booklet: null, page: 0, media: null, search: false, sources: false, assistant: false, studio: false, base: 'auto', borders: true, notables: false, gen: null, playing: false, w: innerWidth, h: innerHeight, zoom: 5, hover: null });
export const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
addEventListener('resize', () => { S.w = innerWidth; S.h = innerHeight; });
export const small = () => S.w < 760;
export const isOpen = () => !!(S.person || S.place || S.event || S.trade || S.notable);
export const panelWidth = () => Math.min(480, S.w * .4);
export const panel = () => S.view !== 'cover' && isOpen() && !small() ? panelWidth() : 0;
export const onLeft = () => { if (small()) return false; if (S.view === 'trades') return true; const A = atlas(), p = A && S.person && A.get(S.person); return S.view === 'lives' && !!p?.life && A.scale(1, 0, 0)(p.life[0]) > .52; };
export const VIEWS = ['map', 'lineage', 'lives', 'trades', 'figures', 'notables', 'booklets'];

const clear = () => { S.person = S.place = S.event = S.trade = S.notable = null; };
let written = '';
export function read() {
  const A = atlas(); if (!A) return; const h = decodeURIComponent(location.hash.slice(2)); if ('#/' + h === written) return;
  const [side, v, y, s, pg] = h.split('/'); S.media = null; S.search = S.sources = false;
  if (!A.sides.includes(side)) { S.view = 'cover'; clear(); S.booklet = null; if (!A.sides.includes(S.side)) S.side = A.sides[0]; return; }
  S.side = side; S.view = VIEWS.includes(v) ? v : 'map'; clear(); S.booklet = null; S.year = +y ? Math.max(A.first, Math.min(A.last, +y)) : A.opening(side);
  if (S.view === 'booklets') { if (s) { S.booklet = s; S.page = +pg || 0; } return; }
  const k = s?.slice(0, 2), id = s?.slice(2);
  if (k === 'p-' && A.get(id)) S.person = id; else if (k === 'l-') { const ids = A.towns.get(id); if (ids) S.place = ids; } else if (k === 'e-' && noteOf(id, A)) S.event = id; else if (k === 't-' && TRADES.includes(id)) S.trade = id; else if (k === 'n-' && A.notables.some(n => n.q === id)) S.notable = id; else if (k === 'g-') S.gen = id;
}
addEventListener('popstate', () => { written = ''; read(); });
let timer;
export function write(push) {
  const A = atlas(); if (!A) return;
  const s = S.view === 'booklets' ? S.booklet ? `/${S.booklet}/${S.page}` : '' : S.person ? '/p-' + S.person : S.place ? '/l-' + A.places[S.place[0]].town : S.event ? '/e-' + S.event : S.trade ? '/t-' + S.trade : S.notable ? '/n-' + S.notable : S.view === 'figures' && S.gen ? '/g-' + S.gen : '';
  const h = S.view === 'cover' ? '#/' : `#/${S.side}/${S.view}/${Math.round(S.year)}${s}`; if (h === written) return; written = h; clearTimeout(timer);
  try { if (push) history.pushState(null, '', h); else timer = setTimeout(() => history.replaceState(null, '', h), 250); } catch { }
}
export function enter(side) { S.side = side; S.view = 'map'; S.playing = false; clear(); S.root = S.booklet = null; S.year = atlas().opening(side); write(true); }
export function swap(side) { if (side === S.side) return; const A = atlas(); S.side = side; S.place = S.notable = null; S.root = S.gen = null; if (S.person && !A.on(A.get(S.person), side)) S.person = null; write(true); }
export function go(v) { S.view = v; S.place = S.trade = S.notable = null; S.notables = false; S.booklet = null; if (v !== 'map') S.event = null; if (['booklets', 'trades', 'notables', 'figures'].includes(v)) S.person = null; S.playing = false; write(true); }
export function pick(p, stay) {
  const A = atlas(), q = A.get(p?.id ?? p); if (!q) return; if (!A.on(q, S.side)) { const s = A.sideOf(q); if (s !== S.side) { S.side = s; S.root = null; } }
  clear(); S.person = q.id; S.search = false; S.playing = false; if (['booklets', 'notables', 'figures', 'trades'].includes(S.view) && !S.booklet) S.view = 'map';
  if (q.life && !stay && !S.booklet && !(q.life[0] <= S.year && S.year <= q.life[1])) toYear(Math.round((q.life[0] + Math.min(q.life[1], q.life[0] + 60)) / 2)); write(true);
}
const show = f => { clear(); S.booklet = null; S.search = false; S.playing = false; f(); write(true); };
export const openPlace = ids => { if (ids?.length) show(() => { stopYear(); S.view = 'map'; S.place = [...ids]; }); };
export const openEvent = e => show(() => { S.event = e.id; S.view = 'map'; if (S.year < Math.floor(e.years[0]) || S.year > Math.max(e.years[1], Math.floor(e.years[0]) + 1)) toYear(Math.floor(e.years[0])); });
export const openTrade = k => show(() => { S.view = 'trades'; S.trade = k; });
export const openNotable = n => show(() => { S.view = 'map'; S.notable = n.q; const A = atlas(), y = Math.max(A.first, Math.min(A.last, n.born + 30)); toYear(y); });
export const openBooklet = (id, page = 0) => { clear(); S.view = 'booklets'; S.booklet = id; S.page = page; S.search = false; S.playing = false; S.media = null; write(true); };
export const close = () => { clear(); write(true); };
export const look = (items, k = 0) => { S.media = { items, k }; };
let anim;
export function toYear(y) { const A = atlas(); y = Math.max(A.first, Math.min(A.last, y)); cancelAnimationFrame(anim); if (calm) { S.year = y; return; } const y0 = S.year, t0 = performance.now(), d = Math.min(1400, 350 + Math.abs(y - y0) * 5), f = t => { const u = Math.min(1, (t - t0) / d), e = u < .5 ? 4 * u ** 3 : 1 - (-2 * u + 2) ** 3 / 2; S.year = y0 + (y - y0) * e; if (u < 1) anim = requestAnimationFrame(f); else write(); }; anim = requestAnimationFrame(f); }
export const stopYear = () => cancelAnimationFrame(anim);
