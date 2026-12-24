<script>
  import { Map as Chart } from 'maplibre-gl';
  import { onMount, untrack } from 'svelte';
  import { S, calm, panel, small, pick, stopYear, isOpen, openPlace, write } from '../state.svelte.js';
  import { atlas, hearth } from '../model.svelte.js';
  import { noteOf } from '../lib/history.js';
  import { addBorders } from './borders.js';
  import { draw, extent, bounds } from './ink.js';
  import { present } from './bubbles.js';
  import { style, Z_PLAN } from './style.js';
  import { t, locale } from '../../i18n/index.svelte.js';
  let { ready, visible } = $props();
  const A = atlas();
  let box, canvas, g, map = $state.raw(null), loaded = $state(false), over = $state(null), wide = $state(0), france = $state(false), broken = $state(''), offline = $state(false);
  let last = null, until = 0, loop = 0, drawing = false, frame = 0, firstTime = true, trace = 0, t0 = 0, coverT0 = 0, borders = null, names = [], seas = [], states = [];
  const base = $derived(S.view !== 'map' || S.zoom < Z_PLAN ? 'engraving' : S.base === 'auto' ? (S.zoom < 10.4 ? 'engraving' : france && S.zoom < 12.6 ? 'cassini' : 'modern') : S.base === 'cassini' && !france ? 'modern' : S.base);
  const hasFrance = A.places.some(l => l.country === 'FR');
  function moved() { S.zoom = map.getZoom(); const { lng, lat } = map.getCenter(); france = hasFrance && lat > 42 && lat < 51.2 && lng > -5 && lng < 8.3 && A.places.some(l => l.country === 'FR' && Math.abs(l.lon - lng) < .45 && Math.abs(l.lat - lat) < .3); wake(); }
  const TOP = () => small() ? 0 : 78, BOTTOM = () => small() ? 0 : 150;
  const pad = () => small() ? { top: 120, bottom: isOpen() ? Math.round(S.h * .54) + 50 : 150, left: 44, right: 44 } : { top: 78 + (S.person ? 70 : 58), bottom: 150 + (S.person ? 80 : 58), left: 28 + (S.person ? 110 : 60), right: panel() + 28 + (S.person ? 110 : 60) };
  const wake = (ms = 0) => { until = Math.max(until, performance.now() + ms); if (!loop && !drawing && visible) loop = requestAnimationFrame(image); };
  /* town names come with the vector tiles, already in the reader's language when it exists */
  function gather() {
    const L = locale(), nm = p => p['name:' + L] || p['name_' + L] || p.name, out = new Map(), z = map.getZoom(), sea = new Map(), nat = new Map();
    for (const f of map.querySourceFeatures('names', { sourceLayer: 'place' })) { const p = f.properties, [lon, lat] = f.geometry.coordinates, n = nm(p); if (!n) continue; if (p.class === 'country') { nat.set(n, { name: n, lon, lat, area: 4e11 / (p.rank || 3) }); continue; } if (!['city', 'town', 'village'].includes(p.class)) continue; const k = n + lon.toFixed(1); if (!out.has(k)) out.set(k, { name: n, lon, lat, rank: p.rank || 20, big: (p.rank || 20) < 5 }); }
    for (const f of map.querySourceFeatures('names', { sourceLayer: 'water_name' })) { if (f.geometry.type !== 'Point' || !['ocean', 'sea', 'bay'].includes(f.properties.class)) continue; const n = nm(f.properties), [lon, lat] = f.geometry.coordinates; if (n && !sea.has(n)) sea.set(n, { name: n, lon, lat }); }
    names = [...out.values()].sort((a, b) => a.rank - b.rank).slice(0, S.view === 'cover' ? 16 : z < 6 ? 34 : 60); seas = [...sea.values()].slice(0, 14); const old = borders?.states(L) || []; states = S.year < 1990 && S.borders ? old : [...nat.values()]; wake(300);
  }
  function image(now) {
    loop = 0; if (!map || !visible) return; drawing = true; const cover = S.view === 'cover', want = !cover && !small() ? 1 : 0;
    if (firstTime || calm) { frame = want; firstTime = false; } frame += (want - frame) * .1; if (Math.abs(want - frame) < .002) frame = want;
    if (cover && S.playing) { // the family converges
      if (!coverT0) coverT0 = now; const u = Math.min(1, (now - coverT0) / 17000), a = Math.max(A.T[1], A.first), b = Math.min(1968, A.last); S.year = a + (b - a) * (u < .9 ? u * 1.03 : .927 + (u - .9) * .73); if (u >= 1) S.playing = false; wake(300);
    }
    if (S.person && trace < 1) { trace = calm ? 1 : Math.min(1, (now - t0) / 1700); wake(100); }
    const plan = base !== 'engraving'; borders?.show(S.year, S.borders && !cover && S.year < 2000, plan ? .6 : 1);
    last = draw(g, { A, map, w: S.w, h: S.h, dpr: Math.min(2, devicePixelRatio), year: S.year, side: S.side, person: S.person ? A.get(S.person) : null, hover: S.hover, frame, right: panel(), top: TOP(), bottom: BOTTOM(), trace, cover, narrow: small(), plan, event: S.event ? noteOf(S.event, A) : null, notable: S.notable ? A.notables.find(n => n.q === S.notable) : null, over, calm, names, seas, states: cover ? [] : states });
    if (last.moving || frame !== want) wake(120); drawing = false; if (now < until) loop = requestAnimationFrame(image);
  }
  const fit = (b, d = 1700, z = 10.6) => map.fitBounds(b, { padding: pad(), maxZoom: z, duration: calm ? 0 : d, essential: true });
  function whole(s, d = 1800) { if (!map) return; const b = extent(A, s); wide = map.cameraForBounds(b, { padding: pad(), maxZoom: 9.4 })?.zoom ?? 0; fit(b, d, 9.4); }
  function coverView(d) { const b = A.sides.map(s => extent(A, s, .06, .94)), v = [[Math.min(...b.map(x => x[0][0])), Math.min(...b.map(x => x[0][1]))], [Math.max(...b.map(x => x[1][0])), Math.max(...b.map(x => x[1][1]))]]; map.fitBounds(v, { padding: small() ? { top: 60, left: 30, right: 30, bottom: Math.round(S.h * .5) } : { top: 90, bottom: 90, left: Math.round(S.w * .42), right: 90 }, maxZoom: 7.2, duration: calm ? 0 : d }); }
  function follow(p) { const ids = A.path(p, S.side).map(hearth).filter(i => i != null); if (ids.length) fit(bounds(A, ids), 1700, 10.2); }
  let touched = false;
  function centre() { const [p, q] = bounds(A, S.place), keep = touched; touched = false; map.easeTo({ center: [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2], zoom: keep ? Math.max(S.zoom, 3) : 10.2, offset: small() ? [0, -(S.h * .54 - 104) / 2] : [-panel() / 2, -36], duration: calm ? 0 : 1100 }); }
  function reach(e) { if (!e?.circles.length) return whole(S.side); const d = []; for (const [x, y, r] of e.circles) { const a = Math.min(r, 700) / 111, b = a / Math.cos(y * Math.PI / 180); d.push([x - b, y - a], [x + b, y + a]); } const xs = d.map(p => p[0]), ys = d.map(p => p[1]); fit([[Math.max(-170, Math.min(...xs)), Math.min(...ys)], [Math.min(175, Math.max(...xs)), Math.max(...ys)]], 1700, 9.4); }
  const toNotable = q => { const l = A.places[A.towns.get(A.notables.find(n => n.q === q).town)[0]]; map.easeTo({ center: [l.lon, l.lat], zoom: 8.2, offset: small() ? [0, -(S.h * .54 - 104) / 2] : [-panel() / 2, -36], duration: calm ? 0 : 1400 }); };
  onMount(() => {
    g = canvas.getContext('2d');
    try { map = new Chart({ container: box, style: style(), center: [4, 47], zoom: 4, minZoom: 1.5, maxZoom: 17, transformRequest: url => url.startsWith('https://tile.openstreetmap.org/') ? { url, referrerPolicy: 'origin' } : { url }, attributionControl: false, dragRotate: false, pitchWithRotate: false, renderWorldCopies: false, fadeDuration: 0, touchPitch: false }); } catch { offline = true; return; }
    window.__map = map; map.touchZoomRotate.disableRotation(); map.keyboard.disableRotation(); map.on('move', moved);
    map.on('error', e => { if (e.sourceId === 'cassini' || e.sourceId === 'modern') broken = e.sourceId; }); map.on('idle', gather); let q; map.on('sourcedata', e => { if (['names', 'history'].includes(e.sourceId)) { clearTimeout(q); q = setTimeout(gather, 220); } });
    const begin = () => { if (loaded) return; borders = addBorders(map); loaded = true; moved(); if (S.view === 'cover') { coverView(0); if (!calm) { S.year = Math.max(A.T[1], A.first); setTimeout(() => { if (S.view === 'cover') { coverT0 = 0; S.playing = true; wake(); } }, 900); } else S.year = A.opening(S.side); } else if (S.person) follow(A.get(S.person)); else if (S.event) reach(noteOf(S.event, A)); else if (S.notable) toNotable(S.notable); else if (S.place) centre(); else whole(S.side, 0); wake(); };
    /* 'style.load' and not 'load': the drawing does not wait for the last tile */
    map.once('style.load', begin);
    const nearest = (e, r) => S.view === 'cover' || !last ? null : last.round.filter(q => q.n).map(q => [q, Math.hypot(q.x - e.point.x, q.y - e.point.y) - q.r]).filter(x => x[1] < r).sort((x, y) => Math.max(0, x[1]) - Math.max(0, y[1]) || x[0].r - y[0].r)[0]?.[0];
    map.on('mousemove', e => { const q = S.person ? null : nearest(e, 5), m = q ? q.m : null; if (m !== over) over = m; box.style.cursor = q ? 'pointer' : ''; }); map.on('mouseout', () => over = null);
    map.on('click', e => { if (S.view === 'cover') return; const q = nearest(e, matchMedia('(pointer:coarse)').matches ? 18 : 9); if (!q) return; over = null; const who = present(A, q.s, last.G, q.m, S.year); if (who.length === 1) return pick(who[0], true); touched = true; openPlace(q.c.l); });
    const ro = new ResizeObserver(() => { const d = Math.min(2, devicePixelRatio); canvas.width = innerWidth * d; canvas.height = innerHeight * d; wake(); }); ro.observe(document.documentElement);
    return () => { cancelAnimationFrame(loop); ro.disconnect(); map.remove(); };
  });
  $effect(() => { S.year; S.hover; S.place; base; S.borders; S.w; S.h; ready; over; wake(); });
  $effect(() => { if (visible) wake(); }); $effect(() => { locale(); if (loaded) untrack(gather); });
  let before = { view: 'cover', side: null, person: null, place: '', event: null, notable: null };
  $effect(() => {
    const { view, side, person, event, notable } = S, place = S.place ? S.place.join() : ''; if (!loaded) return;
    untrack(() => {
      if (person !== before.person || side !== before.side) { trace = 0; t0 = performance.now(); }
      if (view === 'cover' && before.view !== 'cover') { coverView(1600); coverT0 = 0; if (!calm) { S.year = Math.max(A.T[1], A.first); S.playing = true; } }
      else if (view === 'map') { const back = before.view !== 'map'; if (person && (person !== before.person || back)) follow(A.get(person)); else if (place && (place !== before.place || back)) centre(); else if (event && event !== before.event) reach(noteOf(event, A)); else if (notable && notable !== before.notable) toNotable(notable); else if (!person && !place && !event && !notable && (before.view === 'cover' || side !== before.side)) whole(side); }
      before = { view, side, person, place, event, notable }; wake(1500);
    });
  });
  $effect(() => { if (!loaded) return; broken = ''; map.setLayoutProperty('cassini', 'visibility', base === 'cassini' ? 'visible' : 'none'); map.setLayoutProperty('modern', 'visibility', base === 'modern' ? 'visible' : 'none'); });
