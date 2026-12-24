<script>
  /* Look at a document: the whole screen; wheel or fingers to come closer, arrows for the next one. */
  import { S, pick, small, calm } from './state.svelte.js';
  import { atlas, fullName } from './model.svelte.js';
  import { large, thumb } from './lib/media.svelte.js';
  import { titleOfMedia } from './lib/words.js';
  import { t } from '../i18n/index.svelte.js';
  import { fade } from 'svelte/transition';
  const A = $derived(atlas()), run = $derived(S.media && A ? S.media.items.flatMap(d => A.media[d].pages.map((p, i) => ({ d, i, p, n: A.media[d].pages.length, w: p.w || 1000, h: p.h || 1400 }))) : []);
  let j = $state(0), s = $state(1), x = $state(0), y = $state(0), live = $state(false), done = $state(false), box = $state(), strip = $state(), slip = $state(0);
  const c = $derived(run[Math.min(j, run.length - 1)]), m = $derived(c && A.media[c.d]), who = $derived(m ? (m.people || []).map(A.get).filter(p => p && !p.living) : []);
  $effect(() => { const v = S.media; if (v) j = Math.max(0, run.findIndex(q => q.d === v.items[v.k])); });
  $effect(() => { c?.p.id; s = 1; x = y = 0; done = false; });
  $effect(() => { j; strip?.querySelector('[aria-current]')?.scrollIntoView({ block: 'nearest', inline: 'center', behavior: calm ? 'auto' : 'smooth' }); });
  const step = k => { const n = j + k; if (n >= 0 && n < run.length) j = n; }, shut = () => S.media = null;
  const W = $derived(S.w), H = $derived(S.h - (run.length > 1 ? 96 : 0)), base = $derived(c ? Math.min((W - (small() ? 0 : 120)) / c.w, (H - (small() ? 120 : 110)) / c.h, 1.6) : 1), lw = $derived(c ? c.w * base : 0), lh = $derived(c ? c.h * base : 0), max = $derived(Math.max(4, 2.5 / base));
  const bound = () => { const ex = Math.max(0, (lw * s - W) / 2 + 40), ey = Math.max(0, (lh * s - H) / 2 + 60); x = Math.max(-ex, Math.min(ex, x)); y = Math.max(-ey, Math.min(ey, y)); };
  function zoom(k, cx, cy) { const r = box.getBoundingClientRect(), px = cx - r.left - r.width / 2, py = cy - r.top - r.height / 2, n = Math.max(1, Math.min(max, s * k)), q = n / s; x = px - (px - x) * q; y = py - (py - y) * q; s = n; if (s === 1) x = y = 0; else bound(); }
  const P = new Map(); let d0 = 0, p0 = null, lastTap = 0; const gap = () => { const [a, b] = [...P.values()]; return Math.hypot(a.x - b.x, a.y - b.y); };
  function down(e) { if (e.button) return; P.set(e.pointerId, { x: e.clientX, y: e.clientY }); try { box.setPointerCapture(e.pointerId); } catch { } live = true; if (P.size === 2) { d0 = gap(); p0 = null; slip = 0; } else p0 = { x: e.clientX, y: e.clientY, t: performance.now() }; }
  function move(e) { const q = P.get(e.pointerId); if (!q) return; const dx = e.clientX - q.x, dy = e.clientY - q.y; q.x = e.clientX; q.y = e.clientY; if (P.size === 2) { const d = gap(), [a, b] = [...P.values()]; zoom(d / d0, (a.x + b.x) / 2, (a.y + b.y) / 2); d0 = d; return; } if (s > 1) { x += dx; y += dy; bound(); } else if (p0) slip = e.clientX - p0.x; }
  function up(e) { if (!P.delete(e.pointerId)) return; live = false; if (P.size) return; const g = slip; slip = 0; if (!p0) return; const tap = performance.now() - p0.t < 350 && Math.hypot(e.clientX - p0.x, e.clientY - p0.y) < 8; if (s === 1 && Math.abs(g) > Math.min(90, W * .14)) return step(g < 0 ? 1 : -1); if (tap) { const n = performance.now(); if (n - lastTap < 320) { lastTap = 0; if (s > 1) { s = 1; x = y = 0; } else zoom(Math.max(2.2, 1 / base), e.clientX, e.clientY); return; } lastTap = n; const r = document.querySelector('.pic')?.getBoundingClientRect(); if (r && s === 1 && (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom)) shut(); } }
  const key = e => { if (!S.media) return; if (e.key === 'Escape') { e.stopImmediatePropagation(); shut(); } else if (e.key === 'ArrowRight') step(1); else if (e.key === 'ArrowLeft') step(-1); else if (e.key === '+' || e.key === '=') zoom(1.5, W / 2, H / 2); else if (e.key === '-') zoom(1 / 1.5, W / 2, H / 2); else return; e.preventDefault(); };
  const open = p => { shut(); if (S.booklet) S.person = p.id; else pick(p); };
