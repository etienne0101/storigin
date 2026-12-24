<script>
  import { S, openBooklet } from '../state.svelte.js';
  import { atlas, man, list } from '../model.svelte.js';
  import { TRADE } from '../lib/trades.js';
  import { t } from '../../i18n/index.svelte.js';
  import Names from './Names.svelte';
  let { k } = $props(); const A = atlas(), y = $derived(Math.floor(S.year));
  const all = $derived(A.house[S.side].filter(p => p.trades?.includes(k)).sort((a, b) => a.life[0] - b.life[0])), active = $derived(all.filter(p => p.life[0] + 14 <= y && y <= Math.min(p.life[1], p.life[0] + 68))), rest = $derived(all.filter(p => !active.includes(p)));
  const say = p => { const w = p.occupation.split(/\s*[,;.]\s+/)[0]; return w.length > 28 ? w.slice(0, 26) + '…' : w; };
  const towns = $derived.by(() => { const c = new Map(); for (const p of all) { const e = p.trail?.[0]?.[1]; if (e != null) c.set(A.places[e].name, (c.get(A.places[e].name) || 0) + 1); } return [...c].sort((a, b) => b[1] - a[1]).filter(x => x[1] > 1).slice(0, 4).map(x => x[0]); });
  const handed = $derived.by(() => { let n = 0, m = 0; for (const p of all) { const f = man(p) && A.get(p.father); if (f?.trades?.length) { n++; if (f.trades.includes(k)) m++; } } return { n, m }; });
</script>
<h2>{t(TRADE[k][0])}</h2>
<p class="kin">{t('{n} {n|person|people} in the family', { n: all.length })}</p>
<p>{t(TRADE[k][1])}</p>
{#if towns.length}<p>{t('Mostly in {x}.', { x: list(towns) })}{#if handed.n > 5}{' '}{t('Of {n} men whose father’s trade is also known, {m} did the same.', handed)}{/if}</p>{/if}
{#if active.length}<h3>{t('In {y}', { y })}</h3><Names people={active} {say}/>{/if}
{#if rest.length}<h3>{active.length ? t('At other times') : t('In the family')}</h3><Names people={rest} {say} max={active.length ? 6 : 14}/>{/if}
{#if all.length > 3}<p class="acts"><button class="link" onclick={() => openBooklet('t' + k)}>{t('Leaf through the booklet of this trade')}</button></p>{/if}
