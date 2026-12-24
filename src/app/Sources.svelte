<script>
  import { S } from './state.svelte.js';
  import { atlas } from './model.svelte.js';
  import { t } from '../i18n/index.svelte.js';
  import { fade } from 'svelte/transition';
  const A = atlas();
  const L = [
    [t('Places'), 'French communes: geo.api.gouv.fr (Etalab open licence). World: Open-Meteo geocoding (GeoNames, CC BY 4.0), Nominatim (© OpenStreetMap contributors, ODbL). Hamlets: Géoplateforme IGN.'],
    [t('Engraved map'), 'Drawn in your browser from Terrain Tiles (Mapzen, AWS open data; SRTM, ETOPO1, EU-DEM and others) and OpenFreeMap / OpenMapTiles (© OpenStreetMap contributors).'],
    [t('Old map'), 'Cassini map, 18th century: BnF, IGN, Géoplateforme.'],
    [t('Borders of the time'), 'OpenHistoricalMap contributors, CC0. Coverage is uneven: a missing border is a gap in the source, not a statement.'],
    [t('Weather of the day'), 'Météo-France daily data, open licence 2.0; GHCN-Daily, NOAA NCEI; ERA5 (Copernicus, ECMWF) through Open-Meteo, CC BY 4.0.'],
    [t('Weather of the season'), 'Luterbacher et al. 2004, Xoplaki et al. 2005, NOAA World Data Service for Paleoclimatology.'],
    [t('Encyclopaedia and portraits'), 'Wikidata (CC0), Wikipedia (CC BY-SA 4.0), Wikimedia Commons (credit under each picture).'],
    [t('Type'), 'Spectral (Production Type) and Alegreya Sans (Juan Pablo del Peral), SIL Open Font Licence.'],
  ];
</script>
<div class="src scroll" role="dialog" aria-label={t('Sources')} transition:fade={{ duration: 180 }}>
  <button class="x" onclick={() => S.sources = false} aria-label={t('Close')}><svg width="26" height="26" viewBox="0 0 24 24" aria-hidden="true"><path d="m5 5 14 14M19 5 5 19" stroke="currentColor" stroke-width="1.4" fill="none"/></svg></button>
  <h2>{t('Sources')}</h2>
  <p>{t('The people come from one family tree: {n} published here, {m} living people left out.', { n: A.raw.counts?.published ?? 0, m: A.raw.counts?.living ?? 0 })} {t('A solid line or bubble means that a record gives the date; a dotted or hollow one means an estimate.')}</p>
  <p>{t('Nothing is said about living people. Civil records are shown only {n} years after a death.', { n: A.raw.settings?.documentYears ?? 25 })}</p>
  <dl>{#each L as [k, x]}<dt>{k}</dt><dd lang="en">{x}</dd>{/each}</dl>
  <p><a class="link" href="https://github.com/etienne0101/storigin" target="_blank" rel="noopener noreferrer">Storigin</a>, {t('free software, Apache 2.0 licence. Atlas made on {d}.', { d: A.raw.made })}</p>
</div>
<style>.src{position:fixed;inset:0;z-index:21;background:var(--paper);padding:clamp(40px,8vh,90px) clamp(24px,10vw,180px)}h2{font-size:44px;font-weight:300;margin-bottom:20px}p{max-width:68ch;margin-bottom:.8em}dl{max-width:900px;margin:26px 0;display:grid;grid-template-columns:240px 1fr}dt,dd{margin:0;padding:11px 0;border-top:1px solid var(--hair)}dt{color:var(--pale)}.x{position:absolute;right:18px;top:12px;width:48px;height:48px;display:grid;place-items:center}@media(max-width:760px){dl{grid-template-columns:1fr}dd{border:0;padding-top:0}}</style>