</script>
<svelte:window onkeydowncapture={key}/>
{#if S.media && c}
<div class="dark" role="dialog" aria-label={titleOfMedia(A, m)} transition:fade={{ duration: 220 }}>
  {#if c.p.ext === 'pdf'}<iframe class="pdf" src={large(c.p)} title={titleOfMedia(A, m)}></iframe>
  {:else}<!-- svelte-ignore a11y_no_static_element_interactions --><div class="view" class:run={run.length > 1} bind:this={box} onwheel={e => { e.preventDefault(); live = true; zoom(Math.exp(-e.deltaY * (e.ctrlKey ? .012 : .0022)), e.clientX, e.clientY); }} onpointerdown={down} onpointermove={move} onpointerup={up} onpointercancel={up} style:cursor={s > 1 ? 'grab' : 'zoom-in'}>
    {#key c.p.id}<div class="pic" class:live style="width:{lw}px;height:{lh}px;transform:translate({x + slip}px,{y}px) scale({s})" in:fade={{ duration: 200 }}>{#if !done && thumb(c.p)}<img src={thumb(c.p)} alt="" draggable="false">{/if}<img src={large(c.p)} alt={titleOfMedia(A, m)} draggable="false" onload={() => done = true} style:opacity={done ? 1 : 0}></div>{/key}
  </div>{/if}
  <div class="legend" class:faint={s > 1.05}><p>{titleOfMedia(A, m)}{#if c.n > 1}<span>, {t('page {a} of {b}', { a: c.i + 1, b: c.n })}</span>{/if}</p>{#if who.length}<p class="who">{#each who.slice(0, small() ? 2 : 4) as p (p.id)}<button class="link" onclick={() => open(p)}>{fullName(p)}</button>{/each}</p>{/if}</div>
  {#if run.length > 1}<div class="thumbs" bind:this={strip}>{#each run as q, i (i)}<button aria-label={t('Document {n}', { n: i + 1 })} aria-current={i === j ? 'true' : undefined} onclick={() => j = i}>{#if thumb(q.p)}<img src={thumb(q.p)} alt="" loading="lazy">{:else}PDF{/if}</button>{/each}</div>
    {#if !small()}<button class="ar l" onclick={() => step(-1)} disabled={j === 0} aria-label={t('Previous')}><svg width="34" height="34" viewBox="0 0 24 24" aria-hidden="true"><path d="M15 4 7 12l8 8" fill="none" stroke="currentColor" stroke-width="1.2"/></svg></button><button class="ar r" onclick={() => step(1)} disabled={j === run.length - 1} aria-label={t('Next')}><svg width="34" height="34" viewBox="0 0 24 24" aria-hidden="true"><path d="m9 4 8 8-8 8" fill="none" stroke="currentColor" stroke-width="1.2"/></svg></button>{/if}{/if}
  <button class="shut" onclick={shut} aria-label={t('Close')}><svg width="26" height="26" viewBox="0 0 24 24" aria-hidden="true"><path d="m5 5 14 14M19 5 5 19" stroke="currentColor" stroke-width="1.4" fill="none"/></svg></button>
</div>
{/if}
<style>
  .dark{position:fixed;inset:0;z-index:30;background:#1F1C18;color:#EFE8D8;user-select:none;-webkit-user-select:none}
  .pdf{position:absolute;inset:60px 5% 110px;width:90%;height:calc(100% - 200px);border:0;background:#fff}
  .view{position:absolute;inset:0;display:grid;place-items:center;overflow:hidden;touch-action:none;padding-bottom:70px}.view.run{bottom:96px;padding-bottom:62px}
  .pic{position:relative;transition:transform .32s cubic-bezier(.2,.7,.2,1);will-change:transform;flex:none}.pic.live{transition:none}.pic img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;transition:opacity .25s;-webkit-user-drag:none}
  .legend{position:absolute;left:0;right:0;bottom:22px;text-align:center;padding:0 80px;line-height:1.35;transition:opacity .25s;pointer-events:none;text-wrap:balance}.run~.legend{bottom:106px}.faint{opacity:0}.legend span,.who{color:#BDB29C}.who{font-size:18px}.who button{pointer-events:auto;padding:4px 0;text-decoration-color:rgba(239,232,216,.35)}.who button+button{margin-left:22px}
  .thumbs{position:absolute;left:0;right:0;bottom:0;height:96px;display:flex;gap:8px;overflow-x:auto;padding:8px max(20px,calc(50vw - 420px)) 16px;scrollbar-width:none}.thumbs button{flex:0 0 auto;opacity:.5;transition:opacity .25s}.thumbs button:first-child{margin-left:auto}.thumbs button:last-child{margin-right:auto}.thumbs img{height:72px;width:auto;max-width:110px;object-fit:cover;display:block}.thumbs button:hover,.thumbs [aria-current]{opacity:1}
  .shut{position:absolute;right:14px;top:12px;width:48px;height:48px;display:grid;place-items:center}.ar{position:absolute;top:calc(50% - 90px);width:60px;height:90px;display:grid;place-items:center}.ar:disabled{opacity:.18}.l{left:6px}.r{right:6px}:focus-visible{outline-color:#EFE8D8}
  @media(max-width:760px){.legend{padding:0 20px;font-size:18px}}
</style>
