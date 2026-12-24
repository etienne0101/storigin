<script>
  import { remote, gone } from '../lib/remote.svelte.js';
  import { S, openNotable, pick, panel } from '../state.svelte.js';
  import { atlas, fullName, years } from '../model.svelte.js';
  import { picture } from '../../core/enrich.js';
  import { workshop } from '../studio/workshop.svelte.js';
  import { t } from '../../i18n/index.svelte.js';
  const A = atlas(), kin = $derived(Object.keys(A.matches).map(A.get).filter(p => p && !p.living && A.on(p, S.side)).sort((a, b) => a.life[0] - b.life[0])), here = $derived(new Set(A.house[S.side].flatMap(p => (p.trail || []).map(e => A.places[e[1]].town)))), near = $derived(A.notables.filter(n => here.has(n.town)).sort((a, b) => a.born - b.born));
</script>
<div class="page scroll" style:right="{panel()}px">
  {#if kin.length}<h2>{t('In the tree')}</h2><p class="say">{t('People of the tree whose name, birth and death also match an entry in Wikidata. Check each one: the tree may be wrong about the link.')}</p>
    <ul>{#each kin as p (p.id)}{@const m = A.matches[p.id]}<li><button onclick={() => pick(p)}>{#if m.image && !gone.has(m.image)}<img use:remote={m.image} src={picture(m.image, 360)} alt="" loading="lazy" referrerpolicy="no-referrer">{:else}<span class="blank">{(p.given || p.surname || '?')[0]}</span>{/if}<strong>{fullName(p)}</strong><span>{years(p)}</span><small>{m.about}</small></button></li>{/each}</ul>{/if}
  {#if near.length}<h2>{t('Their famous neighbours')}</h2><p class="say">{t('Born in the towns and villages where the family lived. Not relatives, as far as this tree knows.')}</p>
    <ul>{#each near as n (n.q)}<li><button onclick={() => openNotable(n)}>{#if n.image && !gone.has(n.image)}<img use:remote={n.image} src={picture(n.image, 360)} alt="" loading="lazy" referrerpolicy="no-referrer">{:else}<span class="blank">{n.name[0]}</span>{/if}<strong>{n.name}</strong><span>{n.born} – {n.died}</span><small>{A.places[A.towns.get(n.town)[0]].name}. {n.about}</small></button></li>{/each}</ul>{/if}
  {#if !kin.length && !near.length}<p class="none">{workshop.outside?.running ? t('Still searching. Come back in a moment.') : t('Nobody famous was found, neither in the tree nor in its villages.')}</p>{/if}
</div>
<style>
  .page{position:fixed;inset:78px 0 0;padding:clamp(10px,3vh,30px) clamp(24px,6vw,110px) 80px;transition:right .38s}
  h2{font-size:30px;color:var(--b);margin:20px 0 4px}ul~h2{margin-top:60px}.say{max-width:70ch;color:var(--pale);margin-bottom:24px}
  ul{list-style:none;margin:0;padding:0;display:grid;grid-template-columns:repeat(auto-fill,minmax(170px,1fr));gap:34px 30px}li button{display:block;width:100%;line-height:1.3}img,.blank{display:grid;place-items:center;width:100%;aspect-ratio:4/5;object-fit:cover;object-position:50% 18%;background:#E9E1D0;filter:sepia(.18);margin-bottom:10px;transition:filter .3s}.blank{font-size:80px;font-weight:300;color:var(--b);opacity:.7}button:hover img{filter:none}strong{display:block;font-weight:400;font-size:21px}li span:not(.blank){display:block;color:var(--pale)}small{display:block;font-size:17px;color:var(--pale)}
  .none{margin-top:20vh;text-align:center;font-size:24px}
  @media(max-width:760px){.page{inset:104px 0 0;padding:6px 18px 60px}ul{grid-template-columns:1fr 1fr;gap:26px 18px}}
</style>
