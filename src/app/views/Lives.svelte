<script>
  import { S, small, panel, pick, calm, onLeft } from '../state.svelte.js';
  import { atlas, INK, BLACK, BISTRE, alive, shortName, years } from '../model.svelte.js';
  import { value } from '../../core/dates.js';
  import { t } from '../../i18n/index.svelte.js';
  let { ready } = $props(); const A = atlas(); let canvas, raf, focus = $state(null), target = null, shown = 0, t0 = 0, drag = false;
  const people = $derived([...A.branch[S.side].lives].sort((a, b) => a.life[0] - b.life[0])), m = $derived(small() ? [52, 20] : [96, 40]), x = $derived(A.scale(S.w, ...m)), Y0 = $derived(small() ? 112 : 92), H = $derived(small() && S.person ? S.h * .46 - Y0 - 14 : S.h - Y0 - 148);
  /* a magnifying glass: the lines spread around the point you aim at */
  const rows = $derived.by(() => { const n = people.length, f = focus ?? n * .55, L = small() ? 26 : 25, w = small() ? 3.4 : 4.6; let s = 0; const v = new Float32Array(n); for (let i = 0; i < n; i++) { v[i] = L * Math.exp(-(((i + .5 - f) / w) ** 2) / 2); s += v[i]; } const base = Math.max(.2, Math.min(24, (H - s) / n)), y = new Float32Array(n + 1); for (let i = 0; i < n; i++) y[i + 1] = y[i] + base + v[i]; const k = Math.min(1, H / y[n]) || 1; for (let i = 0; i <= n; i++) y[i] = Y0 + y[i] * k; return y; });
  $effect(() => { const s = S.person, i = s ? people.findIndex(p => p.id === s) : -1; if (i >= 0) aim(i + .5); else if (focus === null) { const k = people.findIndex(p => p.life[0] > S.year - 25); focus = k < 0 ? people.length / 2 : k; } });
  function aim(f) { target = Math.max(0, Math.min(people.length, f)); if (calm) { focus = target; return; } cancelAnimationFrame(raf); const p = () => { focus += (target - focus) * .2; if (Math.abs(target - focus) > .02) raf = requestAnimationFrame(p); else focus = target; }; p(); }
  $effect(() => { S.side; t0 = 0; shown = 0; let r; const f = t => { if (!t0) t0 = t; shown = calm ? 1 : Math.min(1, (t - t0) / 1600); draw(); if (shown < 1) r = requestAnimationFrame(f); }; r = requestAnimationFrame(f); return () => cancelAnimationFrame(r); });
  $effect(() => { S.year; S.person; rows; ready; S.w; S.h; draw(); });
  function draw() {
    if (!canvas) return; const d = Math.min(2, devicePixelRatio); if (canvas.width !== S.w * d || canvas.height !== S.h * d) { canvas.width = S.w * d; canvas.height = S.h * d; }
    const c = canvas.getContext('2d'), ink = INK[S.side], y = S.year, pan = panel(), gl = onLeft(), right = S.w - (gl ? 0 : pan) - 16; c.setTransform(d, 0, 0, d, 0, 0); c.clearRect(0, 0, S.w, S.h); c.save(); c.beginPath(); c.rect(gl ? pan : 0, 0, S.w - pan, S.h); c.clip();
    c.strokeStyle = BISTRE; c.lineWidth = .8; for (let s = Math.ceil(A.T[0] / 100) * 100; s <= A.T[2]; s += 100) { c.globalAlpha = .22; c.beginPath(); c.moveTo(x(s), Y0 - 4); c.lineTo(x(s), S.h - 146); c.stroke(); } const front = A.T[0] + shown * (A.T[2] - A.T[0] + 20);
    people.forEach((p, i) => {
      const h = rows[i + 1] - rows[i], my = (rows[i + 1] + rows[i]) / 2, a = x(p.life[0]), b = x(Math.min(p.life[1], front)); if (p.life[0] > front) return; const on = alive(p, y), sel = S.person === p.id, big = h > 9;
      c.globalAlpha = sel ? 1 : on ? .95 : big ? .5 : .36; c.strokeStyle = ink; c.lineWidth = sel ? 3 : Math.min(big ? 2 : 1.1, Math.max(.7, h * .8)); if (!p.life[2] && h > 2.4) c.setLineDash([2, 3.5]); c.beginPath(); c.moveTo(a, my); c.lineTo(Math.max(a + 1, b), my); c.stroke(); c.setLineDash([]);
      if (big) for (const u of p.unions || []) if (u.date) { const k = x(value(u.date)); c.lineWidth = 1.4; c.beginPath(); c.moveTo(k, my - 5); c.lineTo(k, my + 5); c.stroke(); }
      if (h > 11.5) { const k = Math.min(18, h * .8), s = shortName(p), dt = years(p); c.font = `${sel ? 500 : 400} ${k.toFixed(1)}px Spectral`; c.globalAlpha = Math.min(1, (h - 11) / 5); c.fillStyle = BLACK; c.textBaseline = 'middle'; const tw = c.measureText(s).width, g = a - 10 - tw > 10 + (gl ? pan : 0), r = x(p.life[1]) + 10 + tw < right; if (g) { c.textAlign = 'right'; c.fillText(s, a - 10, my); if (k > 14 && !small() && r) { c.textAlign = 'left'; c.globalAlpha *= .75; c.font = `400 ${(k * .9).toFixed(1)}px Spectral`; c.fillText(dt, x(p.life[1]) + 10, my); } } else if (r) { c.textAlign = 'left'; c.fillText(s, x(p.life[1]) + 10, my); } else { c.textAlign = 'right'; c.fillText(s, right, my - h * .45); } }
    });
    c.globalAlpha = .8; c.strokeStyle = ink; c.lineWidth = 1.2; c.beginPath(); c.moveTo(x(y), Y0 - 6); c.lineTo(x(y), S.h - 138); c.stroke(); c.restore(); c.globalAlpha = 1;
  }
  const rank = py => { let a = 0, b = people.length; while (a < b) { const k = (a + b) >> 1; if (rows[k + 1] < py) a = k + 1; else b = k; } return Math.min(people.length - 1, a); }; let py0 = 0, moved = 0;
  const follow = e => aim((e.clientY - Y0) / Math.min(H, rows[people.length] - Y0) * people.length);
</script>
<canvas bind:this={canvas} style:width="{S.w}px" style:height="{S.h}px" aria-label={t('The lives of the ancestors, from birth to death')}
  onpointerdown={e => { py0 = e.clientY; moved = 0; drag = true; if (e.pointerType !== 'mouse') try { e.currentTarget.setPointerCapture(e.pointerId); } catch { } }}
  onpointermove={e => { if (e.pointerType === 'mouse') follow(e); else if (drag) { moved += Math.abs(e.clientY - py0); py0 = e.clientY; follow(e); } }}
  onpointerup={e => { drag = false; if (moved < 12) { const i = rank(e.clientY); if (rows[i + 1] - rows[i] > 8) pick(people[i], true); else follow(e); } }}></canvas>
{#if !S.person}<p class="key">{t('Solid line: both dates are in the tree. Dotted: at least one is estimated.')}</p>{/if}
<style>canvas{position:fixed;inset:0;touch-action:none;cursor:crosshair}.key{position:fixed;right:28px;bottom:152px;font:500 16px "Alegreya Sans";color:var(--pale);background:var(--paper);padding:2px 6px;pointer-events:none}@media(max-width:760px){.key{display:none}}</style>
