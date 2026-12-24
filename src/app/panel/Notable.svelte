<script>
  import { remote, gone } from '../lib/remote.svelte.js';
  import { S, openPlace } from '../state.svelte.js';
  import { atlas } from '../model.svelte.js';
  import { picture } from '../../core/enrich.js';
  import { t, locale } from '../../i18n/index.svelte.js';
  import Names from './Names.svelte';
  let { n } = $props(); const A = atlas(), ids = $derived(A.towns.get(n.town)), l = $derived(A.places[ids[0]]);
  const near = $derived(A.house[S.side].filter(p => p.life[0] <= n.died && p.life[1] >= n.born && p.trail?.some(x => ids.includes(x[1]))).sort((a, b) => !!b.sosa - !!a.sosa || Math.abs(a.life[0] - n.born) - Math.abs(b.life[0] - n.born)));
  const say = p => { const d = Math.round(n.born - p.life[0]); return d === 0 ? t('same age') : d > 0 ? t('{n} {n|year|years} older', { n: d }) : t('{n} {n|year|years} younger', { n: -d }); };
</script>
<h2>{n.name}</h2>
<p class="kin">{n.about}</p>
{#if n.image && !gone.has(n.image)}<figure><img use:remote={n.image} src={picture(n.image, 700)} alt={n.name} referrerpolicy="no-referrer"><figcaption>{[n.credit, 'Wikimedia Commons'].filter(Boolean).join(' · ')}</figcaption></figure>{/if}
<p>{n.born} – {n.died}. {t('Born in the same place as some of the family:')} <button class="link" onclick={() => openPlace(ids)}>{l.name}</button>.</p>
<p class="note">{t('Not a relative, as far as this tree knows: a neighbour.')}</p>
{#if near.length}<h3>{t('They may have crossed paths')}</h3><Names people={near} {say} max={10}/>{/if}
<p class="acts"><a class="link" href="https://www.wikidata.org/wiki/Special:GoToLinkedPage/{locale()}wiki/{n.q}" target="_blank" rel="noopener noreferrer">Wikipedia</a></p>
