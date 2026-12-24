<script>
  import { S, close, small, onLeft, panelWidth, isOpen } from '../state.svelte.js';
  import { atlas } from '../model.svelte.js';
  import { noteOf } from '../lib/history.js';
  import { t } from '../../i18n/index.svelte.js';
  import Person from './Person.svelte'; import Place from './Place.svelte'; import EventCard from './EventCard.svelte'; import Trade from './Trade.svelte'; import Notable from './Notable.svelte';
  import { fade, fly } from 'svelte/transition';
  const A = atlas();
  const p = $derived(S.person ? A.get(S.person) : null), e = $derived(S.event ? noteOf(S.event, A) : null), n = $derived(S.notable ? A.notables.find(x => x.q === S.notable) : null);
  const key = $derived(p?.id || (S.place ? 'l' + S.place : e?.id || S.trade || n?.q)); let body = $state(), tall = $state(false), y0 = 0;
  $effect(() => { key; if (body) body.scrollTop = 0; tall = false; });
  const up = e => { const d = e.clientY - y0; if (d > 40) { if (tall) tall = false; else close(); } else if (d < -20 || Math.abs(d) < 8) tall = !tall; };
</script>
{#if S.view !== 'cover' && isOpen()}
<aside class={{ left: onLeft(), tall, over: !!S.booklet }} transition:fly={{ x: small() ? 0 : onLeft() ? -40 : 40, y: small() ? 300 : 0, duration: 380 }} style:width={small() ? '100%' : panelWidth() + 'px'}>
  {#if small()}<button class="handle" aria-label={tall ? t('Reduce') : t('Enlarge')} onpointerdown={e => y0 = e.clientY} onpointerup={up}></button>{/if}
  <button class="x" onclick={close} aria-label={t('Close')}><svg width="24" height="24" viewBox="0 0 24 24" aria-hidden="true"><path d="m5 5 14 14M19 5 5 19" stroke="currentColor" stroke-width="1.5" fill="none"/></svg></button>
  <div class="body" bind:this={body} onscroll={() => { if (small() && !tall && body.scrollTop > 24) tall = true; }}>{#key key}<div in:fade={{ duration: 260 }}>{#if p}<Person {p}/>{:else if S.place}<Place/>{:else if e}<EventCard {e}/>{:else if S.trade}<Trade k={S.trade}/>{:else if n}<Notable {n}/>{/if}</div>{/key}</div>
</aside>
{/if}
<style>
  aside{position:fixed;right:0;top:78px;bottom:150px;background:var(--paper);z-index:7;display:flex;opacity:.995}
  aside.left{right:auto;left:0}.left .body{padding-left:28px}
  aside.over{top:0;bottom:0;z-index:16;border-left:1px solid var(--hair)}
  .body{overflow-y:auto;overflow-x:hidden;padding:26px 34px 40px;flex:1;min-width:0;scrollbar-width:thin;scrollbar-color:var(--hair) transparent;overscroll-behavior:contain}
  .x{position:absolute;right:20px;top:16px;width:44px;height:44px;display:grid;place-items:center;z-index:2;background:var(--paper)}
  aside :global{
    h2{font-size:36px;line-height:1.12;letter-spacing:-.014em;color:var(--b);padding-right:44px;text-wrap:balance}
    .kin{font-style:italic;margin:8px 0 18px}
    p{margin:0 0 .5em;text-wrap:pretty;overflow-wrap:break-word}
    h3{font-size:22px;margin:26px 0 6px}
    ul{list-style:none;margin:0;padding:0}
    li button{display:flex;flex-wrap:wrap;justify-content:space-between;column-gap:14px;width:100%;padding:9px 0;align-items:baseline}
    small{font-size:17px;color:var(--pale)}
    .note{color:var(--pale)}
    .acts{display:flex;flex-wrap:wrap;gap:6px 26px;margin-top:22px}.acts>*{padding:6px 0;color:var(--b)}
    figure{margin:4px 0 20px}figure img{display:block;width:100%;height:auto;max-height:380px;object-fit:cover;object-position:50% 20%;background:#E9E1D0}
    figcaption,.credit{font-size:16px;line-height:1.35;color:var(--pale);margin-top:6px}
    .rows{border-top:1px solid var(--hair)}.rows li{border-bottom:1px solid var(--hair)}
    .line li button{justify-content:flex-start;flex-wrap:nowrap}.line li button>:first-child{flex:0 0 58px;color:var(--pale)}
  }
  .handle{position:absolute;left:0;right:64px;top:0;height:26px;z-index:2;touch-action:none}
  .handle::after{content:'';position:absolute;left:50%;top:9px;width:44px;height:3px;border-radius:2px;background:var(--hair);margin-left:10px}
  @media(max-width:760px){
    aside{left:0;top:auto;bottom:0;height:54dvh;border-top:1px solid var(--ink);transition:height .38s cubic-bezier(.3,.7,.2,1)}
    aside.over{top:auto;border-left:0}aside.tall{height:92dvh}.body{padding:26px 22px 40px}aside :global(h2){font-size:31px}.x{right:10px;top:12px}
  }
</style>
