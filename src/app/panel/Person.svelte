<script>
  import { remote, gone } from '../lib/remote.svelte.js';
  import { S, pick, go, look, openEvent, openBooklet, openTrade } from '../state.svelte.js';
  import { atlas, fullName, years, kinship, man, first, when, placeName, list } from '../model.svelte.js';
  import { birthOf, deathOf, unionOf, estimate, weatherOf, skyOf, solidity, eventName, titleOfMedia } from '../lib/words.js';
  import { lived, titleOf } from '../lib/history.js';
  import { large } from '../lib/media.svelte.js';
  import { cap } from '../../core/text.js';
  import { picture } from '../../core/enrich.js';
  import { workshop } from '../studio/workshop.svelte.js';
  import { t } from '../../i18n/index.svelte.js';
  import Sky from './Sky.svelte'; import Strip from './Strip.svelte'; import Names from './Names.svelte'; import Edit from '../studio/EditPerson.svelte';
  let { p } = $props(); const A = atlas(); let open = $state(false), editing = $state(false);
  const docs = $derived(p.media || []), k = $derived(docs.findIndex(d => A.media[d].kind === 'photo' && A.media[d].pages[0].ext !== 'pdf')), face = $derived(k < 0 ? null : A.media[docs[k]]), wd = $derived(A.matches[p.id]), w = $derived(A.weather[p.id]), sky = $derived(weatherOf(w));
  const notes = $derived((p.notes || []).join('\n')), long = $derived(notes.length > 420), text = $derived(long && !open ? notes.slice(0, 340).replace(/\s+\S*$/, '') + '…' : notes);
  const times = $derived(A.branch[S.side].times.get(p.id) || 0), kids = $derived(A.children(p)), sibs = $derived(A.siblings(p)), father = $derived(A.get(p.father)), mother = $derived(A.get(p.mother)), child = $derived(p.sosa > 1 ? A.path(p, S.side)[1] : null), seen = $derived(p.living ? [] : lived(A, p, S.side)), proof = $derived(solidity(p));
  const facts = $derived((p.events || []).filter(e => e.type !== 'occupation' || e.date));
