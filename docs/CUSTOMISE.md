# Customise

Most changes need no code: use the **Workshop** for the title, the root, the privacy settings, the places, the pictures and the texts. What follows is for the rest. After any change, run `npm test`.

| To change | Look in |
|---|---|
| The two colours of the family | `INK` in `src/app/model.svelte.js`, `--A` and `--B` in `src/app/styles.css` |
| Paper and ink | the top of `src/app/styles.css`, and `PAPER`, `BLACK` in `src/app/model.svelte.js` |
| Typefaces | the `@font-face` lines at the top of `src/app/styles.css` |
| Map backgrounds and labels | `src/app/map/style.js` |
| The look of the engraved relief | `src/app/map/engrave.worker.js` |
| General events of the timeline | `EVENTS` in `src/app/lib/history.js` |
| Recognised occupations | `src/core/trades.js` |
| Booklet texts and order | `src/app/book/compose.js` |
| Age at which someone counts as living | the Workshop, or `--living-years` |
| The assistant's rules | `SYSTEM` in `src/app/assistant/tools.js` |
| AI providers | `src/app/assistant/providers.js` |

## Add your own events

A local or family event is a correction, so it stays out of the code. Put this in a file, then load it from the Workshop (**Load a corrections file**), or use `npm run atlas -- --edits edits.json`.

```json
[
  { "op": "story", "title": "The new harbour opens", "years": [1862, 1863], "text": "Two hundred masons work on it for four years.", "places": ["Honfleur"] }
]
```

## Add a language

1. Copy `src/i18n/fr.js` to `src/i18n/xx.js` and translate the right-hand side. The English sentence on the left is the key.
2. Keep the blanks in braces. `{n|file|files}` chooses the word that agrees with `{n}`.
3. Add the language to `LANGS` in `src/i18n/index.svelte.js`, and check `num`, `list` and `ord` there.
4. Dates, relations and the sentences of a life have a grammar of their own: look for `locale()` in `src/app/`.
5. Run `npm test`. Read ten lives aloud, of men and of women.

## Teach it another export

Write three invented people the way the program writes them, add them to `tests/unit/`, then adapt `src/core/gedcom.js` (reading), `src/core/places.js` (place labels) or `src/core/media.js` (pictures).

## Add a source

Follow `src/core/enrich.js`: one function that takes the network and the atlas, sends identifiers rather than names, and returns a plain object. Call it from `enrich()` in `src/core/pipeline.js`, inside a `step`, so that its failure spoils nothing. Credit it in `src/app/Sources.svelte`.
