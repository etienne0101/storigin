<script>
  /* A river of trades, engraved like water on old maps: lines that follow each bank. */
  import { stack, stackOrderInsideOut, stackOffsetSilhouette } from 'd3-shape';
  import { S, small, panel, calm, openTrade, write, isOpen } from '../state.svelte.js';
  import { atlas, INK, PAPER, BLACK, BISTRE } from '../model.svelte.js';
  import { TRADE } from '../lib/trades.js';
  import { t } from '../../i18n/index.svelte.js';
  let { ready } = $props(); const A = atlas(), keys = Object.keys(TRADE), A0 = A.T[0], N = A.T[2] - A.T[0] + 1, flow = {};
  for (const s of A.sides) {
    const c = Object.fromEntries(keys.map(k => [k, new Float32Array(N)])); for (const p of A.house[s]) for (const f of p.trades || []) if (c[f]) for (let y = Math.ceil(p.life[0] + 14); y <= Math.min(p.life[1], p.life[0] + 68); y++) if (y - A0 < N && y >= A0) c[f][y - A0] += 1 / p.trades.length;
    const smooth = v => { const o = new Float32Array(N); for (let i = 0; i < N; i++) { let a = 0, w = 0; for (let j = -18; j <= 18; j++) { const g = Math.exp(-j * j / 98); if (v[i + j] !== undefined) a += v[i + j] * g; w += g; } o[i] = a / w; } return o; }, L = Object.fromEntries(keys.map(k => [k, smooth(c[k])])), D = Array.from({ length: N }, (_, i) => Object.fromEntries(keys.map(k => [k, L[k][i]])));
    flow[s] = { S: stack().keys(keys).order(stackOrderInsideOut).offset(stackOffsetSilhouette)(D), max: Math.max(1, ...D.map(d => keys.reduce((q, k) => q + d[k], 0))) };
  }
  const any = $derived(A.house[S.side].some(p => p.trades?.length)), used = $derived(keys.filter(k => A.house[S.side].some(p => p.trades?.includes(k))));
  let canvas, shown = $state(0), over = $state(null);
  const m = $derived(small() ? [52, 20] : [96, 40]), x = $derived(A.scale(S.w, ...m)), Y0 = $derived(small() ? 112 : 88), Y1 = $derived(S.h - (small() ? 150 : 158)), geo = $derived.by(() => { const f = flow[S.side], mid = (Y0 + Y1) / 2 + (small() ? 6 : 0), k = (Y1 - Y0) * .97 / f.max; return { f, y: v => mid + v * k }; });
  $effect(() => { S.side; let r, t0 = 0; shown = 0; const f = t => { t0 ||= t; shown = calm ? 1 : Math.min(1, (t - t0) / 1700); if (shown < 1) r = requestAnimationFrame(f); }; r = requestAnimationFrame(f); return () => cancelAnimationFrame(r); });
  const STEP = i => 2.2 + (i * 7 % 11) * .2;
  $effect(() => {
    ready; const w = S.w, h = S.h, d = Math.min(2, devicePixelRatio); if (canvas.width !== w * d || canvas.height !== h * d) { canvas.width = w * d; canvas.height = h * d; } const c = canvas.getContext('2d'), ink = INK[S.side], seen = S.trade || over, { f, y } = geo; c.setTransform(d, 0, 0, d, 0, 0); c.clearRect(0, 0, w, h);
    c.strokeStyle = BISTRE; c.lineWidth = .8; for (let s = Math.ceil(A0 / 100) * 100; s <= A.T[2]; s += 100) { c.globalAlpha = .2; c.beginPath(); c.moveTo(x(s), Y0 - 4); c.lineTo(x(s), h - 146); c.stroke(); }
    const x0 = x(A0 + 1), x1 = x0 + (x(A.T[2] - 2) - x0) * (1 - (1 - shown) ** 2), step = 2; c.save(); c.beginPath(); c.rect(0, 0, x1, h); c.clip(); const val = (s, px) => { const a = x.raw(px) - A0, i = Math.max(0, Math.min(N - 2, Math.floor(a))), u = a - i; return [y(s[i][0] * (1 - u) + s[i + 1][0] * u), y(s[i][1] * (1 - u) + s[i + 1][1] * u)]; }, tags = [];
    f.S.forEach((s, si) => {
      const P = []; let mx = 0, mi = 0; for (let px = x0; px <= x1 + step; px += step) { const v = val(s, px); P.push([px, v[0], v[1]]); const e = v[1] - v[0]; if (e > mx && px > Math.max(w * .04, panel() + 60) && px < w * .97) { mx = e; mi = P.length - 1; } } const dim = seen && seen !== s.key;
      if (seen === s.key) { c.globalAlpha = .13; c.fillStyle = ink; c.beginPath(); P.forEach((q, i) => i ? c.lineTo(q[0], q[1]) : c.moveTo(q[0], q[1])); for (let i = P.length; i--;) c.lineTo(P[i][0], P[i][2]); c.fill(); }
      const g = STEP(si); c.strokeStyle = ink; c.lineWidth = .75; c.globalAlpha = dim ? .22 : .72; c.beginPath(); for (let k = 1, e = g; k < 70 && e < mx / 2; k++, e += g * (1 + k * .045)) for (const r of [1, 2]) { let pen = 0; for (const q of P) { const ok = (q[2] - q[1]) / 2 > e; if (ok) { const yy = r === 1 ? q[1] + e : q[2] - e; pen ? c.lineTo(q[0], yy) : c.moveTo(q[0], yy); } pen = ok; } } c.stroke();
      c.strokeStyle = BLACK; c.lineWidth = seen === s.key ? 1.5 : .9; c.globalAlpha = dim ? .3 : .85; c.beginPath(); for (const r of [1, 2]) { let pen = 0; for (const q of P) { const ok = q[2] - q[1] > .35; if (ok) pen ? c.lineTo(q[0], q[r]) : c.moveTo(q[0], q[r]); pen = ok; } } c.stroke(); if (P[mi]) tags.push({ k: s.key, mx, q: P[mi], dim });
    });
    c.restore(); c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round'; const taken = [];
    for (const q of tags.sort((a, b) => (b.k === seen) - (a.k === seen) || b.mx - a.mx)) { if (q.mx < (small() ? 13 : 11) && q.k !== seen) continue; const s = Math.max(small() ? 16 : 17, Math.min(small() ? 30 : 46, q.mx * .36)), T = t(TRADE[q.k][0]); c.font = `${s > 26 ? 300 : 400} ${s}px Spectral`; const tw = c.measureText(T).width, cx = Math.max(panel() + tw / 2 + 12, Math.min(w - tw / 2 - 14, q.q[0])), cy = (q.q[1] + q.q[2]) / 2 + s * .04, B = [cx - tw / 2 - 5, cy - s * .55, cx + tw / 2 + 5, cy + s * .55]; if (q.k !== seen && taken.some(o => B[0] < o[2] && B[2] > o[0] && B[1] < o[3] && B[3] > o[1])) continue; taken.push(B); c.globalAlpha = Math.max(0, Math.min(1, (shown - .45) * 2.4)) * (q.dim ? .45 : 1); c.strokeStyle = PAPER; c.lineWidth = Math.max(7, s * .34); c.strokeText(T, cx, cy); c.fillStyle = BLACK; c.fillText(T, cx, cy); }
    c.globalAlpha = .8; c.strokeStyle = ink; c.lineWidth = 1.2; c.beginPath(); c.moveTo(x(S.year), Y0 - 6); c.lineTo(x(S.year), h - 138); c.stroke(); c.globalAlpha = 1;
  });
  function which(e, tol = 0) { const a = Math.round(x.raw(e.clientX)) - A0; if (a < 0 || a >= N) return null; let r = null, m = tol; for (const s of geo.f.S) { const y0 = geo.y(s[a][0]), y1 = geo.y(s[a][1]); if (y1 - y0 < .35) continue; const d = e.clientY < y0 ? y0 - e.clientY : e.clientY > y1 ? e.clientY - y1 : 0; if (d <= m) { m = d; r = s.key; if (!d) break; } } return r; }
