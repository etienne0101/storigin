<script>
  import { S, small, write, stopYear, calm, isOpen, openEvent } from './state.svelte.js';
  import { atlas, INK, BLACK } from './model.svelte.js';
  import { eventsFor, during, titleOf } from './lib/history.js';
  import { t } from '../i18n/index.svelte.js';
  let { ready } = $props();
  const A = atlas(); let canvas, drag = false, lw = $state(200);
  const H = $derived(small() ? 138 : 142), m = $derived(small() ? [52, 20] : [96, 40]), x = $derived(A.scale(S.w, ...m)), y = $derived(Math.floor(S.year + .001)), n = $derived(A.count[S.side](y)), px = $derived(x(S.year));
  const event = $derived(during(A, S.side, y).sort((a, b) => (a.years[1] - a.years[0]) - (b.years[1] - b.years[0]))[0]);
  const left = $derived(px + 10 + lw > S.w - m[1] ? Math.max(4, px - 10 - lw) : Math.max(m[0], px + 10));
  $effect(() => {
    ready; const w = S.w, d = Math.min(2, devicePixelRatio); canvas.width = w * d; canvas.height = H * d; const c = canvas.getContext('2d'); c.scale(d, d);
    const base = H - 34, count = A.count[S.side], h = small() ? 34 : 42, [T0, T1, T2] = A.T; c.strokeStyle = INK[S.side];
    for (let k = m[0]; k < w - m[1]; k += 2.6) { const v = count(Math.floor(x.raw(k))) / count.max * h; if (v < .4) continue; c.globalAlpha = k <= px ? .85 : .3; c.lineWidth = k <= px ? 1.15 : .9; c.beginPath(); c.moveTo(k, base - 1); c.lineTo(k, base - 1 - v); c.stroke(); }
    c.globalAlpha = 1; c.strokeStyle = BLACK; c.lineWidth = 1; c.beginPath(); c.moveTo(m[0], base + .5); c.lineTo(w - m[1], base + .5); c.stroke();
    c.font = '400 16px Spectral'; c.textAlign = 'center'; c.fillStyle = BLACK; let lastX = -99;
    for (let y = Math.ceil(T0 / 10) * 10; y <= T2 - 2; y += 10) { const cent = y % 100 === 0, k = x(y); if (y < T1 && !cent) continue; c.globalAlpha = cent ? 1 : y % 50 === 0 ? .7 : .35; c.beginPath(); c.moveTo(k, base); c.lineTo(k, base + (cent ? 9 : y % 50 === 0 ? 7 : 4)); c.stroke(); if ((cent || (y % 50 === 0 && !small())) && k - lastX > 46) { c.globalAlpha = cent ? 1 : .7; c.fillText(y, k, base + 25); lastX = k; } }
    for (const f of eventsFor(A, S.side)) { const k = x(f.years[0]); if (k < m[0] || k > w - m[1]) continue; const on = f === event || f.id === S.event, s = on ? 5.5 : 3.4; c.globalAlpha = 1; c.fillStyle = on ? INK[S.side] : '#F6F1E6'; c.strokeStyle = BLACK; c.lineWidth = 1; c.beginPath(); c.moveTo(k, base - s + .5); c.lineTo(k + s, base + .5); c.lineTo(k, base + s + .5); c.lineTo(k - s, base + .5); c.closePath(); c.fill(); c.stroke(); }
    c.globalAlpha = 1; c.strokeStyle = INK[S.side]; c.lineWidth = 1.6; c.beginPath(); c.moveTo(px, 4); c.lineTo(px, base + 10); c.stroke();
  });
  const move = e => { S.year = Math.round(x.inv(e.clientX)); write(); };
  $effect(() => { if (!S.playing || S.view === 'cover') return; let raf, p = performance.now(); const f = t => { S.year = Math.min(A.last, S.year + (t - p) / 1000 * 13); p = t; if (S.year >= A.last) { S.playing = false; write(); } else raf = requestAnimationFrame(f); }; raf = requestAnimationFrame(f); return () => cancelAnimationFrame(raf); });
  function play() { stopYear(); if (S.playing) { S.playing = false; S.year = Math.round(S.year); write(); } else { if (S.year > A.last - 15) S.year = Math.max(A.first, A.T[1]); S.playing = true; } }
  const key = e => { const k = { ArrowLeft: -1, ArrowRight: 1, PageDown: -10, PageUp: 10, ArrowDown: -1, ArrowUp: 1 }[e.key]; if (k) { e.preventDefault(); S.playing = false; S.year = Math.max(A.first, Math.min(A.last, Math.round(S.year) + k)); write(); } };
</script>
<div class="ruler" class:covered={small() && isOpen()} style:height="{H}px">
  <canvas bind:this={canvas} style:height="{H}px" aria-hidden="true"></canvas>
  <div class="grip" role="slider" tabindex="0" aria-label={t('Year')} aria-valuemin={A.first} aria-valuemax={A.last} aria-valuenow={y} aria-valuetext="{y}, {t('{n} alive', { n })}" onkeydown={key}
    onpointerdown={e => { drag = true; stopYear(); S.playing = false; try { e.currentTarget.setPointerCapture(e.pointerId); } catch { } move(e); }} onpointermove={e => drag && move(e)} onpointerup={() => drag = false} onpointercancel={() => drag = false}></div>
  <p class="year" bind:clientWidth={lw} style:transform="translateX({left}px)"><b>{y}</b>{#if event && !S.playing}<button class="link" onclick={() => openEvent(event)}>{titleOf(event)}</button>{:else if event}<em>{titleOf(event)}</em>{:else}<span>{t('{n} alive', { n })}</span>{/if}</p>
  <button class="play" onclick={play} aria-label={S.playing ? t('Stop time') : t('Let the years go by')}><svg width="30" height="30" viewBox="0 0 30 30" aria-hidden="true">{#if S.playing}<path d="M10 7v16M20 7v16" stroke="currentColor" stroke-width="2" fill="none"/>{:else}<path d="M9 5.5v19L24.5 15z" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/>{/if}</svg></button>
</div>
<style>
  .ruler{position:fixed;left:0;right:0;bottom:0;z-index:5;touch-action:none;transition:transform .4s}
  canvas{position:absolute;inset:0;width:100%}
  .grip{position:absolute;inset:0;cursor:ew-resize;touch-action:none}
  .year{position:absolute;left:0;top:-2px;display:flex;align-items:baseline;gap:12px;pointer-events:none;white-space:nowrap;line-height:1}
  b{font-weight:300;font-size:50px;letter-spacing:-.02em;font-variant-numeric:lining-nums tabular-nums}
  span{font-size:18px}
  .year button,em{font-size:19px;pointer-events:auto;padding:6px 0;font-style:italic}.year button{color:var(--b)}
  .play{position:absolute;left:28px;bottom:30px;width:48px;height:48px;display:grid;place-items:center start;color:var(--b)}
  @media(max-width:760px){.ruler{background:linear-gradient(transparent,var(--paper) 26%)}.play{left:12px;bottom:26px;width:44px}b{font-size:44px}.covered{transform:translateY(110%)}}
</style>
