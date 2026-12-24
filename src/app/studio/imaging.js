/* Two sizes of each image, made by the browser itself.  Re-encoding also drops EXIF: no GPS position, no camera, no author. */
const shrink = async (im, max, q) => { const k = Math.min(1, max / Math.max(im.width, im.height)), w = Math.max(1, Math.round(im.width * k)), h = Math.max(1, Math.round(im.height * k)), c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); g.imageSmoothingQuality = 'high'; g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); g.drawImage(im, 0, 0, w, h); const as = t => new Promise(r => c.toBlob(r, t, q)); let b = await as('image/webp'); if (b?.type !== 'image/webp') b = await as('image/jpeg'); c.width = 0; return { b, w, h }; };
export const imaging = { lanes: 3, async process(blob, path) {
  if (/\.pdf$/i.test(path)) return { ext: 'pdf', large: new Blob([blob], { type: 'application/pdf' }) };
  const im = await createImageBitmap(blob, { imageOrientation: 'from-image' }); try { const L = await shrink(im, 1800, .8), s = await shrink(im, 420, .74); return { ext: L.b.type === 'image/webp' ? 'webp' : 'jpg', w: L.w, h: L.h, large: L.b, small: s.b }; } finally { im.close(); }
} };
