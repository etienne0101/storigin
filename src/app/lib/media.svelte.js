/* Where an image comes from: the media/ folder of a published atlas, or the browser's own storage in the workshop. */
let local = $state.raw(null);
export const setBlobs = m => { if (local) for (const u of local.values()) URL.revokeObjectURL(u); local = m && new Map([...m].map(([k, b]) => [k, URL.createObjectURL(b)])); };
let base = 'media/'; export const setBase = b => (base = b);
const file = n => local ? local.get(n) || '' : base + n;
export const large = p => file(`${p.id}.${p.ext}`);
export const thumb = p => p.ext === 'pdf' ? '' : p.bare ? large(p) : file(`${p.id}-s.${p.ext}`);
