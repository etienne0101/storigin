/* A small ZIP reader over Blob slices. It never loads the whole archive, and it exposes what libraries hide:
   the raw modification time, which is how Geneanet media are tied back to their people.
   Works in the browser and in Node (fs.openAsBlob). */
const view = async (blob, a, b) => new DataView(await blob.slice(a, b).arrayBuffer());
const utf8 = new TextDecoder('utf-8', { fatal: true });
/* the historic default when an archive does not declare UTF-8 */
const CP437 = 'ÇüéâäàåçêëèïîìÄÅÉæÆôöòûùÿÖÜ¢£¥₧ƒáíóúñÑªº¿⌐¬½¼¡«»░▒▓│┤╡╢╖╕╣║╗╝╜╛┐└┴┬├─┼╞╟╚╔╩╦╠═╬╧╨╤╥╙╘╒╓╫╪┘┌█▄▌▐▀αßΓπΣσµτΦΘΩδ∞φε∩≡±≥≤⌠⌡÷≈°∙·√ⁿ²■ ';
function name(bytes) {
  try { return utf8.decode(bytes); } catch { return Array.from(bytes, c => c < 128 ? String.fromCharCode(c) : CP437[c - 128]).join(''); }
}

export async function readZip(blob) {
  const size = blob.size, tailAt = Math.max(0, size - 65557), tail = await view(blob, tailAt, size);
  let e = tail.byteLength - 22;
  while (e >= 0 && tail.getUint32(e, true) !== 0x06054b50) e--;
  if (e < 0) throw new Error('This file is not a readable ZIP archive.');
  let count = tail.getUint16(e + 10, true), dirSize = tail.getUint32(e + 12, true), dirAt = tail.getUint32(e + 16, true);
  if (count === 0xffff || dirAt === 0xffffffff || dirSize === 0xffffffff) { // ZIP64
    const loc = e - 20;
    if (loc >= 0 && tail.getUint32(loc, true) === 0x07064b50) {
      const at = Number(tail.getBigUint64(loc + 8, true)), z = await view(blob, at, at + 56);
      count = Number(z.getBigUint64(32, true)); dirSize = Number(z.getBigUint64(40, true)); dirAt = Number(z.getBigUint64(48, true));
    }
  }
  const dir = await view(blob, dirAt, dirAt + dirSize), out = [];
  for (let p = 0, k = 0; k < count && p + 46 <= dir.byteLength; k++) {
    if (dir.getUint32(p, true) !== 0x02014b50) break;
    const method = dir.getUint16(p + 10, true), time = dir.getUint16(p + 12, true), date = dir.getUint16(p + 14, true);
    let comp = dir.getUint32(p + 20, true), raw = dir.getUint32(p + 24, true), at = dir.getUint32(p + 42, true);
    const n = dir.getUint16(p + 28, true), x = dir.getUint16(p + 30, true), c = dir.getUint16(p + 32, true);
    const path = name(new Uint8Array(dir.buffer, dir.byteOffset + p + 46, n));
    for (let q = p + 46 + n; q + 4 <= p + 46 + n + x;) {
      const id = dir.getUint16(q, true), len = dir.getUint16(q + 2, true); let r = q + 4;
      if (id === 1) { if (raw === 0xffffffff) { raw = Number(dir.getBigUint64(r, true)); r += 8; } if (comp === 0xffffffff) { comp = Number(dir.getBigUint64(r, true)); r += 8; } if (at === 0xffffffff) at = Number(dir.getBigUint64(r, true)); }
      q += 4 + len;
    }
    p += 46 + n + x + c;
    if (path.endsWith('/') || /(^|\/)(__MACOSX|\.DS_Store|Thumbs\.db)/i.test(path)) continue;
    out.push({
      path, size: raw, method, offset: at, packed: comp,
      /* DOS time: local wall clock, two-second steps */
      clock: [1980 + (date >> 9), (date >> 5) & 15, date & 31, time >> 11, (time >> 5) & 63, (time & 31) * 2],
      blob: () => extract(blob, at, comp, method),
    });
  }
  return out;
}

async function extract(blob, at, packed, method) {
  const h = await view(blob, at, at + 30);
  if (h.getUint32(0, true) !== 0x04034b50) throw new Error('Damaged archive entry.');
  const a = at + 30 + h.getUint16(26, true) + h.getUint16(28, true), body = blob.slice(a, a + packed);
  if (method === 0) return body;
  if (method !== 8) throw new Error('Unsupported compression method ' + method + '.');
  return new Response(body.stream().pipeThrough(new DecompressionStream('deflate-raw'))).blob();
}

/* ——— writing: stored entries only, enough to hand over a finished site ——— */
const CRC = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
function crc32(u8) { let c = 0xffffffff; for (let i = 0; i < u8.length; i++) c = CRC[(c ^ u8[i]) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; }
/* files: [{ path, data: Blob|string|Uint8Array, clock? }] */
export async function writeZip(files) {
  const enc = new TextEncoder(), parts = [], dir = []; let at = 0;
  for (const f of files) {
    const u8 = typeof f.data === 'string' ? enc.encode(f.data) : f.data instanceof Uint8Array ? f.data : new Uint8Array(await f.data.arrayBuffer());
    const n = enc.encode(f.path), crc = crc32(u8), [Y, M, D, h, m, s] = f.clock || [1980, 1, 1, 0, 0, 0];
    const time = (h << 11) | (m << 5) | (s >> 1), date = ((Y - 1980) << 9) | (M << 5) | D;
    const L = new DataView(new ArrayBuffer(30));
    [[0, 0x04034b50, 4], [4, 20, 2], [6, 0x800, 2], [8, 0, 2], [10, time, 2], [12, date, 2], [14, crc, 4], [18, u8.length, 4], [22, u8.length, 4], [26, n.length, 2], [28, 0, 2]].forEach(([o, v, b]) => b === 4 ? L.setUint32(o, v, true) : L.setUint16(o, v, true));
    parts.push(L.buffer, n, f.data instanceof Blob ? f.data : u8); // a Blob stays on disk: a large album does not fill the memory
    const C = new DataView(new ArrayBuffer(46));
    [[0, 0x02014b50, 4], [4, 20, 2], [6, 20, 2], [8, 0x800, 2], [10, 0, 2], [12, time, 2], [14, date, 2], [16, crc, 4], [20, u8.length, 4], [24, u8.length, 4], [28, n.length, 2], [42, at, 4]].forEach(([o, v, b]) => b === 4 ? C.setUint32(o, v, true) : C.setUint16(o, v, true));
    dir.push(C.buffer, n); at += 30 + n.length + u8.length;
  }
  if (at > 0xffffffff || files.length > 0xffff) throw new Error('The archive is too large for this exporter. Use the command line instead.');
  const size = dir.reduce((s, b) => s + (b.byteLength ?? b.length), 0), E = new DataView(new ArrayBuffer(22));
  [[0, 0x06054b50, 4], [8, files.length, 2], [10, files.length, 2], [12, size, 4], [16, at, 4]].forEach(([o, v, b]) => b === 4 ? E.setUint32(o, v, true) : E.setUint16(o, v, true));
  return new Blob([...parts, ...dir, E.buffer], { type: 'application/zip' });
}
