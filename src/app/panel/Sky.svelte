<script>
  /* a small sky in ink: solid, read by an instrument; dashed, computed afterwards; dotted, only the season is known */
  let { sky, kind, size = 34 } = $props();
  const RAYS = [0, 45, 90, 135, 180, 225, 270, 315].map(a => { const c = Math.cos(a * Math.PI / 180), s = Math.sin(a * Math.PI / 180); return `M${(17 + 9.2 * c).toFixed(1)} ${(17 + 9.2 * s).toFixed(1)}L${(17 + 13.4 * c).toFixed(1)} ${(17 + 13.4 * s).toFixed(1)}`; }).join(''), CLOUD = 'M9.5 20.5a5 5 0 0 1 .6-9.9 7 7 0 0 1 13.3-1.2 5.6 5.6 0 0 1 1.6 11.1z';
</script>
<svg width={size} height={size} viewBox="0 0 34 34" class={kind} aria-hidden="true">
  {#if sky === 'dry' || sky === 'hot'}<circle cx="17" cy="17" r="5.8"/><path d={RAYS}/>{:else if sky === 'cold'}<path d="M17 4v26M5.7 10.5l22.6 13M28.3 10.5L5.7 23.5M13.6 5.6L17 9l3.4-3.4M13.6 28.4L17 25l3.4 3.4"/>{:else if sky === 'snow'}<path d={CLOUD}/><path class="p" d="M11 25.2h.1M17 25.2h.1M23 25.2h.1M14 29.6h.1M20 29.6h.1"/>{:else if sky === 'rain'}<path d={CLOUD}/><path d="M12 24l-2 5.4M18 24l-2 5.4M24 24l-2 5.4"/>{:else}<circle cx="21.5" cy="11.5" r="4.6"/><path d="M8.6 26.5a4.4 4.4 0 0 1 .5-8.7 6.2 6.2 0 0 1 11.7-1 4.9 4.9 0 0 1 1.4 9.7z" fill="var(--paper)"/>{/if}
</svg>
<style>svg{flex:none;fill:none;stroke:var(--b);stroke-width:1.5;stroke-linecap:round;stroke-linejoin:round}.model{stroke-dasharray:3.2 2.6}.season{stroke-dasharray:.1 2.9;stroke-width:1.7}.p{stroke-width:2.6!important;stroke-dasharray:none}</style>