</script>
{#snippet row(q, label)}<li><span>{label}</span><button onclick={() => pick(q)} onpointerenter={() => S.hover = q.id} onpointerleave={() => S.hover = null}><span class="link">{fullName(q)}</span>{#if years(q)}<small>{years(q)}</small>{/if}</button></li>{/snippet}
<h2>{fullName(p)}</h2>
<p class="kin">{kinship(A, p, S.side)}{p.title ? ', ' + p.title : ''}</p>
{#if face}<figure style="max-width:{Math.max(220, Math.round((face.pages[0].w || 500) / 2.1))}px"><button onclick={() => look(docs, k)} aria-label={t('Enlarge')}><img src={large(face.pages[0])} alt={titleOfMedia(A, face)} width={face.pages[0].w} height={face.pages[0].h}></button></figure>
{:else if wd?.image && !gone.has(wd.image)}<figure><img use:remote={wd.image} src={picture(wd.image, 700)} alt={wd.name} referrerpolicy="no-referrer"><figcaption>{wd.credit || ''} · Wikimedia Commons</figcaption></figure>{/if}
{#if p.living}<p>{t('Nothing is published about living people.')}</p>
{:else}
  {#if birthOf(A, p)}<p>{birthOf(A, p)}</p>{/if}
  {#if sky && p.birth?.date}<div class="sky"><Sky sky={skyOf(w)} kind={w.kind}/><p>{sky[0]}<small>{sky[1]}</small></p></div>{/if}
  {#if deathOf(A, p)}<p>{deathOf(A, p)}</p>{/if}
  {#if estimate(A, p)}<p>{estimate(A, p)}</p>{/if}
  {#each (p.unions || []).filter(u => !u.hidden) as u}{@const [a, b] = unionOf(A, p, u)}<p>{a}{#if u.with}{' '}{t('to')} <button class="link" onclick={() => pick(u.with)}>{u.name}</button>{:else if u.name}{' '}{t('to')} {u.name}{/if}.{b}</p>{/each}
  {#if p.occupation}<p>{#if p.trades?.length}<button class="link" onclick={() => openTrade(p.trades[0])}>{cap(p.occupation)}</button>{:else}{cap(p.occupation)}{/if}.</p>{/if}
  {#if wd}<p>{wd.about ? wd.about[0].toUpperCase() + wd.about.slice(1) + '. ' : ''}<a class="link" href={wd.url} target="_blank" rel="noopener noreferrer">{wd.url.includes('wikipedia') ? t('Article on Wikipedia') : t('Entry on Wikidata')}</a></p>{/if}
  {#if p.bio}<div class="notes">{#each p.bio.split('\n').filter(x => x.trim()) as l}<p>{l}</p>{/each}</div>{/if}
  {#if p.trail?.length}<p class="acts"><button class="link" onclick={() => openBooklet('p' + p.id)}>{t('Leaf through this life')}</button></p>{/if}
  <Strip items={docs}/>
  {#if notes}<div class="notes">{#each text.split('\n').filter(x => x.trim()) as l}<p>{l}</p>{/each}{#if long && !open}<button class="link more" onclick={() => open = true}>{t('Read on')}</button>{/if}</div>{/if}
  {#if facts.length}<h3>{t('Along the way')}</h3><ul class="rows facts">{#each facts as e}<li><span>{e.date ? e.date.a[0] : ''}</span><p>{eventName(e.type)}{e.place != null ? ', ' + placeName(A.places[e.place]) : e.label ? ', ' + e.label.split(',')[0] : ''}{#if e.text}<small>{e.text}</small>{/if}</p></li>{/each}</ul>{/if}
  {#if seen.length}<h3>{t('What {n} lived through', { n: first(p) })}</h3><ul class="rows line">{#each seen as v}<li><button onclick={() => openEvent(v.e)}><span>{Math.floor(v.e.years[0])}</span><span><span class="link">{titleOf(v.e)}</span>, {v.age < 1 ? t('less than a year old') : t('aged {n}', { n: Math.floor(v.age) })}</span></button></li>{/each}</ul>{/if}
{/if}
<ul class="close rows">{#if father}{@render row(father, t('Father'))}{/if}{#if mother}{@render row(mother, t('Mother'))}{/if}{#if child}{@render row(child, man(child) ? t('Son') : t('Daughter'))}{/if}</ul>
{#if kids.length > (child && !child.living ? 1 : 0)}<h3>{t('Children')}</h3><Names people={kids} max={8}/>{/if}
{#if sibs.length && !p.living}<h3>{t('Brothers and sisters')}</h3><Names people={sibs} max={6}/>{/if}
{#if p.variants}<p class="note">{t('The name is also written {x}.', { x: list(p.variants) })}</p>{/if}
{#if times > 1}<p class="note">{t('This person appears {n} times in the tree: two of its branches meet here.', { n: times })}</p>{/if}
{#if !p.living}
  {#if proof.sources.length}<details><summary>{t('Sources')}</summary>{#each proof.sources as x}<p class="note">{x}</p>{/each}</details>{:else}<p class="note">{t('The tree cites no source for this life.')}</p>{/if}
{/if}
<p class="acts">
  {#if p.trail?.length && S.view !== 'map' && !S.booklet}<button class="link" onclick={() => { const q = p.id; go('map'); pick(q, true); }}>{t('See on the map')}</button>{/if}
  {#if (father || mother) && !(S.view === 'lineage' && S.root === p.id)}<button class="link" onclick={() => { const q = p.id; S.root = q === A.start[S.side] ? null : q; if (S.view !== 'lineage') { go('lineage'); pick(q, true); } }}>{t('See the ancestors')}</button>{/if}
  {#if workshop.on && !p.living}<button class="link" onclick={() => editing = true}>{t('Correct or complete')}</button>{/if}
</p>
{#if editing}<Edit {p} done={() => editing = false}/>{/if}
<style>
  figure button{display:block;width:100%}
  .close{margin:26px 0 8px}.close:empty{display:none}.close li,.facts li{display:grid;grid-template-columns:78px 1fr;align-items:baseline}.close li>span,.facts li>span{color:var(--pale)}
  .facts li{padding:8px 0;grid-template-columns:58px 1fr}.facts p{margin:0}.facts small{display:block;line-height:1.35}
  .notes{margin:20px 0 6px}.notes p{margin-bottom:.35em}.more{padding:6px 0;color:var(--b)}
  .sky{display:flex;gap:14px;align-items:flex-start;margin:4px 0 12px}.sky p{margin:0;line-height:1.38;flex:1;min-width:0}.sky small{display:block;font-size:16px;line-height:1.35;margin-top:2px}
  details{margin-top:16px}summary{cursor:pointer;padding:6px 0;color:var(--b);text-decoration:underline;text-decoration-color:var(--hair);text-underline-offset:.22em;list-style:none}details p{overflow-wrap:anywhere}.note{margin-top:14px}
</style>