</script>
<canvas bind:this={canvas} style:width="{S.w}px" style:height="{S.h}px" role="img" aria-label={t('The family’s trades over the centuries')} style:cursor={over ? 'pointer' : 'default'} onpointermove={e => { if (e.pointerType === 'mouse') over = which(e, 3); }} onpointerleave={() => over = null}
  onclick={e => { const k = which(e, 9); if (k) { S.year = Math.round(x.inv(e.clientX)); openTrade(k); } else if (S.trade) { S.trade = null; write(true); } }}></canvas>
{#if !any}<p class="none">{t('The tree mentions no occupation on this side. Add them to your tree and import it again.')}</p>{:else if !isOpen()}<p class="key">{t('The wider the stream, the more of them lived from the same trade that year.')}</p>{/if}
<ul class="list">{#each used as k}<li><button onclick={() => openTrade(k)}>{t(TRADE[k][0])}</button></li>{/each}</ul>
<style>
  canvas{position:fixed;inset:0;touch-action:manipulation}
  .key{position:fixed;left:28px;top:104px;width:270px;color:var(--pale);font-style:italic;pointer-events:none;line-height:1.35;text-shadow:0 0 5px var(--paper),0 0 5px var(--paper)}
  .none{position:fixed;left:50%;top:44%;transform:translate(-50%,-50%);width:min(440px,84vw);text-align:center;font-size:24px;line-height:1.35}
  .list{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)}
  @media(max-width:760px){.key{left:18px;top:112px;width:200px;font-size:17px}}
</style>
