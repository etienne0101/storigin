<script>
  import { S, pick, openPlace, openTrade, openEvent, small } from './state.svelte.js';
  import { atlas, fullName, years, shortName } from './model.svelte.js';
  import { eventsFor, titleOf } from './lib/history.js';
  import { TRADE } from './lib/trades.js';
  import { fold } from '../core/text.js';
  import { t } from '../i18n/index.svelte.js';
  import { fade } from 'svelte/transition';
  const A = atlas(); let q = $state(''), input;
  const f = s => fold(s || '').toLowerCase(), people = A.sides.length ? A.raw.people.filter(p => !p.living && p.life && A.sideOf(p)).map(p => ({ p, k: f([p.given, p.nick, p.surname, ...(p.variants || [])].join(' ')), w: (p.sosa ? 2 : 0) + (p.media?.length ? 1 : 0) })) : [];
  const words = $derived(f(q).split(/\s+/).filter(Boolean)), year = $derived(words.find(w => /^\d{4}$/.test(w))), names = $derived(words.filter(w => !/^\d+$/.test(w))), hit = k => names.every(w => k.split(/[\s-]+/).some(x => x.startsWith(w)) || (w.length > 3 && k.includes(w)));
  const found = $derived(!words.length ? [] : people.filter(x => hit(x.k) && (!year || (x.p.life[0] <= +year && x.p.life[1] >= +year))).sort((a, b) => b.w - a.w || b.p.life[0] - a.p.life[0]));
  const places = $derived(!names.length ? [] : [...A.towns].filter(([, ids]) => hit(f(ids.map(i => A.places[i].name + ' ' + (A.places[i].hamlet || '')).join(' ')))).slice(0, 8)), trades = $derived(!names.length ? [] : Object.keys(TRADE).filter(k => hit(f(t(TRADE[k][0]))))), events = $derived(!names.length ? [] : eventsFor(A, S.side).filter(e => hit(f(titleOf(e)))).slice(0, 6));
  const index = $derived.by(() => { const c = new Map(); for (const p of A.house[S.side]) if (p.surname) c.set(p.surname, (c.get(p.surname) || 0) + 1); return [...c].sort((a, b) => b[1] - a[1]).slice(0, small() ? 40 : 90).sort((a, b) => a[0].localeCompare(b[0])); }), max = $derived(Math.max(...index.map(x => x[1]), 1));
  let n = $state(40); $effect(() => { q; n = 40; });
  const start = el => { input = el; el.focus(); };
</script>
<div class="search scroll" role="dialog" aria-label={t('Search')} transition:fade={{ duration: 180 }}>
  <button class="x" onclick={() => S.search = false} aria-label={t('Close')}><svg width="26" height="26" viewBox="0 0 24 24" aria-hidden="true"><path d="m5 5 14 14M19 5 5 19" stroke="currentColor" stroke-width="1.4" fill="none"/></svg></button>
  <input use:start bind:value={q} placeholder={t('A name, a place, a year')} aria-label={t('Search')} autocomplete="off" spellcheck="false" onkeydown={e => { if (e.key !== 'Enter') return; if (found[0]) pick(found[0].p); else if (places[0]) openPlace(places[0][1]); else if (trades[0]) openTrade(trades[0]); else if (events[0]) openEvent(events[0]); }}>
  {#if words.length}
    <div class="cols"><section>{#if found.length}<ul>{#each found.slice(0, n) as { p } (p.id)}<li><button onclick={() => pick(p)}><span class="link">{fullName(p)}</span><small>{years(p)}</small></button></li>{/each}</ul>{#if found.length > n}<button class="link more" onclick={() => n += 100}>{t('See all {n} names', { n: found.length })}</button>{/if}{:else}<p>{t('Nobody by that name.')}</p>{/if}</section>
    <section class="side">{#each places as [, ids]}<button class="link big" onclick={() => openPlace(ids)}>{A.places[ids[0]].name}</button>{/each}{#each trades as k}<button class="link big" onclick={() => openTrade(k)}>{t(TRADE[k][0])}</button>{/each}{#each events as e}<button class="link big" onclick={() => openEvent(e)}>{titleOf(e)}</button>{/each}</section></div>
  {:else}<p class="index">{#each index as [s, c]}<button style:font-size="{17 + 19 * Math.sqrt(c / max)}px" onclick={() => { q = s; input.focus(); }}>{s}</button>{' '}{/each}</p>{/if}
</div>
<style>
  .search{position:fixed;inset:0;z-index:20;background:var(--paper);padding:clamp(56px,9vh,110px) clamp(24px,8vw,140px) 60px}
  input{width:100%;border:0;border-bottom:1px solid var(--ink);background:none;font:300 clamp(34px,5vw,68px)/1.2 Spectral;letter-spacing:-.02em;color:var(--ink);padding:0 0 .12em;outline:none;border-radius:0}input::placeholder{color:var(--pale);opacity:.55}
  .cols{display:grid;grid-template-columns:minmax(0,1.5fr) minmax(0,1fr);gap:clamp(30px,6vw,100px);margin-top:28px}ul{list-style:none;margin:0;padding:0}li button{display:flex;justify-content:space-between;gap:16px;width:100%;padding:9px 0;align-items:baseline}small{color:var(--pale);font-size:17px;white-space:nowrap}.side{display:flex;flex-direction:column;align-items:flex-start;gap:4px}.big{font-size:24px;padding:4px 0}.more{padding:14px 0;color:var(--b)}
  .index{margin-top:34px;line-height:1.7;max-width:1100px}.index button{margin-right:.55em;line-height:1.35}.index button:hover{color:var(--b)}.x{position:absolute;right:18px;top:12px;width:48px;height:48px;display:grid;place-items:center}
  @media(max-width:760px){.cols{grid-template-columns:1fr;gap:18px}.side{order:-1}}
</style>
