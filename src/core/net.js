/* One polite door to the outside world.
   - per host: how many requests at once, and how long between two
   - honours Retry-After, backs off, then gives up on the host and says so instead of blocking the import
   - every useful answer is cached, so a second import costs nothing */
const RULES = {
  'nominatim.openstreetmap.org': { at: 1, every: 1100 }, // usage policy: one per second at most
  'query.wikidata.org': { at: 2, every: 250 },
  'www.wikidata.org': { at: 1, every: 300 },
  'commons.wikimedia.org': { at: 1, every: 300 },
  'geocoding-api.open-meteo.com': { at: 4, every: 60 },
  'archive-api.open-meteo.com': { at: 3, every: 120 },
  'data.geopf.fr': { at: 6, every: 25 },
  'www.ncei.noaa.gov': { at: 4, every: 80 },
};
const wiki = h => /\.wikipedia\.org$/.test(h) ? { at: 1, every: 300 } : null;
const sleep = ms => new Promise(r => setTimeout(r, ms));

export function createNet({ cache = null, fetch: go = globalThis.fetch.bind(globalThis), agent = null, offline = false, patience = 75 } = {}) {
  const lanes = new Map(), down = new Map(), stats = {};
  const lane = h => lanes.get(h) || lanes.set(h, { busy: 0, next: 0, wait: [], ...(RULES[h] || wiki(h) || { at: 6, every: 0 }) }).get(h);
  async function enter(l) {
    while (l.busy >= l.at) await new Promise(r => l.wait.push(r));
    l.busy++; const now = Date.now(), t = Math.max(now, l.next); l.next = t + l.every; if (t > now) await sleep(t - now);
  }
  const leave = l => { l.busy--; l.wait.shift()?.(); };
  async function request(url, opts = {}) {
    const host = new URL(url).host, l = lane(host), s = (stats[host] ||= { ok: 0, failed: 0 });
    if (offline) throw Object.assign(new Error('offline'), { host });
    for (let k = 0; ; k++) {
      if (down.has(host)) throw Object.assign(new Error(down.get(host)), { host, down: true });
      await enter(l); let r, pause = 0, silent = false;
      try {
        r = await go(url, { ...opts, headers: { ...(agent ? { 'user-agent': agent } : {}), ...opts.headers }, signal: AbortSignal.timeout(opts.timeout || 40000) });
        if (r.ok) { const v = await (opts.as === 'buffer' ? r.arrayBuffer() : opts.as === 'text' ? r.text() : r.json()); s.ok++; l.bad = 0; return v; }
        if ([400, 403, 404, 414].includes(r.status)) { s.failed++; throw Object.assign(new Error(host + ' answered ' + r.status), { host, status: r.status, final: true }); }
        pause = +(r.headers.get('retry-after') || 0);
        if (pause > patience) down.set(host, 'busy, asked to come back in ' + Math.ceil(pause / 60) + ' min');
      } catch (e) { if (e.final) throw e; silent = !r; }
      finally { leave(l); }
      l.bad = (l.bad || 0) + 1;
      if (l.bad >= 8 && !down.has(host)) down.set(host, 'not answering');
      if (k >= (silent ? 2 : 4)) { // no answer at all: insist less than when asked to wait
        s.failed++; throw Object.assign(new Error(host + ' did not answer'), { host }); }
      await sleep(Math.min(patience * 1000, pause ? pause * 1000 + 500 : 1200 * 2 ** k));
    }
  }
  /* key: the cache key; the answer is stored after `pick`, so only what is useful is kept */
  async function get(url, { key = url, pick = x => x, ...opts } = {}) {
    if (cache) { const c = await cache.get(key); if (c !== undefined) return c; }
    const v = pick(await request(url, opts)); if (cache && v !== undefined) await cache.set(key, v); return v;
  }
  return { get, request, cache, stats, down, get offline() { return offline; } };
}
export const memoryCache = (m = new Map()) => ({ get: async k => m.get(k), set: async (k, v) => void m.set(k, v), map: m });
