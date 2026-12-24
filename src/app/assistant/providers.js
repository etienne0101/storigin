/* Four providers, one small contract:
     chat.user(text)                       add what the reader typed
     chat.turn(onText, signal)             one answer: { calls:[{id,name,input,bad?}], stop }
     chat.results([{id,name,content,error}])   what the tools found
   The history stays in each provider's own format and is only ever added to.
   The key goes from this browser to the provider, and nowhere else. */
const post = async (url, headers, body, signal) => { const r = await fetch(url, { method: body ? 'POST' : 'GET', headers: { ...(body ? { 'content-type': 'application/json' } : {}), ...headers }, body: body && JSON.stringify(body), signal }); if (!r.ok) { let m = ''; try { const j = await r.json(); m = j.error?.message || j.message || j.detail || ''; } catch { } throw Object.assign(Error(typeof m === 'string' && m ? m : 'HTTP ' + r.status), { status: r.status }); } return r.json(); };
const parse = s => { try { const v = typeof s === 'string' ? JSON.parse(s || '{}') : s; return v && typeof v === 'object' ? { input: v } : { bad: true }; } catch { return { bad: true }; } };
const newest = l => l.sort((a, b) => (b.created || 0) - (a.created || 0));

/* ——— Claude, with the official SDK ——— */
const sdk = async key => { const { default: Anthropic } = await import('@anthropic-ai/sdk'); return new Anthropic({ apiKey: key, dangerouslyAllowBrowser: true }); };
const claude = {
  name: 'Claude', where: 'https://platform.claude.com/settings/keys', preferred: 'claude-opus-5-6',
  async models(key) { const o = []; for await (const m of (await sdk(key)).models.list({ limit: 100 })) o.push(m.id); return o; },
  async chat({ key, model, system, tools }) {
    const client = await sdk(key), messages = [], old = /haiku-4|-4-[0-5]\b|-3-/.test(model), T = tools.map(x => ({ name: x.name, description: x.description, input_schema: x.schema, eager_input_streaming: true }));
    return {
      user: text => messages.push({ role: 'user', content: text }),
      async turn(onText, signal) {
        const s = client.beta.messages.stream({ model, max_tokens: 16000, system: [{ type: 'text', text: system, cache_control: { type: 'ephemeral' } }], tools: T, messages, ...(old ? {} : { thinking: { type: 'adaptive' }, output_config: { effort: 'medium' } }), ...(old || /haiku/.test(model) ? {} : { betas: ['server-side-fallback-2026-07-01'], fallbacks: 'default' }) }, { signal });
        s.on('text', d => onText(d)); const m = await s.finalMessage();
        /* a refused or cut answer is not kept, and none of its tools is run */
        if (m.stop_reason === 'refusal' || m.stop_reason === 'schema_enforcement_failed') { return { calls: [], stop: 'refusal' }; }
        const uses = m.content.filter(b => b.type === 'tool_use'); if (uses.length && m.stop_reason !== 'tool_use') return { calls: [], stop: 'length' };
        messages.push({ role: 'assistant', content: m.content }); return { calls: uses.map(b => ({ id: b.id, name: b.name, ...parse(b.input) })), stop: m.stop_reason === 'max_tokens' ? 'length' : 'end' };
      },
      results: l => messages.push({ role: 'user', content: l.map(r => ({ type: 'tool_result', tool_use_id: r.id, content: r.content, ...(r.error ? { is_error: true } : {}) })) }),
    };
  },
};
/* ——— OpenAI and Mistral share one format ——— */
const completions = (o, url) => ({
  ...o,
  async models(key) { const j = await post(url + '/models', { authorization: 'Bearer ' + key }); return newest(j.data || []).filter(o.keep).map(m => m.id); },
  async chat({ key, model, system, tools }) {
    const messages = [{ role: 'system', content: system }], T = tools.map(x => ({ type: 'function', function: { name: x.name, description: x.description, parameters: x.schema } }));
    return {
      user: text => messages.push({ role: 'user', content: text }),
      async turn(onText, signal) { const j = await post(url + '/chat/completions', { authorization: 'Bearer ' + key }, { model, messages, tools: T }, signal), c = j.choices?.[0], m = c?.message; if (!m) throw Error('empty answer'); const text = Array.isArray(m.content) ? m.content.map(x => x.text || '').join('') : m.content || m.refusal; if (c.finish_reason === 'length') return { calls: [], stop: 'length' }; messages.push(m); if (text) onText(text); return { calls: (m.tool_calls || []).map(x => ({ id: x.id, name: x.function.name, ...parse(x.function.arguments) })), stop: c.finish_reason === 'content_filter' || m.refusal ? 'refusal' : 'end' }; },
      results: l => { for (const r of l) messages.push({ role: 'tool', tool_call_id: r.id, name: r.name, content: r.content }); },
    };
  },
});
const openai = completions({ name: 'ChatGPT', where: 'https://platform.openai.com/api-keys', keep: m => /^(gpt-|o\d)/.test(m.id) && !/audio|realtime|image|search|transcribe|tts|instruct|codex|gpt-3|gpt-4/.test(m.id), choose: l => l.find(m => /^gpt-[\d.]+$/.test(m)) }, 'https://api.openai.com/v1');
const mistral = completions({ name: 'Mistral', where: 'https://console.mistral.ai/api-keys', keep: m => m.capabilities?.function_calling !== false && !/embed|ocr|moderation|transcribe|voxtral/.test(m.id), choose: l => l.find(m => m === 'mistral-large-latest') || l.find(m => /large/.test(m)) }, 'https://api.mistral.ai/v1');
/* ——— Gemini ——— */
const G = 'https://generativelanguage.googleapis.com/v1beta/';
const gemini = {
  name: 'Gemini', where: 'https://aistudio.google.com/apikey', choose: l => l.find(m => /^gemini-[\d.]+-pro$/.test(m)) || l.find(m => /pro/.test(m)) || l.find(m => /^gemini-[\d.]+-flash$/.test(m)),
  async models(key) { const j = await post(G + 'models?pageSize=200', { 'x-goog-api-key': key }); return (j.models || []).filter(m => m.supportedGenerationMethods?.includes('generateContent') && /gemini/.test(m.name) && !/image|tts|audio|live|embedding|robotics|computer/.test(m.name)).map(m => m.name.replace('models/', '')).sort((a, b) => b.localeCompare(a, undefined, { numeric: true })); },
  async chat({ key, model, system, tools }) {
    const contents = [], T = [{ functionDeclarations: tools.map(x => ({ name: x.name, description: x.description, parametersJsonSchema: x.schema })) }];
    return {
      user: text => contents.push({ role: 'user', parts: [{ text }] }),
      async turn(onText, signal) { const j = await post(`${G}models/${encodeURIComponent(model)}:generateContent`, { 'x-goog-api-key': key }, { systemInstruction: { parts: [{ text: system }] }, contents, tools: T }, signal), c = j.candidates?.[0]; if (!c?.content?.parts) return { calls: [], stop: j.promptFeedback?.blockReason || /SAFETY|PROHIBITED|BLOCK/.test(c?.finishReason) ? 'refusal' : 'length' }; if (c.finishReason === 'MAX_TOKENS') return { calls: [], stop: 'length' }; contents.push(c.content); const text = c.content.parts.filter(p => p.text && !p.thought).map(p => p.text).join(''); if (text) onText(text); return { calls: c.content.parts.filter(p => p.functionCall).map((p, i) => ({ id: p.functionCall.id || 'c' + i, own: p.functionCall.id, name: p.functionCall.name, ...parse(p.functionCall.args || {}) })), stop: 'end' }; },
      results: l => contents.push({ role: 'user', parts: l.map(r => ({ functionResponse: { ...(r.own ? { id: r.own } : {}), name: r.name, response: r.error ? { error: r.content } : { result: r.content } } })) }),
    };
  },
};
export const PROVIDERS = { claude, openai, gemini, mistral };
export const defaultModel = (p, list) => (p.preferred && (!list.length || list.includes(p.preferred)) ? p.preferred : p.choose?.(list)) || list[0] || '';
