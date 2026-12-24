/* Everything stays in this browser: one small IndexedDB database, no server. */
const STORES = ['files', 'blobs', 'net', 'kv']; let db;
const open = () => db ||= new Promise((ok, no) => { const r = indexedDB.open('storigin', 1); r.onupgradeneeded = () => STORES.forEach(s => r.result.createObjectStore(s)); r.onsuccess = () => ok(r.result); r.onerror = () => { db = null; no(r.error); }; });
const run = async (store, mode, f) => { const d = await open(); return new Promise((ok, no) => { const t = d.transaction(store, mode), r = f(t.objectStore(store)); t.oncomplete = () => ok(r?.result); t.onerror = t.onabort = () => no(t.error); }); };
export const get = (s, k) => run(s, 'readonly', o => o.get(k)), set = (s, k, v) => run(s, 'readwrite', o => o.put(v, k)), clear = s => run(s, 'readwrite', o => o.clear());
export const all = async s => { const [k, v] = await Promise.all([run(s, 'readonly', o => o.getAllKeys()), run(s, 'readonly', o => o.getAll())]); return k.map((x, i) => [x, v[i]]); };
export const wipe = () => Promise.all(STORES.map(clear));
/* answers from the outside world: memory first, then the database */
export function netCache() { const m = new Map(); return { async get(k) { if (m.has(k)) return m.get(k); const v = await get('net', k).catch(() => undefined); if (v !== undefined) m.set(k, v); return v; }, async set(k, v) { m.set(k, v); await set('net', k, v).catch(() => { }); } }; }
