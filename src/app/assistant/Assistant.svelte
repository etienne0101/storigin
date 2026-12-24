<script>
  import { S, small } from '../state.svelte.js';
  import { PROVIDERS, defaultModel } from './providers.js';
  import { TOOLS, run, toEdit, SYSTEM } from './tools.js';
  import { workshop, addEdits } from '../studio/workshop.svelte.js';
  import { atlas, fullName } from '../model.svelte.js';
  import { t, locale } from '../../i18n/index.svelte.js';
  const kept = (() => { try { return JSON.parse(localStorage.getItem('storigin-ai')) || {}; } catch { return {}; } })();
  let provider = $state(PROVIDERS[kept.provider] ? kept.provider : 'claude'), key = $state(kept.key || ''), remember = $state(!!kept.key), model = $state(kept.model || ''), models = $state.raw([]), ready = $state(false), busy = $state(false), error = $state(''), text = $state(''), log = $state([]), answers = [], chat = null, stop = null, end = $state();
  const P = $derived(PROVIDERS[provider]);
  const keep = () => { try { if (remember) localStorage.setItem('storigin-ai', JSON.stringify({ provider, key, model })); else localStorage.removeItem('storigin-ai'); } catch { } };
  async function connect(e) { e?.preventDefault(); busy = true; error = ''; try { models = await P.models(key.trim()); if (!models.includes(model)) model = defaultModel(P, models); ready = true; keep(); } catch (x) { error = explain(x); } busy = false; }
  const explain = x => x.status === 401 || x.status === 403 ? t('This key was refused.') : x.status === 429 ? t('The provider asks to slow down, or the account has no credit left.') : x.name === 'AbortError' || /abort/i.test(x.message) ? '' : x instanceof TypeError || /fetch|network|connection/i.test(x.message) ? t('The provider cannot be reached.') : x.message;
  const down = () => requestAnimationFrame(() => end?.scrollIntoView({ block: 'end' }));
  const NAMES = { overview: 'Looks at the atlas', list_problems: 'Lists what needs work', search_people: 'Searches the tree', get_person: 'Reads a life', find_place: 'Looks for a place', encyclopaedia: 'Reads Wikipedia', show: 'Shows it on screen' };
  async function use(c) {
    if (c.bad) return { error: true, content: 'INVALID_JSON: the input could not be read, send it again.' };
    if (c.name === 'propose') { const good = [], bad = []; for (const x of Array.isArray(c.input.items) ? c.input.items : []) try { good.push({ x, edit: toEdit(x), state: 'open' }); } catch (e) { bad.push(e.message); } if (good.length) log.push({ kind: 'offer', items: good }); return { content: `${good.length} shown to the reader, who will answer. ${bad.length ? 'Not shown: ' + bad.join(' ') : ''}`, error: !good.length }; }
    if (!Object.hasOwn(run, c.name)) return { error: true, content: 'Unknown tool.' }; log.push({ kind: 'act', name: c.name, detail: c.input.query || c.input.title || (c.name === 'get_person' && fullName(atlas().get(c.input.id) || {})) || '' });
    try { return { content: String(await run[c.name](c.input)) }; } catch (e) { return { error: true, content: e.message }; }
  }
  async function send(say) {
    say = (say ?? text).trim(); if (!say || busy) return; text = ''; error = ''; busy = true; log.push({ kind: 'me', text: say }); down(); stop = new AbortController();
    try {
      chat ||= await P.chat({ key: key.trim(), model, system: SYSTEM(locale()), tools: TOOLS }); chat.user((answers.length ? `[Answers to the proposals: ${answers.join('; ')}]\n\n` : '') + say); answers = [];
      for (let n = 0; n < 24; n++) {
        let out = null; const r = await chat.turn(d => { if (!out) { log.push({ kind: 'ai', text: '' }); out = log.at(-1); } out.text += d; down(); }, stop.signal);
        if (r.stop === 'refusal') { error = t('The provider declined to answer this.'); chat = null; break; } if (r.stop === 'length') { error = t('The answer was too long and was cut. Ask for less at a time.'); break; } if (!r.calls.length) break;
        const res = []; for (const c of r.calls) res.push({ id: c.id, own: c.own, name: c.name, ...await use(c) }); chat.results(res); down();
      }
    } catch (e) { error = explain(e); chat = null; }
    busy = false; down();
  }
  const about = i => i.edit.op === 'place' ? `${i.edit.label} → ${i.edit.name} (${i.edit.lat.toFixed(2)}, ${i.edit.lon.toFixed(2)})` : i.edit.op === 'media' ? `${i.edit.file.split('/').pop()} → ${i.edit.people.map(p => fullName(atlas().get(p) || {})).join(', ')}` : i.edit.op === 'story' ? `${i.edit.title}, ${i.edit.years[0]}. ${i.edit.text}` : i.edit.op === 'event' ? `${fullName(atlas().get(i.edit.id) || {})}: ${[i.edit.event.type, i.edit.event.date, i.edit.event.place, i.edit.event.text].filter(Boolean).join(', ')}` : `${fullName(atlas().get(i.edit.id) || {})}: ${Object.entries(i.edit.set).map(([k, v]) => `${k} = ${typeof v === 'string' ? v : Object.values(v).join(', ')}`).join('; ')}`;
  async function decide(items, yes) { const l = items.filter(i => i.state === 'open'); if (!l.length) return; const names = l.map(about); l.forEach((i, k) => { i.state = yes ? 'yes' : 'no'; answers.push(`${yes ? 'accepted' : 'refused'}: ${names[k].slice(0, 160)}`); }); if (yes) await addEdits(l.map(i => $state.snapshot(i.edit))); }
  const IDEAS = ['Find the places that are missing from the map', 'Tie my pictures to the right people', 'Check the dates that look wrong', 'Write the story of one ancestor with me'];
