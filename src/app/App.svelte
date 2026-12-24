<script>
  import { S, read, go, swap, enter, close, write, small, isOpen, pick } from './state.svelte.js';
  import { atlas, INK, fullName, at } from './model.svelte.js';
  import { workshop } from './studio/workshop.svelte.js';
  import { t, locale, setLocale, LANGS } from '../i18n/index.svelte.js';
  import MapView from './map/MapView.svelte'; import Ruler from './Ruler.svelte'; import Panel from './panel/Panel.svelte'; import Lineage from './views/Lineage.svelte'; import Lives from './views/Lives.svelte'; import Trades from './views/Trades.svelte'; import Figures from './views/Figures.svelte'; import Notables from './views/Notables.svelte'; import Booklets from './views/Booklets.svelte'; import Book from './book/Book.svelte'; import Viewer from './Viewer.svelte'; import Search from './Search.svelte'; import Sources from './Sources.svelte'; import Studio from './studio/Studio.svelte'; import Assistant from './assistant/Assistant.svelte';
  import { fade } from 'svelte/transition'; import { untrack } from 'svelte';
  const A = $derived(atlas()), NAV = [['map', 'Map'], ['lineage', 'Lineage'], ['lives', 'Lives'], ['trades', 'Trades'], ['figures', 'Figures'], ['notables', 'Notables'], ['booklets', 'Booklets']];
  let last = null; $effect.pre(() => { const a = A; if (a && a !== last) { last = a; untrack(() => { read(); if (S.view === 'cover' && !a.sides.includes(S.side)) S.side = a.sides[0]; if (S.view === 'cover') S.year = a.opening(a.sides[0]); }); } });
  let ready = $state(false), bar = $state();
  Promise.all(['300 40px Spectral', '400 16px Spectral', 'italic 400 16px Spectral', '500 16px Spectral', '400 16px "Alegreya Sans"', '500 16px "Alegreya Sans"', '700 16px "Alegreya Sans"'].map(f => document.fonts.load(f))).catch(() => { }).then(() => ready = true);
  /* on this day, long ago */
  const today = $derived.by(() => { if (!A) return null; const d = new Date(), m = d.getMonth() + 1, j = d.getDate(); return A.raw.people.filter(p => !p.living && p.birth?.date?.q === '' && p.birth.date.a[1] === m && p.birth.date.a[2] === j && p.birth.place != null).sort((a, b) => !!b.sosa - !!a.sosa)[0] || null; });
  const title = $derived(A?.raw.settings?.title || t('Atlas of the family'));
  $effect(() => { document.title = A ? S.view === 'cover' ? title : `${title} ${A.family(S.side)}` : 'Storigin'; document.documentElement.lang = locale(); document.documentElement.style.setProperty('--b', !A ? INK.A : S.view === 'cover' ? '#25221D' : INK[S.side]); });
  $effect(() => { S.view; const a = bar?.querySelector('.on'); if (a && bar.scrollWidth > bar.clientWidth) bar.scrollTo({ left: a.offsetLeft - (bar.clientWidth - a.offsetWidth) / 2, behavior: 'smooth' }); });
  function escape() { if (S.media) S.media = null; else if (S.search || S.sources) S.search = S.sources = false; else if (S.studio && A) S.studio = false; else if (S.assistant) S.assistant = false; else if (isOpen()) close(); else if (S.booklet) { S.booklet = null; write(true); } }
  const arriving = $derived(!workshop.on || !A || S.studio ? '' : workshop.busy ? t('Rebuilding the atlas…') : workshop.outside?.running ? t('Wikipedia and the weather are arriving…') : '');
  const other = $derived(Object.keys(LANGS).find(k => k !== locale()));
