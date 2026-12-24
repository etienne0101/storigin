<script>
  /* A booklet whose pages turn.  The text is poured once into columns the size of a page, then cut;
     the sheet being turned is made of hinged strips, so that the paper bends. */
  import { untrack } from 'svelte';
  import { S, small, calm, look, write, close, isOpen } from '../state.svelte.js';
  import { atlas, INK } from '../model.svelte.js';
  import { compose } from './compose.js';
  import { paper } from './papers.js';
  import { t, locale } from '../../i18n/index.svelte.js';
  let { ready } = $props();
  let pour, scene, mat, bar, pages = $state.raw([]), toc = $state.raw([]), k = $state(0), shift = $state(null), book = $state.raw(null), none = $state(false), laid = '';
  $effect(() => { const id = S.booklet, side = S.side; locale(); let live = true; none = false; if (untrack(() => book?.id) !== id) { book = null; pages = []; } compose(id, side).then(b => { if (live) { if (b) book = { ...b, id }; else none = true; } }).catch(e => { console.error(e); none = true; }); return () => live = false; });
  const single = $derived(small() || S.w < S.h * .95);
  const g = $derived.by(() => { const W = S.w, H = S.h; if (single) { const ph = H - 108, pw = Math.min(W - 14, ph * .78); return { pw, ph, mx: Math.max(20, pw * .075), mt: 26, mb: 46, fs: Math.max(18, Math.min(21, pw / 20.5)) }; } let ph = Math.min(H - 128, 880), pw = Math.min(ph * .735, (W - 150) / 2); ph = Math.min(ph, pw * 1.46); return { pw, ph, mx: pw * .118, mt: ph * .085, mb: ph * .105, fs: Math.max(17.5, Math.min(21, pw / 28.5)) }; });
  const tw = $derived(Math.floor(g.pw - 2 * g.mx)), th = $derived(Math.floor(g.ph - g.mt - g.mb)), GAP = 80, H2 = /^<h2/, FIG = /^<figure/;
  /* the first paragraph after a heading is not indented */
  const indent = l => l.map((h, i) => /^<p>/.test(h) && /^<p/.test(l[i - 1] || '') ? h.replace('<p>', '<p class="i">') : h), mute = h => h.replace(/ src="/g, ' data-src="');
  function flow() {
    const B = book.html.flatMap(h => { const m = /^<(ol|ul) class="(\w+)">(.*)<\/\1>$/s.exec(h); return m ? m[3].split(/(?<=<\/li>)/).map(x => `<ul class="${m[2]}">${x}</ul>`) : [h]; });
    let E = indent(B), X0, Y0; const col = r => Math.round((r.left - X0) / (tw + GAP)), lay = () => { pour.innerHTML = E.map(mute).join(''); const o = pour.getBoundingClientRect(); X0 = o.left; Y0 = o.top; return [...pour.children].map(e => [...e.getClientRects()].filter(r => r.height > .5)); };
    let R = lay(); const lh = g.fs * 1.52, range = document.createRange(), lines = (e, c) => { range.selectNodeContents(e); let a = 1e9, b = -1e9; for (const r of range.getClientRects()) if (r.height > 4 && col(r) === c) { a = Math.min(a, r.top); b = Math.max(b, r.bottom); } return b > a ? Math.max(1, Math.round((b - a) / lh)) : 0; };
    /* a picture that jumps to the next page leaves a hole: shrink it, or let the next paragraph go first */
    const again = () => { E = indent(E.map(h => h.replace('<p class="i">', '<p>'))); R = lay(); };
    if (!book.plates) for (let n = 0, i = 1; n < 80 && i < E.length - 1; i++) { if (!FIG.test(E[i]) || !R[i].length || !R[i - 1].length) continue; const a = R[i - 1].at(-1), b = R[i][0], hole = Y0 + th - a.bottom; if (col(b) <= col(a) || hole < th * .14) continue; n++; const im = pour.children[i].querySelector('img')?.getBoundingClientRect().height || 0, rest = hole - (b.height - im) - g.fs * 1.3; if (im && !/--mh/.test(E[i]) && rest > th * .3 && rest > im * .55) { E[i] = E[i].replace('style="', `style="--mh:${Math.floor(rest)}px;`); again(); } else if (/^<p/.test(E[i + 1])) { [E[i], E[i + 1]] = [E[i + 1], E[i]]; again(); } }
    const out = [], T = []; R.forEach((rs, i) => { let top = 0; for (const r of rs) { const c = col(r), h = rs.length > 1 ? lines(pour.children[i], c) * lh : r.height; if (!h) continue; (out[c] ??= []).push(`<div class="fr" style="top:${(r.top - Y0).toFixed(1)}px;height:${(h + (rs.length > 1 ? 0 : 4)).toFixed(1)}px"><div style="margin-top:${-top.toFixed(1)}px">${E[i]}</div></div>`); top += h; } if (H2.test(E[i]) && rs.length) T.push([E[i].replace(/<[^>]+>/g, ''), col(rs[0]) + 1]); });
    pour.innerHTML = ''; pages = Array.from(out, x => (x || []).join('')); toc = T.length > 14 ? T.filter((x, i) => i % Math.ceil(T.length / 14) === 0) : T;
  }
  const S1 = $derived(toc.length > 2 ? 1 : 0), last = $derived(single ? pages.length + S1 : Math.floor(pages.length / 2) + 1);
  /* page of the text (0: the cover) and position of the book */
  const from = n => n <= 0 ? 0 : Math.min(last, single ? n + S1 : Math.floor(n / 2) + 1), toPage = j => j <= 0 ? 0 : single ? Math.max(1, j - S1) : Math.max(1, 2 * j - 2);
  const esc = s => (s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;');
  const cover = () => !book ? '' : `<div class="cov" style="background-image:${paper(...book.paper).replace(/"/g, '&quot;')}"><div class="lab"><strong>${esc(book.title)}</strong>${book.sub ? `<span>${esc(book.sub)}</span>` : ''}</div><i></i></div>`;
  const frame = c => `<div class="text ${c}" style="left:${g.mx}px;top:${g.mt}px;width:${tw}px;height:${th}px">`, contents = () => S1 ? frame('toc') + toc.map(([x, n]) => `<a data-p="${n}" tabindex="0" role="link"><span>${x}</span><b>${n}</b></a>`).join('') + '</div>' : '', text = n => pages[n - 1] == null ? '' : `${frame('')}${pages[n - 1]}</div><b class="num">${n}</b>`;
  const left = j => j <= 0 ? null : j === 1 ? contents() : text(2 * j - 2), right = j => single ? j <= 0 ? cover() : S1 && j === 1 ? contents() : text(j - S1) : j <= 0 ? cover() : text(2 * j - 1), face = (h, c) => `<div class="page ${c}">${h || ''}</div>`;
  /* ——— turning ——— */
  let sheet = null, under = $state.raw(null), queue = null, anim;
  function lift(dir, target) {
    const w = g.pw, n = single ? 6 : 9, sw = w / n, front = dir > 0 ? k : target, back = dir > 0 ? target : k, F = face(right(front), 'r'), V = single ? face('', 'l back') : face(left(back), 'l'), el = document.createElement('div'); el.className = 'sheet'; el.style.width = w + 'px'; let parent = el; const B = [];
    for (let i = 0; i < n; i++) { const b = document.createElement('div'), x = i < n - 1 ? .7 : 0; b.className = 'strip'; b.style.cssText = `left:${i ? sw : 0}px;width:${sw + x}px`; b.innerHTML = `<div class="rec"><div style="transform:translateX(${-i * sw}px);width:${w}px;height:100%">${F}</div><u></u></div><div class="ver"><div style="transform:translateX(${-(w - (i + 1) * sw) + x}px);width:${w}px;height:100%">${V}</div><u></u></div>`; parent.appendChild(b); B.push({ el: b, o: b.querySelectorAll('u') }); parent = b; }
    sheet = { dir, target, from: k, B, el, t: 0 }; under = single ? { l: null, r: dir > 0 ? right(target) : right(k) } : dir > 0 ? { l: left(k), r: right(target) } : { l: left(target), r: right(k) }; mat.appendChild(el); bend(0);
  }
  function bend(v) { const f = sheet; if (!f) return; f.t = v; const n = f.B.length, u = f.dir > 0 ? v : 1 - v, lag = .34; let prev = 0; f.B.forEach((b, i) => { const q = Math.max(0, Math.min(1, u * (1 + lag) - lag * (1 - i / (n - 1)))), a = -180 * (q * q * (3 - 2 * q)); b.el.style.transform = `rotateY(${(a - prev).toFixed(3)}deg)`; prev = a; const s = Math.sin(-a * Math.PI / 180); b.o[0].style.opacity = (s * .24).toFixed(3); b.o[1].style.opacity = (s * .17).toFixed(3); }); if (!single) { const o0 = f.from <= 0 ? -1 : 0, o1 = f.target <= 0 ? -1 : 0; shift = o0 + (o1 - o0) * v; } }
  function settle(ok) { const f = sheet; if (!f) return; cancelAnimationFrame(anim); const t0 = performance.now(), a = f.t, z = ok ? 1 : 0, d = calm ? 1 : Math.max(180, (ok ? 1 - a : a) * (single ? 620 : 900)); const step = now => { const x = Math.min(1, (now - t0) / d), e = a > .02 ? 1 - (1 - x) ** 2.2 : x < .5 ? 2 * x * x : 1 - (-2 * x + 2) ** 2 / 2; bend(a + (z - a) * e); if (x < 1) { anim = requestAnimationFrame(step); return; } if (ok) { k = f.target; S.page = toPage(k); write(); } shift = null; under = null; sheet = null; requestAnimationFrame(() => f.el.remove()); if (queue != null) { const q = queue; queue = null; go(q); } }; anim = requestAnimationFrame(step); }
  function go(j) { if (!book || !pages.length) return; j = Math.max(0, Math.min(last, j)); if (sheet) { queue = j; return; } if (j === k) return; lift(j > k ? 1 : -1, j); settle(true); }
  const next = s => { const j = (sheet ? queue ?? sheet.target : k) + s; if (j >= 0 && j <= last) go(j); };
  /* ——— the finger ——— */
  let p0 = null;
  function down(e) { if (e.button || sheet) return; p0 = { x: e.clientX, y: e.clientY, t: performance.now(), id: e.pointerId, c: e.target }; }
  function move(e) { if (!p0 || !book || e.pointerId !== p0.id) return; const dx = e.clientX - p0.x, dy = e.clientY - p0.y; if (!p0.on) { if (Math.abs(dx) < 8 || Math.abs(dx) < Math.abs(dy) * 1.1) return; const s = dx < 0 ? 1 : -1, j = k + s; if (j < 0 || j > last) { p0 = null; return; } p0.on = s; lift(s, j); try { scene.setPointerCapture(e.pointerId); } catch { } getSelection()?.removeAllRanges(); } p0.v = e.clientX - (p0.lx ?? p0.x); p0.lx = e.clientX; bend(Math.max(0, Math.min(.98, -dx * p0.on / (g.pw * (single ? 1.05 : 1.75))))); }
  function up(e) { if (!p0) return; const p = p0; p0 = null; if (p.on) return settle(sheet.t > .28 || (-(p.v || 0) * p.on > 5 && sheet.t > .02)); if (performance.now() - p.t > 600 || Math.hypot(e.clientX - p.x, e.clientY - p.y) > 8 || getSelection()?.toString()) return; touch(p.c, e); }
  function inside(key) { const [kind, id] = [key[0], key.slice(2)]; S.person = S.place = S.event = S.trade = S.notable = null; if (kind === 'p') S.person = id; else if (kind === 'l') S.place = [...atlas().towns.get(id)]; else if (kind === 'e') S.event = id; else S.trade = id; }
  function touch(c, e) { if (c.closest?.('a[href]')) return; const a = c.closest?.('[data-k],[data-d],[data-p]'); if (a) { if (a.dataset.p) return go(from(+a.dataset.p)); if (a.dataset.d != null) { const l = [...new Set((book.html.join('').match(/data-d="(\d+)"/g) || []).map(x => +x.slice(8, -1)))]; return look(l, Math.max(0, l.indexOf(+a.dataset.d))); } return inside(a.dataset.k); } if (!e || !mat) return; if (isOpen()) return close(); const r = mat.getBoundingClientRect(), x = (e.clientX - r.left) / r.width; if (k === 0) return next(1); if (single) next(x < .28 ? -1 : x > .62 ? 1 : 0); else if (x < .12) next(-1); else if (x > .88) next(1); }
  const key = e => { if (S.media || S.search || S.assistant) return; const a = document.activeElement; if (/INPUT|TEXTAREA|SELECT/.test(a?.tagName)) return; if ((e.key === 'Enter' || e.key === ' ') && a?.matches?.('.book [data-k],.book [data-d],.book [data-p]')) { e.preventDefault(); return touch(a); } if (isOpen()) return; const s = { ArrowRight: 1, PageDown: 1, ' ': 1, ArrowLeft: -1, PageUp: -1 }[e.key]; if (s) { e.preventDefault(); next(s); } else if (e.key === 'Home') go(0); else if (e.key === 'End') go(last); };
  const leave = () => { close(); S.booklet = null; S.view = 'booklets'; write(true); };
  $effect(() => { book; tw; th; ready; if (!book || !pour) return; untrack(() => { if (sheet) { cancelAnimationFrame(anim); sheet.el.remove(); sheet = null; under = null; shift = null; } const fresh = laid !== book.id; flow(); laid = book.id; k = from(S.page); if (fresh && S.page === 0) setTimeout(() => { if (S.booklet === laid && k === 0 && !sheet) go(1); }, calm ? 300 : 1050); }); });
  $effect(() => { const n = S.page; untrack(() => { if (!sheet && pages.length && from(n) !== k) k = from(n); }); });
  const seen = $derived.by(() => { pages; g; toc; return under || (book && pages.length ? { l: single ? null : left(k), r: right(k) } : { l: null, r: '' }); }), pos = $derived((shift ?? (!single && k <= 0 ? -1 : 0)) * g.pw / 2), rest = $derived(pages.length ? Math.max(0, 1 - (k - 1) / Math.max(1, last)) : 1);
  let pull = false; const aim = e => { const r = bar.getBoundingClientRect(); go(Math.round((e.clientX - r.left) / r.width * last)); };
</script>
<svelte:window onkeydown={key}/>
<div class={['book', book?.plates && 'plates']} role="region" aria-label={book?.title || t('Booklet')} style:--b={INK[book?.side || S.side]} style:--pw="{g.pw}px" style:--ph="{g.ph}px" style:--th="{th}px" style:--fs="{g.fs}px">
  <div class="measure" aria-hidden="true"><div class="text" bind:this={pour} style="width:{tw}px;height:{th}px;column-width:{tw}px;column-gap:{GAP}px"></div></div>
  <!-- svelte-ignore a11y_no_static_element_interactions -->
  <div class="scene" bind:this={scene} onpointerdown={down} onpointermove={move} onpointerup={up} onpointercancel={() => { if (p0?.on) settle(false); p0 = null; }}>
    {#if book && pages.length}<div class="mat" class:flat={k === 0 && !under} bind:this={mat} style="width:{single ? g.pw : g.pw * 2}px;height:{g.ph}px;transform:translateX({pos}px)">
      {#if seen.l != null}<div class="side l" style="--e:{(1 - rest) * 9 + 1}px">{@html face(seen.l, 'l')}</div>{/if}{#if seen.r != null}<div class="side r" style="--e:{rest * 9}px">{@html face(seen.r, 'r')}</div>{/if}
    </div>{:else}<p class="wait">{none ? t('This booklet cannot be written: the tree says too little.') : t('The booklet is being bound…')}</p>{/if}
  </div>
  <button class="leave" onclick={leave} aria-label={t('Close the booklet')}><svg width="26" height="26" viewBox="0 0 24 24" aria-hidden="true"><path d="m5 5 14 14M19 5 5 19" stroke="currentColor" stroke-width="1.4" fill="none"/></svg></button>
  {#if !single && book}<button class="ar pr" onclick={() => next(-1)} disabled={k <= 0} aria-label={t('Previous page')}><svg width="34" height="34" viewBox="0 0 24 24" aria-hidden="true"><path d="M15 4 7 12l8 8" fill="none" stroke="currentColor" stroke-width="1.2"/></svg></button><button class="ar nx" onclick={() => next(1)} disabled={k >= last} aria-label={t('Next page')}><svg width="34" height="34" viewBox="0 0 24 24" aria-hidden="true"><path d="m9 4 8 8-8 8" fill="none" stroke="currentColor" stroke-width="1.2"/></svg></button>{/if}
  {#if last > 1 && pages.length}<div class="bar" bind:this={bar} role="slider" tabindex="0" aria-label={t('Page')} aria-valuemin="0" aria-valuemax={last} aria-valuenow={k} onpointerdown={e => { pull = true; try { e.currentTarget.setPointerCapture(e.pointerId); } catch { } aim(e); }} onpointermove={e => pull && aim(e)} onpointerup={() => pull = false} onpointercancel={() => pull = false}>{#each toc as [, n]}<i style:left="{from(n) / last * 100}%"></i>{/each}<b style:left="{k / last * 100}%"></b></div>{/if}
</div>
<style>
  .book{position:fixed;inset:0;z-index:14;background:#E3D9C4;overflow:hidden;animation:lay .5s ease-out}@keyframes lay{from{opacity:0}}
  .measure{position:absolute;left:0;top:0;visibility:hidden;pointer-events:none;overflow:hidden;width:10px;height:10px;contain:strict}
  .scene{position:absolute;inset:0 0 50px;display:grid;place-items:center;perspective:2600px;touch-action:pinch-zoom}
  .wait{font-style:italic;color:var(--pale);animation:lay 1.2s 1s backwards}
  .mat{position:relative;transform-style:preserve-3d;animation:rise .8s cubic-bezier(.2,.7,.2,1)}@keyframes rise{from{translate:0 26px;opacity:0}}.flat{cursor:pointer}
  .side{position:absolute;top:0;width:var(--pw);height:100%}.side.r{right:0}.side.l{left:0}
  .side::before{content:'';position:absolute;top:3px;bottom:3px;width:var(--e);background:repeating-linear-gradient(90deg,#CFC2A8 0 1px,#F4EDDD 1px 2.4px)}.side.r::before{left:100%}.side.l::before{right:100%}
  .side::after{content:'';position:absolute;inset:auto 2% -10px;height:20px;background:radial-gradient(closest-side,rgba(60,44,22,.26),transparent);z-index:-1}
  .book :global{
    .sheet{position:absolute;right:0;top:0;height:100%;transform-style:preserve-3d;z-index:3;pointer-events:none}
    .strip{position:absolute;top:0;height:100%;transform-origin:0 50%;transform-style:preserve-3d;will-change:transform}
    .rec,.ver{position:absolute;inset:0;overflow:hidden;backface-visibility:hidden;-webkit-backface-visibility:hidden}.ver{transform:rotateY(180deg)}
    .rec u,.ver u{position:absolute;inset:0;background:#2A1F10;opacity:0}
    .page{position:absolute;inset:0;width:var(--pw);height:var(--ph);background:#FBF7ED;overflow:hidden}
    .page.l{background:linear-gradient(270deg,rgba(92,70,36,.2),rgba(92,70,36,.07) 3.5%,transparent 13%),#FBF7ED}.page.r{background:linear-gradient(90deg,rgba(92,70,36,.17),rgba(92,70,36,.05) 3%,transparent 11%),#FBF7ED}.page.back{background:#F1EAD9}
    .text{font-size:var(--fs);line-height:1.52;color:var(--ink);hyphens:auto;column-fill:auto}.page .text{position:absolute}
    .fr{position:absolute;left:0;width:100%;overflow:hidden}.fr>div>*{margin-top:0!important;margin-bottom:0!important}
    .num{position:absolute;bottom:calc(var(--ph)*.042);font:400 16px Spectral;color:var(--pale)}.page.r .num{right:11.8%}.page.l .num{left:11.8%}
    .text p{margin:0;orphans:2;widows:2;text-wrap:pretty;overflow-wrap:break-word}.text p.i{text-indent:1.5em}
    .text p.open::first-letter{float:left;font-weight:300;font-size:4.45em;line-height:.72;padding:.075em .07em 0 0;color:var(--b)}
    .text h2{font-weight:400;font-size:1.56em;line-height:1.18;letter-spacing:-.008em;margin:1.35em 0 .5em;color:var(--b);break-after:avoid;break-inside:avoid;text-wrap:balance;hyphens:none}
    .text a{color:inherit;text-decoration:underline;text-decoration-color:rgba(37,34,29,.28);text-decoration-thickness:1px;text-underline-offset:.2em;cursor:pointer}.text a:hover{text-decoration-color:var(--b);color:var(--b)}
    .text figure{margin:1.15em 0 1.2em;break-inside:avoid;--mh:calc(var(--th)*.56)}.text figure img{display:block;width:min(100%,calc(var(--mh)*var(--r)));height:auto;aspect-ratio:var(--r);margin:0 auto;object-fit:cover}
    .text figure.tall{--mh:calc(var(--th)*.66)}.text figure.record{--mh:calc(var(--th)*.52)}.text figure[data-d]{cursor:zoom-in}
    .text figcaption{font-size:.86em;line-height:1.35;font-style:italic;color:var(--pale);margin-top:.6em;text-align:center;text-wrap:balance;hyphens:none}
    .text ul{list-style:none;margin:0;padding:0}.text li{break-inside:avoid;hyphens:none}.text p+.fil{margin-top:.55em}.text .fil+p{margin-top:.7em;text-indent:0}
    .fil li{display:flex;justify-content:space-between;gap:12px;align-items:baseline;padding:.2em 0;line-height:1.34;border-bottom:1px solid rgba(37,34,29,.13)}.fil small{white-space:nowrap;color:var(--pale);font-size:.88em}
    .src li{font-size:.88em;line-height:1.42;color:var(--pale);padding-bottom:.5em;overflow-wrap:anywhere;hyphens:auto}
    .toc{display:flex;flex-direction:column;justify-content:center}.toc a{display:flex;justify-content:space-between;gap:20px;padding:.36em 0;text-decoration:none;line-height:1.25;border-bottom:1px solid rgba(37,34,29,.13)}.toc b{font-weight:400;color:var(--pale)}
    .cov{position:absolute;inset:0}.cov i{position:absolute;inset:0;background:linear-gradient(90deg,rgba(20,12,4,.34),rgba(20,12,4,.05) 2.6%,rgba(255,255,255,.12) 3.7%,rgba(20,12,4,.12) 5%,transparent 8%)}
    .lab{position:absolute;left:19%;right:15%;top:17%;min-height:24%;background:#FBF7ED;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:.35em;text-align:center;padding:1.5em;outline:1px solid #3a332a;outline-offset:-8px}.lab strong{font-weight:400;font-size:calc(var(--pw)*.058);line-height:1.16;letter-spacing:-.01em;text-wrap:balance}.lab span{font-size:calc(var(--pw)*.036);color:var(--pale)}
  }
  .plates :global(.text figure){--mh:calc(var(--th)*.62)}.plates :global(.text figure.tall){--mh:calc(var(--th)*.84)}
  .leave{position:absolute;right:18px;top:12px;width:48px;height:48px;display:grid;place-items:center;z-index:4}
  .ar{position:absolute;top:calc(50% - 60px);width:56px;height:90px;display:grid;place-items:center;transition:opacity .3s;z-index:4}.ar:disabled{opacity:0;pointer-events:none}.pr{left:14px}.nx{right:14px}
  .bar{position:absolute;left:50%;bottom:4px;width:min(520px,72vw);height:44px;transform:translateX(-50%);cursor:pointer;touch-action:none;z-index:4}.bar::before{content:'';position:absolute;left:0;right:0;top:22px;height:1px;background:var(--ink);opacity:.5}.bar i{position:absolute;top:18px;width:1px;height:9px;background:var(--ink);opacity:.5}.bar b{position:absolute;top:12px;width:2px;height:21px;margin-left:-1px;background:var(--b);transition:left .5s}
  @media(max-width:760px){.scene{inset:54px 0 50px}.leave{right:4px;top:4px}}
</style>
