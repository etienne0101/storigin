/* The borders of the year shown, live from OpenHistoricalMap, laid like a watercolour edge on the engraving. */
const URL_ = 'https://vtiles.openhistoricalmap.org/maps/osm/{z}/{x}/{y}.pbf';
const slope = (...v) => ['interpolate', ['linear'], ['zoom'], ...v];
const LAYERS = [
  ['wash', { 'line-color': '#B08A4E', 'line-width': slope(3, 3, 5.5, 7, 7, 13, 9, 22), 'line-blur': slope(3, 2, 5.5, 5, 7, 9, 9, 15) }, .3],
  ['edge', { 'line-color': '#8A5A3C', 'line-width': slope(3, 1, 5.5, 2.2, 7, 4, 9, 5.5), 'line-blur': 1 }, .34],
  ['line', { 'line-color': '#4A3B2A', 'line-width': slope(3, .55, 5.5, .85, 7, 1.25, 9, 1.7), 'line-dasharray': [4, 1.6, .6, 1.6] }, .85],
];
const when = y => ['all', ['==', ['get', 'admin_level'], 2], ['<=', ['coalesce', ['get', 'start_decdate'], -9999], y + .5], ['>', ['coalesce', ['get', 'end_decdate'], 9999], y + .5]];
export function addBorders(map) {
  let year = null, on = null, soft = null;
  map.addSource('history', { type: 'vector', tiles: [URL_], minzoom: 0, maxzoom: 10 });
  for (const [n, paint, a] of LAYERS) map.addLayer({ id: 'b-' + n, type: 'line', source: 'history', 'source-layer': 'land_ohm_lines', filter: when(1800), layout: { visibility: 'none', 'line-join': 'round', 'line-cap': n === 'line' ? 'butt' : 'round' }, paint: { ...paint, 'line-opacity': a, 'line-opacity-transition': { duration: 500 } } }, 'names');
  map.addLayer({ id: 'b-names', type: 'circle', source: 'history', 'source-layer': 'land_ohm_centroids', filter: when(1800), layout: { visibility: 'none' }, paint: { 'circle-radius': 0, 'circle-opacity': 0 } });
  const all = [...LAYERS.map(l => 'b-' + l[0]), 'b-names'];
  return {
    show(y, visible, force = 1) {
      y = Math.floor(y); if (visible !== on) { on = visible; for (const l of all) map.setLayoutProperty(l, 'visibility', on ? 'visible' : 'none'); }
      if (on && y !== year) { year = y; for (const l of all) map.setFilter(l, when(y)); }
      if (force !== soft) { soft = force; for (const [n, , a] of LAYERS) map.setPaintProperty('b-' + n, 'line-opacity', a * force); }
    },
    states(lang) { if (!on || year == null) return []; const seen = new Map(); for (const f of map.querySourceFeatures('history', { sourceLayer: 'land_ohm_centroids', filter: when(year) })) { const p = f.properties; if (!seen.has(p.osm_id)) seen.set(p.osm_id, { name: p['name_' + lang] || p.name, lon: f.geometry.coordinates[0], lat: f.geometry.coordinates[1], area: +p.area || 0 }); } return [...seen.values()].sort((a, b) => b.area - a.area); },
  };
}
