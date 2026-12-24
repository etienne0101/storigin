<script>
  import { S } from '../state.svelte.js';
  import { atlas } from '../model.svelte.js';
  import { titleOf, textOf, touches } from '../lib/history.js';
  import { t } from '../../i18n/index.svelte.js';
  import Names from './Names.svelte';
  let { e } = $props(); const A = atlas(), [a, b] = $derived(e.years);
  const near = $derived(A.house[S.side].filter(p => p.life[0] <= b && p.life[1] >= a && (e.own && !e.circles.length || p.trail?.some(x => touches(e, A.places[x[1]])))).sort((x, y) => !!y.sosa - !!x.sosa || y.life[0] - x.life[0]));
  const say = p => { const n = Math.floor(a - p.life[0]); return n < 0 ? t('born during it') : t('aged {n}', { n }); };
</script>
<h2>{titleOf(e)}</h2>
<p class="kin">{Math.floor(a)}{b - a > 1.01 ? ` – ${Math.floor(b)}` : ''}</p>
{#each textOf(e).split('\n').filter(Boolean) as l}<p>{l}</p>{/each}
{#if near.length}<h3>{t('{n} {n|relative was|relatives were} alive in the area', { n: near.length })}</h3><Names people={near} max={14} {say}/>{/if}
