import { addProtocol, setWorkerUrl } from 'maplibre-gl';
import worker from 'maplibre-gl/dist/maplibre-gl-worker.mjs?raw';
import Engraver from './engrave.worker.js?worker&inline';
/* one single file, even from a memory stick: the map's own worker travels inside the page */
setWorkerUrl(URL.createObjectURL(new Blob([worker], { type: 'text/javascript' })));

let pool = null; const waiting = new Map(), queue = []; let seq = 0;
function start() { pool = Array.from({ length: Math.max(1, Math.min(4, (navigator.hardwareConcurrency || 4) - 1)) }, () => { const w = new Engraver(); w.load = 0; w.onmessage = ({ data }) => { w.load--; const p = waiting.get(data.id); waiting.delete(data.id); next(); if (!p) return data.bitmap?.close(); data.error ? p.no(Error(data.error)) : p.ok(data.bitmap); }; return w; }); }
function next() { while (queue.length) { const w = pool.reduce((a, b) => a.load <= b.load ? a : b); if (w.load > 0) return; const q = queue.pop(); if (!waiting.has(q.id)) continue; w.load++; w.postMessage(q); } }
export function engrave(z, x, y, signal) { if (!pool) start(); const id = ++seq; return new Promise((ok, no) => { waiting.set(id, { ok, no }); queue.push({ id, z, x, y }); signal?.addEventListener('abort', () => { if (waiting.delete(id)) no(new DOMException('aborted', 'AbortError')); }); next(); }); }
addProtocol('engrave', async ({ url }, c) => { const [z, x, y] = url.slice(10).split('/').map(Number); return { data: await engrave(z, x, y, c.signal) }; });

export const Z_PLAN = 8;
export const OFM = 'https://tiles.openfreemap.org/planet';
const IGN = (l, s, f) => `https://data.geopf.fr/wmts?SERVICE=WMTS&REQUEST=GetTile&VERSION=1.0.0&LAYER=${l}&STYLE=${s}&TILEMATRIXSET=PM&TILEMATRIX={z}&TILEROW={y}&TILECOL={x}&FORMAT=image/${f}`;
export const style = () => ({
  version: 8,
  sources: {
    engraving: { type: 'raster', tiles: ['engrave://{z}/{x}/{y}'], tileSize: 512, minzoom: 1, maxzoom: 12 },
    names: { type: 'vector', url: OFM },
    modern: { type: 'raster', tiles: ['https://tile.openstreetmap.org/{z}/{x}/{y}.png'], tileSize: 256, minzoom: 8, maxzoom: 19 },
    cassini: { type: 'raster', tiles: [IGN('BNF-IGNF_GEOGRAPHICALGRIDSYSTEMS.CASSINI', 'normal', 'png')], tileSize: 256, minzoom: 7, maxzoom: 14, bounds: [-5.3, 41.3, 9.7, 51.2] },
  },
  layers: [
    { id: 'paper', type: 'background', paint: { 'background-color': '#E8EAE1' } },
    { id: 'engraving', type: 'raster', source: 'engraving', paint: { 'raster-fade-duration': 500 } },
    { id: 'modern', type: 'raster', source: 'modern', minzoom: Z_PLAN, layout: { visibility: 'none' }, paint: { 'raster-saturation': -.6, 'raster-contrast': -.08 } },
    { id: 'cassini', type: 'raster', source: 'cassini', minzoom: Z_PLAN, layout: { visibility: 'none' }, paint: { 'raster-fade-duration': 600, 'raster-saturation': -.12, 'raster-brightness-min': .2, 'raster-contrast': -.08 } },
    /* invisible, only so that town names are loaded; they are written by hand on the canvas above */
    { id: 'names', type: 'circle', source: 'names', 'source-layer': 'place', filter: ['in', ['get', 'class'], ['literal', ['country', 'city', 'town', 'village']]], paint: { 'circle-radius': 0, 'circle-opacity': 0 } },
    { id: 'seas', type: 'circle', source: 'names', 'source-layer': 'water_name', paint: { 'circle-radius': 0, 'circle-opacity': 0 } },
  ],
});
