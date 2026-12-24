<script>
  import { remote, gone } from '../lib/remote.svelte.js';
  import { S, openNotable, openBooklet, openEvent } from '../state.svelte.js';
  import { atlas, alive, bare, list } from '../model.svelte.js';
  import { eventsFor, touches, titleOf } from '../lib/history.js';
  import { picture } from '../../core/enrich.js';
  import { t } from '../../i18n/index.svelte.js';
  import Names from './Names.svelte'; import Strip from './Strip.svelte';
  const A = atlas(), L = $derived(new Set(S.place)), l = $derived(A.places[S.place[0]]), info = $derived(A.info[l.town]), y = $derived(Math.floor(S.year));
  const traces = $derived([...L].flatMap(i => A.at[i]).filter(e => A.on(e.p, S.side) && !e.p.living)), family = $derived([...new Set(traces.map(e => e.p))].sort((a, b) => a.life[0] - b.life[0]));
  const here = $derived(A.house[S.side].filter(q => q.trail?.some(v => L.has(v[1])) && alive(q, S.year)).sort((a, b) => !!b.sosa - !!a.sosa || a.life[0] - b.life[0]));
  const half = e => e.date?.q === '' ? 50 * Math.floor(e.date.a[0] / 50) : null; let period = $state(null);
  const ages = $derived.by(() => { const c = new Map(); for (const e of traces) { const h = half(e); if (h == null) continue; (c.get(h) || c.set(h, new Set()).get(h)).add(e.p); } return [...c].sort((a, b) => a[0] - b[0]); }), max = $derived(Math.max(1, ...ages.map(([, v]) => v.size)));
  const chosen = $derived(period == null ? family.filter(p => !here.includes(p)) : [...(ages.find(([a]) => a === period)?.[1] || [])]);
  const say = p => [...new Set(traces.filter(e => e.p === p && (period == null || half(e) === period)).map(e => t(e.kind) + (e.date ? ' ' + e.date.a[0] : '')))].slice(0, 2).join(' · ');
  const born = $derived(A.notables.filter(n => n.town === l.town).slice(0, 8)), docs = $derived([...new Set(family.flatMap(p => p.media || []))].slice(0, 30)), near = $derived(eventsFor(A, S.side).filter(e => e.circles.some(c => c[2] < 720) && touches(e, l)).slice(0, 6));
  const names = $derived([...new Set(S.place.map(i => A.places[i].name))]), hamlets = $derived([...new Set(S.place.map(i => A.places[i].hamlet).filter(Boolean))]);
</script>
<h2>{l.name}</h2>
<p class="kin">{[l.region, l.country && new Intl.DisplayNames([document.documentElement.lang || 'en'], { type: 'region' }).of(l.country)].filter(Boolean).join(', ')}{names.length > 1 ? ' · ' + names.slice(1, 5).join(', ') : ''}</p>
{#if info?.image && !gone.has(info.image)}<figure><img use:remote={info.image} src={picture(info.image, 900)} alt={l.name} referrerpolicy="no-referrer"><figcaption>{[info.credit, 'Wikimedia Commons'].filter(Boolean).join(' · ')}</figcaption></figure>{/if}
{#if info?.text}<p lang={info.lang}>{info.text} <a class="link" href="https://{info.lang}.wikipedia.org/wiki/{encodeURIComponent((info.wiki[info.lang] || l.name).replace(/ /g, '_'))}" target="_blank" rel="noopener noreferrer">Wikipedia</a></p>{/if}
{#if hamlets.length}<p>{t('Hamlets named in the records: {x}.', { x: list(hamlets.slice(0, 8)) })}</p>{/if}
{#if l.unsure}<p class="note">{t('This position is a guess: the label in the tree was not precise enough.')}</p>{/if}
<p>{t('{n} {n|person|people} of the family left a trace here.', { n: family.length })}</p>
{#if ages.length > 1}<div class="bars">{#each ages as [a, v]}<button class={{ on: a === period }} aria-pressed={period === a} title="{a} – {a + 49}" onclick={() => period = period === a ? null : a}><span>{v.size}</span><i style:height="{Math.max(3, 36 * v.size / max)}px"></i>{a}</button>{/each}</div>{/if}
{#if period == null && here.length}<h3>{t('In {y}', { y })}</h3><Names people={here} max={10}/>{/if}
{#if chosen.length}<h3>{period != null ? `${period} – ${period + 49}` : here.length ? t('At other times') : t('The family here')}</h3><Names people={chosen} max={6} {say}/>{/if}
<Strip items={docs}/>
{#if born.length}<h3>{t('Also born here')}</h3><ul class="rows line">{#each born as n}<li><button onclick={() => openNotable(n)}><span>{n.born}</span><span><span class="link">{n.name}</span><br><small>{n.about}</small></span></button></li>{/each}</ul>{/if}
{#if near.length}<h3>{t('What passed through here')}</h3><ul class="rows line">{#each near as e}<li><button onclick={() => openEvent(e)}><span>{Math.floor(e.years[0])}</span><span class="link">{titleOf(e)}</span></button></li>{/each}</ul>{/if}
{#if family.length > 2}<p class="acts"><button class="link" onclick={() => openBooklet('l' + l.town)}>{t('Leaf through the booklet of this place')}</button></p>{/if}
<style>
  .bars{display:flex;gap:4px;align-items:flex-end;margin:20px 0 10px;overflow-x:auto}.bars button{flex:1 0 40px;max-width:64px;text-align:center;font:500 15px/1.4 "Alegreya Sans";color:var(--pale)}.bars span{display:block}.bars i{display:block;background:var(--b);opacity:.55;margin:0 0 3px}.on{color:var(--ink)!important}.on i{opacity:1}
</style>
