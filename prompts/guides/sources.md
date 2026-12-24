# Sources: what to ask, where, and how

Check each service's current terms before heavy use. None of those below needed a key when this was written.

## Identify first

Enrich a place by its identifier, not by its name: INSEE code for French communes (Wikidata property P374), GeoNames id elsewhere (P1566). A name search returns the wrong Saint-Martin.

| Need | Source | Notes |
|---|---|---|
| French communes, current and merged | `geo.api.gouv.fr` (`communes`, `communes_associees_deleguees`) | one request for the whole country, then work offline |
| French hamlets and streets | `data.geopf.fr/geocodage` with `citycode` | accept only a hit inside the commune |
| Places in the world | `geocoding-api.open-meteo.com` (GeoNames) | search the town alone, then score with region and country |
| Last resort | `nominatim.openstreetmap.org` | one request per second at most, cache everything |
| Town facts, arms, picture | Wikidata SPARQL | batches of about 80 identifiers |
| Introduction of an article | `xx.wikipedia.org/w/api.php`, `prop=extracts` | 20 titles at a time; reader's language, then the country's |
| Pictures | Wikimedia Commons `Special:FilePath/…?width=` | fetch author and licence with `extmetadata` and show them |
| People born in a town | Wikidata P19, dead, enough sitelinks | present them as neighbours, not relatives |
| Ancestors with an entry | Wikidata by exact birth **and** death dates | compare the names locally |

## Maps

| Layer | Source |
|---|---|
| Relief | Terrain Tiles, Terrarium encoding, AWS open data. Height = R × 256 + G + B / 256 − 32768 |
| Water, rivers, labels | OpenFreeMap vector tiles (OpenMapTiles schema, OpenStreetMap data) |
| Borders of the time | OpenHistoricalMap vector tiles, filtered by start and end date. Coverage is uneven: a gap is not a statement |
| France in the 18th century | Cassini map, IGN Géoplateforme WMTS |
| Today's streets | `tile.openstreetmap.org`, for modest use, with attribution and a referrer |

A scanned city plan can be laid over the map if its library allows it. Align it on the printed grid or on surviving streets, publish the error, and keep the credit.

## Weather on a birthday

Three levels of proof, never mixed, always named on screen:

1. **Measured**: Météo-France daily files by department (before 1950), GHCN-Daily from NOAA elsewhere. Accept a station within about 50 km and print the distance.
2. **Recomputed**: ERA5 reanalysis through Open-Meteo, from 1940.
3. **Season only**: Luterbacher et al. 2004 and Xoplaki et al. 2005, Europe, 1500 to 2002. Show the difference from the 20th-century average, not a temperature of the day.

## Archives worth opening by hand

Department and county archives, national military databases, Red Cross prisoner files 1914–1918, cemetery registers, census by address, digitised newspapers and directories. They hold the best stories and rarely have an open interface.

- Do not send your ancestors' names in bulk to a search engine. Download open databases and compare at home when you can.
- Keep the reference number and a permanent link.
- Readable online does not mean free to republish.
- A modern address point does not identify an old building: numbers change.

## Manners

- Cache every answer. A second run should ask nothing.
- Identify the program in the User-Agent, without anyone's email or name.
- Respect `429` and `Retry-After`. Slow down, do not add parallel requests.
- Every external step may fail without breaking the atlas. Say which source did not answer.
