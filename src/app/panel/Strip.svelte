<script>
  /* the documents of a card, side by side */
  import { look } from '../state.svelte.js';
  import { atlas } from '../model.svelte.js';
  import { thumb } from '../lib/media.svelte.js';
  import { titleOfMedia } from '../lib/words.js';
  let { items } = $props(); const A = atlas();
</script>
{#if items.length}<div class="strip" role="list">{#each items as d, k (d)}{@const m = A.media[d]}<button role="listitem" onclick={() => look(items, k)}>{#if thumb(m.pages[0])}<img src={thumb(m.pages[0])} alt="" loading="lazy" decoding="async">{:else}<i>PDF</i>{/if}<span>{titleOfMedia(A, m)}</span></button>{/each}</div>{/if}
<style>
  .strip{display:flex;gap:16px;overflow-x:auto;margin:22px -34px 6px;padding:0 34px 12px;scroll-snap-type:x proximity;scroll-padding:34px;scrollbar-width:thin;scrollbar-color:var(--hair) transparent;overscroll-behavior-x:contain}
  button{flex:0 0 auto;width:176px;scroll-snap-align:start;font-size:17px;line-height:1.28;color:var(--pale)}
  button:first-child:last-child{width:236px}button:first-child:last-child img{height:178px}
  img,i{display:block;width:100%;height:132px;object-fit:cover;object-position:50% 20%;filter:sepia(.12);transition:filter .3s;margin-bottom:8px;background:#E9E1D0}i{display:grid;place-items:center;font-size:24px}
  button:hover img{filter:none}button:hover span{color:var(--ink)}
  @media(max-width:760px){.strip{margin-inline:-22px;padding-inline:22px;scroll-padding:22px}button{width:156px}img,i{height:117px}}
</style>
