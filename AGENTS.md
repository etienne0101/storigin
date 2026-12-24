# Working on Storigin

Storigin turns a genealogy export into an illustrated static atlas, in the browser (`npm start`) or from a terminal (`npm run atlas`). Read this before changing anything.

## Never

- **Never commit anything about a real family**: exports, pictures, finished atlases, corrections, names in tests, comments or commit messages. Examples use the invented family.
- **Never open the files in `sources/`, `out/` or `.cache/net.json`** unless the user asks: they are private, and reading them sends them to your provider. `.cache/report.json` says what the last import did, and may contain names of places and files.
- **Never send a person's name to an outside service.** Places, coordinates and bare dates only.
- **Never let a living person through.** `src/core/privacy.js` decides; a change there needs a test.
- **Never invent a fact.** Estimates are drawn dotted or hollow and are never printed as dates.

## Commands

| Command | What it does |
|---|---|
| `npm start` | development page |
| `npm test` | unit tests, under a second |
| `npm run build && npm run test:browser` | the whole path in a real browser, outside services simulated |
| `npm run atlas` | builds `out/` from `sources/` |
| `npm run demo` | regenerates the invented family |
| `npm run prompts` | regenerates `prompts/all-in-one.md` |
| `npm run check:privacy` | looks for private data in what Git would publish |

Run `npm test` after any change, the browser test after a change to the interface, and the privacy check before a commit. Look at your work in the browser too, on a phone width and on both sides of the family.

## Where things are

- `src/core/`: everything before the screen. Plain JavaScript, no DOM, works in Node and in the browser. `pipeline.js` tells the story: open, build, enrich.
- `src/app/`: the interface, in Svelte 5 (runes). `state.svelte.js` holds the view and the address bar. `model.svelte.js` answers questions about the atlas.
- `src/app/map/`, `views/`, `panel/`, `book/`: the map, the pages, the cards, the booklets.
- `src/app/studio/`: import, corrections, export. `src/app/assistant/`: the AI providers and their tools.
- `src/i18n/fr.js`: French. English is the key itself.
- `scripts/`: command line, demo, checks. `public/climate/`: prepared climate tables.

[docs/DATA-MODEL.md](docs/DATA-MODEL.md) describes the atlas object and the corrections. [docs/CUSTOMISE.md](docs/CUSTOMISE.md) says where to change what.

## Habits of this code

- Few dependencies. Ask before adding one.
- The build is one HTML file that must open from a disk: no module worker, no request to a relative path in the exported site.
- Every outside step may fail without breaking the atlas.
- Every sentence shown goes through `t('…')` and has its French, or a test fails.
- Colours come from `model.svelte.js`; the look follows [prompts/guides/design.md](prompts/guides/design.md).
- Comments say why, in one line.

## Guides

Read the one that matches the task: [method](prompts/guides/method.md), [sources](prompts/guides/sources.md), [pitfalls](prompts/guides/pitfalls.md), [design](prompts/guides/design.md), [privacy](prompts/guides/privacy.md).

When you finish, say what you verified and what you could not.