</script>
<div class="all" class:hidden={!visible} aria-hidden={!visible}>
  <div class="map" bind:this={box}></div>
  <canvas bind:this={canvas} role="img" aria-label={t('Map of the places where the ancestors lived in {y}', { y: Math.round(S.year) })}></canvas>
  {#if offline}<p class="offline">{t('This browser cannot draw the map (WebGL is off). Every other view works.')}</p>{/if}
  {#if S.view === 'map'}
    <div class={['credit', { high: small() && isOpen() }]}>
      {#if base === 'cassini'}Cassini · BnF / IGN{:else}<a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">© OpenStreetMap</a>{/if}{#if broken}&nbsp;· {t('Map partly unavailable')}{/if}
    </div>
    {#if !(small() && isOpen())}
      <div class="tools" style:right="{panel() + (small() ? 16 : 46)}px">
        <button class="link" aria-pressed={S.borders} onclick={() => { S.borders = !S.borders; gather(); }}>{S.borders ? t('Hide the borders of the time') : t('Show the borders of the time')}</button>
        {#if S.zoom >= Z_PLAN}<br><select aria-label={t('Background')} bind:value={S.base}><option value="auto">{t('Automatic background')}</option><option value="engraving">{t('Engraved map')}</option>{#if hasFrance}<option value="cassini">{t('Cassini map, 18th century')}</option>{/if}<option value="modern">{t('Today’s map')}</option></select>{/if}
        {#if !isOpen() && Math.abs(S.zoom - wide) > .3}<br><button class="link" onclick={() => { S.base = 'auto'; whole(S.side); }}>{t('See everything')}</button>{/if}
      </div>
    {/if}
  {/if}
</div>
<style>
  .all{position:fixed;inset:0;transition:opacity .3s,visibility 0s}
  .hidden{opacity:0;visibility:hidden;transition:opacity .3s,visibility 0s .3s}
  .map{position:absolute;inset:0;background:#E8EAE1}
  canvas{position:absolute;inset:0;width:100%;height:100%;pointer-events:none}
  .tools,.credit{position:absolute;z-index:2;background:#faf5e9ed;border-radius:3px;padding:4px 8px;font:500 16px/1.4 "Alegreya Sans"}
  .tools{bottom:168px;text-align:right}.tools button{padding:5px 0}
  select{font:inherit;color:var(--b);background:transparent;border:0;cursor:pointer;padding:4px 0}
  .credit{left:40px;bottom:162px;font-size:14px}
  .offline{position:absolute;left:50%;top:40%;transform:translate(-50%,-50%);max-width:30ch;text-align:center}
  @media(max-width:760px){.credit{left:10px;bottom:132px;font-size:13px}.credit.high{bottom:calc(54dvh + 4px)}.tools{bottom:156px;max-width:80vw}}
</style>