</script>
<aside class={{ small: small() }} aria-label={t('Assistant')}>
  <button class="x" onclick={() => S.assistant = false} aria-label={t('Close')}><svg width="24" height="24" viewBox="0 0 24 24" aria-hidden="true"><path d="m5 5 14 14M19 5 5 19" stroke="currentColor" stroke-width="1.5" fill="none"/></svg></button>
  <div class="body scroll"><h2>{t('Assistant')}</h2>
    {#if !ready}
      <p>{t('An AI can find missing places, tie pictures to people, spot wrong dates and write with you. You accept or refuse each change.')}</p>
      <form onsubmit={connect}><div class="who" role="radiogroup" aria-label={t('Provider')}>{#each Object.entries(PROVIDERS) as [k, p]}<button type="button" role="radio" aria-checked={provider === k} class:on={provider === k} onclick={() => { if (provider !== k) { provider = k; key = ''; model = ''; error = ''; } }}>{p.name}</button>{/each}</div>
        <label>{t('Your API key')}<input type="password" bind:value={key} autocomplete="off" spellcheck="false" required></label><p class="note"><a class="link" href={P.where} target="_blank" rel="noopener noreferrer">{t('Get a key')}</a>. {t('The provider bills you directly.')}</p>
        <label class="tick"><input type="checkbox" bind:checked={remember}> {t('Remember the key in this browser. Do not tick this on a shared computer.')}</label>
        <p class="note">{t('What you write and the parts of the atlas it reads are sent to the provider you choose. Living people are not in the atlas, so they are never sent.')}</p><button class="link go" disabled={busy || !key.trim()}>{busy ? t('Checking the key…') : t('Start')}</button></form>
    {:else}
      <p class="note top"><select aria-label={t('Model')} bind:value={model} onchange={() => { chat = null; keep(); }} disabled={busy}>{#each models as m}<option>{m}</option>{/each}</select><button class="link" onclick={() => { ready = false; chat = null; }}>{t('Change')}</button></p>
      {#if !log.length}<ul>{#each IDEAS as i}<li><button class="link" onclick={() => send(t(i))}>{t(i)}</button></li>{/each}</ul>{/if}
      <div aria-live="polite">{#each log as m}{#if m.kind === 'me'}<p class="me">{m.text}</p>{:else if m.kind === 'ai'}{#each m.text.replace(/\*\*|^#+ /gm, '').split(/\n+/).filter(Boolean) as l}<p class="ai">{l}</p>{/each}{:else if m.kind === 'act'}<p class="act">{t(NAMES[m.name])}{m.detail ? ': ' + m.detail : ''}</p>
        {:else}<div class="offer">{#each m.items as i}<div class={['item', i.state]}><p>{about(i)}</p><p class="note">{i.x.reason}</p>{#if i.state === 'open'}<p class="acts"><button class="link" disabled={workshop.busy} onclick={() => decide([i], true)}>{t('Accept')}</button><button class="link" onclick={() => decide([i], false)}>{t('Refuse')}</button></p>{:else}<p class="note">{i.state === 'yes' ? t('Accepted') : t('Refused')}</p>{/if}</div>{/each}{#if m.items.filter(i => i.state === 'open').length > 1}<p class="acts"><button class="link" disabled={workshop.busy} onclick={() => decide(m.items, true)}>{t('Accept them all')}</button></p>{/if}</div>{/if}{/each}</div>
      {#if busy}<p class="act">{t('Working…')} <button class="link" onclick={() => stop?.abort()}>{t('Stop')}</button></p>{/if}
    {/if}
    {#if error}<p class="error" role="alert">{error}</p>{/if}<div bind:this={end}></div></div>
  {#if ready}<form class="say" onsubmit={e => { e.preventDefault(); send(); }}><textarea rows="2" bind:value={text} placeholder={t('Write here')} aria-label={t('Write here')} onkeydown={e => { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); send(); } }}></textarea><button class="link" disabled={busy || !text.trim()}>{t('Send')}</button></form>{/if}
</aside>
<style>
  aside{position:fixed;right:0;top:0;bottom:0;width:min(480px,40vw);min-width:380px;background:var(--paper);border-left:1px solid var(--ink);z-index:18;display:flex;flex-direction:column}aside.small{width:100%;min-width:0;top:8dvh;border-left:0;border-top:1px solid var(--ink)}
  .x{position:absolute;right:14px;top:10px;width:44px;height:44px;display:grid;place-items:center;z-index:2;background:var(--paper)}.body{flex:1;padding:26px 30px 24px;min-height:0}h2{font-size:34px;line-height:1.12;color:var(--b);margin-bottom:12px}p{margin-bottom:.5em;overflow-wrap:break-word}
  .who{display:flex;flex-wrap:wrap;gap:0 22px;margin:14px 0}.who button{padding:8px 0;color:var(--pale);border-bottom:1.5px solid transparent;font-size:21px}.who .on{color:var(--b);border-color:var(--b)}label{display:block;margin-top:14px}input[type=password],textarea{display:block;width:100%;font:400 19px Spectral;color:var(--ink);background:#FBF7ED;border:0;border-bottom:1px solid var(--ink);padding:8px;border-radius:0;resize:none}.tick input{accent-color:var(--A);margin-right:6px}
  .note{color:var(--pale);font-size:17px;line-height:1.4;margin-top:8px}.go{color:var(--b);font-size:23px;padding:10px 0;margin-top:8px}.top{display:flex;gap:16px;align-items:baseline}select{font:400 17px "Alegreya Sans";background:none;border:0;color:var(--ink);max-width:70%}ul{list-style:none;padding:0;margin:14px 0}li button{color:var(--b);padding:8px 0;text-align:left}
  .me{margin:22px 0 12px;font-style:italic;border-left:2px solid var(--b);padding-left:14px;white-space:pre-wrap}.act{color:var(--pale);font:400 16px "Alegreya Sans"}.offer{border-top:1px solid var(--ink);margin:14px 0}.item{border-bottom:1px solid var(--hair);padding:12px 0}.item p{margin:0}.no{opacity:.5}.acts{display:flex;gap:24px;margin-top:4px!important}.acts button{color:var(--b);padding:6px 0}.error{color:var(--A);margin-top:12px}
  .say{border-top:1px solid var(--ink);padding:12px 30px 16px;display:grid;grid-template-columns:1fr auto;gap:14px;align-items:end}.say button{padding:10px 0;color:var(--b)}
</style>