</script>
<svelte:window onkeydown={e => { if (e.key === 'Escape') escape(); if (e.key === '/' && A && !S.search && !S.studio && S.view !== 'cover' && !/INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) { e.preventDefault(); S.search = true; } }}/>
{#if A}{#key A}
  <MapView {ready} visible={S.view === 'cover' || S.view === 'map'}/>
  {#if S.view === 'lineage'}<div transition:fade={{ duration: 260 }}><Lineage {ready}/></div>{/if}
  {#if S.view === 'lives'}<div transition:fade={{ duration: 260 }}><Lives {ready}/></div>{/if}
  {#if S.view === 'trades'}<div transition:fade={{ duration: 260 }}><Trades {ready}/></div>{/if}
  {#if S.view === 'figures'}<div transition:fade={{ duration: 260 }}><Figures/></div>{/if}
  {#if S.view === 'notables'}<div transition:fade={{ duration: 260 }}><Notables/></div>{/if}
  {#if S.view === 'booklets'}<div transition:fade={{ duration: 260 }}><Booklets/></div>{/if}
  {#if S.view === 'cover'}
    <main class="cover" out:fade={{ duration: 400 }}>{#each A.sides as s}<button class="door" style:color={INK[s]} onclick={() => enter(s)}><span>{title}</span><strong>{A.family(s)}</strong></button>{:else}<p>{t('This tree has no ancestors for the person chosen.')}</p>{/each}</main>
    {#if today && !arriving}<button class="today" onclick={() => { enter(A.sideOf(today)); pick(today); }}>{t('{n} years ago today,', { n: new Date().getFullYear() - today.birth.date.a[0] })} <span class="link">{fullName(today)}</span> {t('was born {where}.', { where: at(A.places[today.birth.place]) })}</button>{/if}
    <p class="year" aria-hidden="true">{Math.floor(S.year)}</p>
    <p class="foot"><button class="link" onclick={() => S.sources = true}>{t('Sources')}</button>{#if workshop.on}<button class="link" onclick={() => S.studio = true}>{t('Workshop')}</button>{/if}<button class="link" lang={other} onclick={() => setLocale(other)}>{LANGS[other][0]}</button>{#if arriving}<em>{arriving}</em>{/if}</p>
  {:else}
    <header in:fade={{ duration: 500, delay: 150 }}><h1><button onclick={() => go('cover')} aria-label={t('Back to the cover')}>{#if !small()}{title}{:else}<svg width="22" height="22" viewBox="0 0 22 22" aria-hidden="true"><path d="M14 4 7 11l7 7" fill="none" stroke="currentColor" stroke-width="1.6"/></svg>{/if}</button>
        {#each A.sides as s}<button class="fam" class:on={S.side === s} aria-pressed={S.side === s} style:--c={INK[s]} onclick={() => swap(s)}>{A.family(s)}</button>{/each}
        {#if small()}<button class="lens" onclick={() => S.search = true} aria-label={t('Search')}><svg width="24" height="24" viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="m15.5 15.5 5 5" stroke="currentColor" stroke-width="1.6"/></svg></button>{/if}</h1>
      <nav aria-label={t('Views')} bind:this={bar}>{#each NAV as [v, n]}<button class:on={S.view === v} aria-current={S.view === v ? 'page' : undefined} onclick={() => go(v)}>{t(n)}</button>{/each}{#if !small()}<button onclick={() => S.search = true}>{t('Search')}</button>{/if}{#if workshop.on}<button onclick={() => S.studio = true}>{t('Workshop')}</button>{/if}</nav></header>
    {#if ['map', 'lineage', 'lives', 'trades'].includes(S.view)}<Ruler {ready}/>{/if}
  {/if}
  {#if S.booklet && ready}<Book {ready}/>{/if}
  <Panel/><Viewer/>
  {#if S.search}<Search/>{/if}{#if S.sources}<Sources/>{/if}
{/key}
{#if S.assistant && workshop.on}<Assistant/>{/if}{/if}
{#if workshop.on && (S.studio || !A)}<Studio/>{/if}
{#if arriving}<div class="line" role="status" title={arriving}><span class="hidden">{arriving}</span></div>{/if}
<style>
  .cover{position:fixed;left:clamp(24px,5vw,88px);top:50%;transform:translateY(-50%);display:grid;gap:clamp(34px,6vh,64px);z-index:3;max-width:min(46vw,900px)}
  .door{display:block;line-height:1.05;transition:opacity .35s}.door span{display:block;font-size:clamp(19px,1.5vw,23px);line-height:1.3;color:var(--ink)}.door strong{display:block;font-weight:300;font-size:clamp(48px,5.7vw,92px);letter-spacing:-.022em;margin-left:-.045em;overflow-wrap:anywhere}.cover:has(.door:hover) .door:not(:hover){opacity:.42}
  .foot{position:fixed;left:clamp(24px,5vw,88px);bottom:26px;z-index:3;font-size:18px;display:flex;gap:24px}.foot button{padding:6px 0}.today{position:fixed;left:50%;transform:translateX(-50%);bottom:26px;z-index:3;font-size:18px;font-style:italic;padding:6px 0;white-space:nowrap}
  .year{position:fixed;right:34px;bottom:20px;z-index:3;font-weight:300;font-size:58px;line-height:1;letter-spacing:-.02em;font-variant-numeric:lining-nums tabular-nums}
  header{position:fixed;inset:0 0 auto;height:78px;padding:0 28px;display:flex;align-items:center;justify-content:space-between;z-index:6;pointer-events:none}header :is(h1,nav){pointer-events:auto}
  h1{font-size:21px;display:flex;align-items:baseline;gap:.42em;white-space:nowrap}.fam{font-size:27px;color:var(--pale);opacity:.62;transition:color .3s,opacity .3s;letter-spacing:-.01em}.fam+.fam{margin-left:.5em}.fam:hover{opacity:1}.fam.on{color:var(--c);opacity:1}
  nav{display:flex;gap:clamp(16px,2vw,31px);font-size:21px}nav button{padding:10px 0;position:relative;white-space:nowrap}nav button::after{content:'';position:absolute;left:0;right:0;bottom:9px;height:1.5px;background:var(--b);transform:scaleX(0);transform-origin:left;transition:transform .35s}nav button.on::after{transform:scaleX(1)}
  .line{position:fixed;left:0;right:0;top:0;height:3px;z-index:30;overflow:hidden}.line::before{content:'';position:absolute;inset:0;width:30%;background:var(--b);animation:pass 2.6s ease-in-out infinite}@keyframes pass{from{left:-30%}to{left:100%}}@media(prefers-reduced-motion:reduce){.line::before{animation:none;width:100%;opacity:.4}}.foot em{padding:6px 0;color:var(--pale)}
  @media(max-width:1480px){nav{gap:20px;font-size:19.5px}}@media(max-width:1340px){h1 button:first-child{display:none}}@media(max-width:1080px){.fam{font-size:22px}nav{gap:15px;font-size:18px}}@media(max-width:960px){nav{gap:12px;font-size:16.5px}.fam{font-size:19px}header{padding:0 18px}.today{display:none}}
  @media(max-width:760px){
    .cover{top:auto;bottom:max(74px,11vh);transform:none;gap:24px;right:24px;max-width:none}.door strong{font-size:clamp(42px,14vw,64px)}.foot{bottom:16px}.year{font-size:44px;right:22px;bottom:18px}
    .cover::before{content:'';position:fixed;z-index:-1;left:0;right:0;bottom:0;height:62dvh;background:linear-gradient(rgba(232,234,225,0),rgba(232,234,225,.93) 34%,#E8EAE1)}
    header{height:104px;display:block;padding:8px 18px 0;background:linear-gradient(var(--paper) 82%,transparent)}h1{height:46px;align-items:center;gap:10px}.fam{font-size:24px;overflow:hidden;text-overflow:ellipsis}.fam+.fam{margin-left:14px}h1 button:first-child{display:block;padding:10px 6px 6px 0;line-height:0}.lens{margin-left:auto;padding:10px 0 10px 10px;line-height:0}
    nav{position:relative;gap:clamp(13px,3.9vw,22px);font-size:clamp(16.5px,4.3vw,19px);overflow-x:auto;scrollbar-width:none;margin:0 -18px;padding:0 18px;-webkit-mask-image:linear-gradient(90deg,transparent,#000 18px calc(100% - 34px),transparent);mask-image:linear-gradient(90deg,transparent,#000 18px calc(100% - 34px),transparent)}nav button{flex:none;padding:8px 0;min-height:44px}nav button:last-child{margin-right:18px}.foot em{display:none}
  }
</style>
