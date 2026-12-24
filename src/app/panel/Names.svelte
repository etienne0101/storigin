<script>
  import { pick, S } from '../state.svelte.js';
  import { fullName, years } from '../model.svelte.js';
  import { t } from '../../i18n/index.svelte.js';
  let { people, max = 12, say = null } = $props(); let all = $state(false);
</script>
<ul>{#each all ? people : people.slice(0, max) as q (q.id)}<li><button onclick={() => pick(q, true)} onpointerenter={() => S.hover = q.id} onpointerleave={() => S.hover = null}><span class="link">{fullName(q)}</span><small>{say ? say(q) : years(q)}</small></button></li>{/each}</ul>
{#if !all && people.length > max}<p class="acts"><button class="link" onclick={() => all = true}>{t('See all {n} names', { n: people.length })}</button></p>{/if}
