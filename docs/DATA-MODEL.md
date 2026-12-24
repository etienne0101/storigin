# Data model

`src/core/pipeline.js` turns an export into one plain JSON object. The exported site holds it in `atlas/data.js`, as `window.STORIGIN = {…}`. A field that is empty is absent.

```
{ version, made, program,            format number, date of the build, program that wrote the export
  root, rootName,                    id of the person at the foot of the tree; first name, only if it may be shown
  sides: { A, B },                   { person, name }: the father's and the mother's side, null if nobody can be shown
  people: [], places: [], media: [],
  alias: { sosa: sosa },             an ancestor met twice keeps the smallest number
  info, notables, matches, weather, climate,     what the outside world adds
  stories: [],                       your own events
  counts, settings }
```

## Dates

`{ q, a, b? }`. `q` is the qualifier: empty for an exact date, or `about`, `before`, `after`, `between`… `a` is `[year, month, day]`, with 0 for what is not known. `b` ends a range.

## People

| Field | Content |
|---|---|
| `id`, `sex` | the export's own number; `M` or `F` |
| `living` | true: only links are kept, no name |
| `sosa`, `also` | ancestor number, and the others if met several times |
| `sides` | `A`, `B` or `AB` |
| `given`, `surname`, `nick`, `variants`, `suffix`, `title` | names, as they should be shown |
| `birth`, `death`, `burial` | `{ date, place, hamlet, kind, note, sources, label, cause }`; `kind` says if a baptism or burial stands in; `label` is a place that was not found |
| `unions` | `{ with, name, date, place, kind, children, count, note, sources, ended, family }`, or `{ hidden: true }` if the spouse is living |
| `father`, `mother`, `children` | ids; children are the published ones |
| `rel` | for non-ancestors: `[kind, id, depth]`, how they connect to someone closer to the root |
| `life` | `[start, end, sure]` in decimal years. **Estimated** when `sure` is 0: for drawing only |
| `trail` | `[[year, place], …]`, only where a record puts them |
| `age` | at death, only from precise dates |
| `occupation`, `trades` | the words of the tree, and the trade families recognised |
| `events`, `notes`, `sources`, `bio` | the rest; `bio` is a text you wrote |
| `media` | positions in `media` |

## Places

`{ name, town, lat, lon, country, region, code, geonames, hamlet, unsure, label }`. `town` groups the hamlets of one town: INSEE code, or `g` and the GeoNames id, or rounded coordinates. `unsure` marks a guess.

## Media

`{ id, title, kind, year, people, by, note, main, file, pages }`. `by` is the evidence that tied it: `user`, `time`, `path` or `name`. Each page is `{ id, w, h, ext, bare }`; its files are `media/<id>.<ext>` and `media/<id>-s.<ext>` for the small one, unless `bare`.

## From outside

- `info[town]`: `{ q, wiki, image, credit, arms, text, lang }`
- `notables[]`: `{ q, name, about, born, died, fame, image, credit, town }`
- `matches[person]`: `{ q, name, about, image, credit, url }`
- `weather[person]`: `kind` is `station`, `model` or `season`; then `min`, `max`, `rain`, `snow`, `station`, `km`, `from`, and `season` with `anomaly`, the difference from the 20th-century mean
- `climate.A`, `climate.B`: winters and summers since 1500

## Corrections

A list, kept beside the export and applied on each import. `edits.json` is read by the Workshop and by `npm run atlas -- --edits edits.json`.

```json
[
  { "op": "place", "label": "Le Moulin, Lisieux", "name": "Lisieux", "lat": 49.146, "lon": 0.226, "country": "FR" },
  { "op": "person", "id": "I12", "set": { "occupation": "Baker", "birth": { "date": "ABT 1802", "place": "Whitby" }, "bio": "…" } },
  { "op": "event", "id": "I12", "event": { "type": "census", "date": "1851", "place": "Whitby", "text": "…" } },
  { "op": "media", "file": "scans/IMG_0042.png", "people": ["I12"], "title": "The shop", "kind": "photo", "year": 1890, "hidden": false },
  { "op": "story", "title": "…", "years": [1862, 1863], "text": "…", "places": ["Honfleur"] }
]
```

Dates are written in GEDCOM words. Corrections made in the interface also carry a `key`, a fingerprint of the person, because exports renumber people. Add it with care, or check the ids after each new export.
