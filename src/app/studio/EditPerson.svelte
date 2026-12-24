<script>
  import { addEdits, workshop } from './workshop.svelte.js';
  import { fullName } from '../model.svelte.js';
  import { t } from '../../i18n/index.svelte.js';
  let { p, done } = $props();
  const M = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'], one = a => [a[2], a[1] && M[a[1] - 1], a[0]].filter(Boolean).join(' '), ged = d => !d ? '' : d.q === 'between' ? `BET ${one(d.a)} AND ${one(d.b)}` : d.q === 'span' ? `FROM ${one(d.a)} TO ${one(d.b)}` : ({ about: 'ABT ', before: 'BEF ', after: 'AFT ' }[d.q] || '') + one(d.a);
  const was = { given: p.given || '', surname: p.surname || '', occupation: p.occupation || '', bio: p.bio || '', bd: ged(p.birth?.date), dd: ged(p.death?.date), bp: '', dp: '' }; let f = $state({ ...was });
  const save = async e => { e.preventDefault(); const set = {}; for (const k of ['given', 'surname', 'occupation', 'bio']) if (f[k] !== was[k]) set[k] = f[k].trim(); for (const [k, d, l] of [['birth', 'bd', 'bp'], ['death', 'dd', 'dp']]) if (f[d] !== was[d] || f[l]) set[k] = { ...(f[d] !== was[d] ? { date: f[d] } : {}), ...(f[l] ? { place: f[l] } : {}) }; done(); if (Object.keys(set).length) await addEdits([{ op: 'person', id: p.id, set }]); };
</script>
<form onsubmit={save} aria-label={t('Correct or complete')}>
  <h3>{fullName(p)}</h3>
  <label>{t('First names')}<input bind:value={f.given}></label><label>{t('Surname')}<input bind:value={f.surname}></label>
  <label>{t('Birth date')}<input bind:value={f.bd} placeholder="3 MAY 1802, ABT 1700…"></label><label>{t('Birthplace')}<input bind:value={f.bp} placeholder={p.birth?.label || t('unchanged')}></label>
  <label>{t('Death date')}<input bind:value={f.dd} placeholder="1871"></label><label>{t('Place of death')}<input bind:value={f.dp} placeholder={p.death?.label || t('unchanged')}></label>
  <label>{t('Occupation')}<input bind:value={f.occupation}></label><label>{t('In your own words')}<textarea rows="6" bind:value={f.bio}></textarea></label>
  <p class="note">{t('Your export is not changed. The correction is kept beside it, and applied again at the next import.')}</p>
  <div class="acts"><button class="link" disabled={workshop.busy}>{t('Save')}</button><button type="button" class="link" onclick={done}>{t('Cancel')}</button></div>
</form>
<style>form{border-top:1px solid var(--ink);margin-top:20px}label{display:block;font:400 16px "Alegreya Sans";color:var(--pale);margin-top:12px}input,textarea{display:block;width:100%;font:400 19px Spectral;color:var(--ink);background:#FBF7ED;border:0;border-bottom:1px solid var(--ink);padding:7px 8px;border-radius:0}</style>
