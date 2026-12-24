# Storigin, all in one

Paste this whole file, then say which of the two jobs you want: **improve my existing site** (part 1) or **build the atlas from nothing** (part 2). The guides that follow apply to both.

# Part 1. Improve my existing site

You are improving an existing genealogy website. Mine stays mine: keep its framework, its data and what already works. Use the Storigin guides (method, sources, pitfalls, design, privacy) as the reference for what good looks like, not as a design to paste over my site.

**First, look and report. Change nothing yet.**

1. Read the project: where the data comes from, how it is transformed, what is published, how it is deployed.
2. Run it, and open every view on a phone and on a laptop.
3. Check privacy before all else: can a living person's name, date, picture or place be found in the pages, the data files, the image names, the image metadata, or the Git history?
4. Compare the rest with the guides.
5. Give me a short list, most useful first: what is wrong or missing, what the reader would gain, how big the work is. Separate errors, privacy risks and ideas.

**Then work in small steps, in the order I choose.**

- Privacy first, whatever else is on the list.
- One change at a time, each one running and checked in the browser before the next.
- Keep my original files untouched. Corrections go in a separate file that survives the next import.
- Never invent a fact. Mark estimates as estimates, in the data and on screen.
- Never send a person's name to an outside service.
- When a source gives two possible answers, show me both.
- Ask before you delete anything, publish anything, or rewrite Git history.

**Ideas worth proposing, if my data allows them:** a ruler of years that drives every view; moves drawn only from records; borders of the time; the weather on the day of a birth, with its level of proof; documents tied to the people they concern; trades grouped into families; how far couples came from; a booklet for each life; famous people born in the same towns.

Say plainly at the end of each step what you verified, what you could not verify, and what is left.

# Part 2. Build the atlas from nothing

Build an illustrated family atlas from a genealogy export. It is a static website, made entirely in the reader's browser or by a local command. No server, no account, no tracking. Follow the guides (method, sources, pitfalls, design, privacy): they settle what this prompt leaves open.

**What I will give it:** a GEDCOM file, and optionally zips or folders of pictures, from Geneanet or any other program. One drop must be enough.

**Suggested tools:** Svelte 5, Vite, MapLibre GL, d3-shape, one single HTML file as output. Core logic in plain JavaScript modules, shared by the browser and the command line.

### Build in this order. Each stage runs and is checked before the next.

**1. An invented family.** Write a generator for a fictional tree: about 200 people, seven generations, two regions, two countries, gaps, approximate dates, living people, a cousin marriage, one impossible date, scans made of drawn paper. Everything is developed, tested and shown with it. My real tree never enters the repository.

**2. The core.** GEDCOM reader, zip reader, dates, living people, root and numbering, places, media matching, corrections. Output: one JSON object with people, places, media and links. Tests for each, especially the living.

**3. The outside world.** Geocoding, town articles and pictures with credits, weather in three levels of proof, Wikidata matches by dates, famous neighbours. Cached, slow and polite, each step free to fail.

**4. The frame.** A cover with one door per side of the family. A header of plain words. The ruler of years: drag, arrow keys, play. The address bar keeps the view, the side, the year and the person.

**5. The views.**
- **Map**: engraved relief, bubbles by town, moves of each life, borders of the year, old maps.
- **Lineage**: a fan chart where those alive in the chosen year are filled.
- **Lives**: one line per person, solid or dotted, with marriages.
- **Trades**: occupations grouped into about fifteen families, in several languages.
- **Figures**: ages at death, children, distance between spouses' birthplaces, months, places, winters and summers.
- **Notables**: Wikidata matches, then people born in the same towns.
- **Booklets**: pages that turn, for each life, place, side, plus an album.
- **Cards**: for a person, a place, an event. A viewer for documents. Search over everything.

**6. The workshop.** Progress of the import. Files tied to nobody, with guesses. Places not found, with a search. Impossible dates. Root, title, privacy settings. Corrections that can be undone, saved and loaded. Export of the finished site as a zip, without the workshop.

**7. The assistant.** A key for Claude, ChatGPT, Gemini or Mistral, sent only to that provider. Tools to read the atlas, look up a place, read an article, and *propose* corrections. The reader accepts each one. The model never writes directly and never sees a living person.

**8. Languages.** Every sentence goes through one function. A test fails when a translation is missing.

### Done means

- The invented export becomes an atlas in one drop, and the exported zip opens from the disk by double-click.
- Tests cover: no living person in any output, no name in any outgoing request, both sides of the family, a tree of five people and one of ten thousand.
- Every view has been looked at on a phone and on a laptop, in every language.
- Each source is credited on a Sources page.

Tell me at each stage what works, what you could not check, and what you would do next.

# The guides

## Method: facts, estimates, stories

### The rule above the others

A family atlas is read by people who will believe it. Every sentence, line and dot must say how it is known.

| What the reader sees | What it means |
|---|---|
| Solid line, full bubble, plain date | a record gives it |
| Dotted line, hollow bubble, "about" | estimated from the family around |
| Nothing, or "not known" | nobody knows; say so rather than fill the hole |

Never invent a date, a parent, an occupation, a place or an anecdote. A gap is information.

### Order of work

1. **Read the export as it is.** Keep the original untouched. Corrections live in a separate file and are applied on every import.
2. **Remove living people first**, before geocoding, drawing, exporting or calling an AI. See the privacy guide.
3. **Choose the root** and number the ancestors: 1 is the root, 2n the father, 2n+1 the mother. An ancestor met twice keeps the smallest number; remember the other numbers as aliases.
4. **Normalise dates** into a qualifier and a range: exact, about, before, after, between. Keep the precision (year, month, day). Convert Republican and Julian dates and keep the original wording in a note.
5. **Locate places**, best identifier first: coordinates in the file, then an official code, then name with region and country, then a cautious search. Mark what is unsure.
6. **Estimate lives** that lack dates, only to place them on a time axis. Birth: first marriage minus 27 years for a man, 24 for a woman; otherwise first child minus 32 or 28; otherwise parents plus 30. Never print an estimate as a date.
7. **Tie media to people**, strongest evidence first: what the user said, then a timestamp or identifier shared by the archive and the tree, then a path, then the file name above a threshold. Everything else waits for a human.
8. **Enrich** with places and days, never with names. See the sources guide.
9. **Check**: impossible dates, duplicates, leaks. Then read twenty people at random, from both sides.

### Identity

- A same name is not the same person. Villages reuse a dozen names for centuries.
- Two independent elements besides the name (dates, places, spouse, parents) are the minimum to suggest a link, and even then it is a hypothesis.
- Two exact dates that disagree forbid a merge.
- Exports renumber people. Recognise someone by a fingerprint (names, dates, parents, spouses), not by the file's number.

### Linking to a famous person

Give every link a level and show the reason: *certain* (in the tree, with records), *consistent* (other trees or a biography agree), *likely* (one tree, no record seen), *to check* (something does not fit). Keep a list of rejected links and why, or they will come back.

### Trajectories

- Draw someone at a place only on the year a record puts them there: birth, marriage, a child's birth, census, death.
- The line between two places is not a route. Do not suggest they walked it.
- A place of burial, a monument and a home are different facts.

### Figures that do not lie

- The median age at death in a tree is not the life expectancy of the time. Direct ancestors all lived long enough to have children, and dead infants are often missing. Write it next to the chart.
- Hide a median drawn from fewer than five people.
- Give the count behind each percentage.
- When two periods give the same number, say it is stable. Do not make a story of it.

### Writing a life

- Start from the records, in order: born, worked, married, moved, lost, died.
- Context explains, it does not decorate. "The harvest failed that year" is allowed if it failed there. "She must have been afraid" is not.
- Separate the two families. A text about one region must not appear in the booklet of the other.
- Name the source in the text or next to it. Quote family memoirs as memoirs.
- Plain words, short sentences, no lyricism.

## Sources: what to ask, where, and how

Check each service's current terms before heavy use. None of those below needed a key when this was written.

### Identify first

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

### Maps

| Layer | Source |
|---|---|
| Relief | Terrain Tiles, Terrarium encoding, AWS open data. Height = R × 256 + G + B / 256 − 32768 |
| Water, rivers, labels | OpenFreeMap vector tiles (OpenMapTiles schema, OpenStreetMap data) |
| Borders of the time | OpenHistoricalMap vector tiles, filtered by start and end date. Coverage is uneven: a gap is not a statement |
| France in the 18th century | Cassini map, IGN Géoplateforme WMTS |
| Today's streets | `tile.openstreetmap.org`, for modest use, with attribution and a referrer |

A scanned city plan can be laid over the map if its library allows it. Align it on the printed grid or on surviving streets, publish the error, and keep the credit.

### Weather on a birthday

Three levels of proof, never mixed, always named on screen:

1. **Measured**: Météo-France daily files by department (before 1950), GHCN-Daily from NOAA elsewhere. Accept a station within about 50 km and print the distance.
2. **Recomputed**: ERA5 reanalysis through Open-Meteo, from 1940.
3. **Season only**: Luterbacher et al. 2004 and Xoplaki et al. 2005, Europe, 1500 to 2002. Show the difference from the 20th-century average, not a temperature of the day.

### Archives worth opening by hand

Department and county archives, national military databases, Red Cross prisoner files 1914–1918, cemetery registers, census by address, digitised newspapers and directories. They hold the best stories and rarely have an open interface.

- Do not send your ancestors' names in bulk to a search engine. Download open databases and compare at home when you can.
- Keep the reference number and a permanent link.
- Readable online does not mean free to republish.
- A modern address point does not identify an old building: numbers change.

### Manners

- Cache every answer. A second run should ask nothing.
- Identify the program in the User-Agent, without anyone's email or name.
- Respect `429` and `Retry-After`. Slow down, do not add parallel requests.
- Every external step may fail without breaking the atlas. Say which source did not answer.

## Pitfalls, each one met for real

### Reading exports

- **GEDCOM encodings lie.** A file may say ANSI and be UTF-8, or the reverse. Try UTF-8 strictly, then fall back. Handle UTF-16, ANSEL, the byte order mark and all three line endings.
- **Long notes** are split with `CONC` and `CONT`. Some programs cut a word in two, others drop the space.
- **Married names** may come first. Use the birth name.
- **Place labels** differ by program: `[Hamlet] - Town, 12345, County, Region, Country`, `Town, County, State, USA`, or only `Town`. Honour `PLAC.FORM` when present.
- **"Georgia"** is more often a state than a country. Historic counties and merged communes are not errors.
- **No export says who the root is.** Guess (most ancestors, first in file), then let the user change it.
- **Several trees in one zip:** use the largest and say so.
- **Zip files** use old filename encodings, Zip64, and data descriptors with sizes of zero. Read the central directory.

### Geneanet

- Pictures come in separate zips, loose, with no link to the people.
- The `?t=` stamp in the GEDCOM's picture address equals the file's clock in the zip, once the clock is read as Paris time, daylight saving included. Allow a few seconds; if several files share a second, let the file name decide.
- Archives are numbered. A missing number means a missing download: warn.
- People's numbers may change from one export to the next.

### Privacy

- Notes about the dead name their living grandchildren. Hiding the living person's card is not enough.
- A file name can name someone living. So can a caption, a source, or a spouse's marriage line.
- If you drop a living parent entirely, the whole branch above becomes unreachable. Keep a nameless link.
- A family's title may be a living person's surname. Take the name of the nearest published ancestor.
- Photographs carry GPS positions and dates in their EXIF. Re-encode them.
- Git remembers. A personal file committed once stays in the history after you delete it.

### Time

- `new Date('1850')` and time zones shift days. Handle dates as year, month, day.
- Years below 100, Republican years, dual years (`1699/00`) and "between" ranges all occur.
- Compare ages with precise dates only. "About 1700" minus "about 1650" is not an age.

### The map

- Many ancestors share one point. Group by town and show a count; never jitter points at random.
- Relief tiles engraved one by one show seams. Compute each with a margin and anchor every pattern to world coordinates.
- Do the engraving in a worker, or the page freezes.
- A *module* worker does not start from a page opened as a file on disk. Use a classic worker.
- Old borders move: filter by the ruler's year, and accept that some regions are empty.

### The outside world

- Long SPARQL queries fail with a `503` that looks like an outage. Keep batches small (about 45 date pairs).
- Shared networks get `429` from Wikipedia. The page must read well without its answer.
- A remote picture can be refused. Replace it with an initial, not a broken icon.
- Retrying a silent server five times on each of a hundred requests blocks the page for minutes. Give up on the host.

### Speed

- Anything rebuilt for each note (a list of all living names, for example) is quadratic. Ten thousand people will show it, two hundred will not. Test with a large invented tree.
- Keep zip entries as references and read them one by one. Two gigabytes of scans do not fit in memory.

### Interface

- A panel that covers the map hides the place it talks about. Move the map's centre.
- A page break can leave a hole before a picture. Shrink the picture or let the next paragraph go first.
- Text cut by "…" in a family tree is a name lost. Shorten the first names, never the surname.
- Check both sides of the family. The second one always has the bug.

## Design: an atlas, not a dashboard

The model is an old printed atlas: paper, ink, engraving, two colours. The family is the ornament.

### Colour

| Role | Value |
|---|---|
| Paper | `#F6F1E6` |
| Ink | `#25221D` |
| Pale ink, secondary text | `#5F574B` |
| Hairline | `rgba(37,34,29,.22)` |
| First side, garnet | `#A63D2F` |
| Second side, blue | `#2B5A78` |
| Bistre, engraved details | `#7A6148` |
| Map ground | `#E8EAE1` |
| Around the open book, page | `#E3D9C4`, `#FBF7ED` |
| Behind enlarged documents | `#1F1C18` |

- One side of the family, one colour, everywhere: map, chart, links, booklets. Colour never means anything else.
- Density, garnet: `#DD9E7C #CC7554 #B9523B #9B3124 #761B12 #4F0D08`. Blue: `#8FB0C2 #6690AB #447493 #2B5A78 #0F405C #062A3F`.

### Type

- **Spectral** for reading: 19 px, line height 1.5, old-style figures. Large titles in weight 300.
- **Alegreya Sans** 500 for map labels, axes and legends.
- Two families, no third. No capitals for emphasis, no letter-spaced labels.
- Lines of 60 to 70 characters.

### Layout

- No cards, no boxes, no shadows, no pills, no icons beside every word. White space and hairlines do the separating.
- Links are underlined words that say what they do. Few buttons.
- One idea per screen. The map keeps most of the room; the card opens beside it.
- The ruler of years stays at the bottom of the time-based views and drives them all.
- The navigation is a line of plain words.

### The map

- Tinted relief lit from the north-west, hachures down the slopes, ripples along the coasts, a double black-and-white frame.
- Full bubble: documented. Hollow: estimated. Number inside: people.
- Moves are thin arcs. The selected person's are thicker, and the rest fade.
- The borders of the year are a dashed bistre line that can be hidden.

### Charts

- Draw data, not decoration. Direct labels rather than a legend when possible.
- Every chart has a sentence above that says what it shows, and a table for those who cannot see it.
- Tooltips repeat; they never hold the only copy of a fact.

### Booklets

- A cloth-like patterned cover with a pasted label, then real pages that turn.
- Flow the text for the actual screen, with pages of equal height. No scrolling inside a page.
- The pictures of the family come before those of the encyclopaedia.

### Motion

- Movement explains: the years pass, a page turns, the map travels to a place. Nothing moves to attract attention.
- With `prefers-reduced-motion`, everything arrives in place.

### Words

- Address the reader simply. "Not known", "about 1720", "4 children known".
- No jargon on screen: "great-grandmother", not "Sosa 13".
- Say what happened when something fails, and what to do.

### Always check

- Phone at 390 px, laptop, large screen. Nothing wider than the screen.
- Keyboard: every control reachable, Escape closes, focus visible.
- Contrast of at least 4.5 for text.
- An empty state for each view: no picture, no occupation, one single side, a tree of five people.
- A hundred ancestors in one village, a surname of thirty letters.

## Privacy: the living, and the recently dead

### Who counts as living

- A death, burial or probate record, even undated: dead.
- No such record and born less than 111 years ago: living.
- No date: estimate the birth from parents, spouses, children and marriages. Without a clue: living.
- Marked confidential in the tree: treated as living.

When in doubt, living. Hiding someone dead is a small loss; showing someone living is a harm.

### What happens to them

1. Remove them **before** anything is geocoded, drawn, written, exported or sent to an AI.
2. A living direct ancestor stays as a nameless link, so the people above remain reachable.
3. Their marriages, children's lists and counts give nothing away.
4. Search every remaining text (notes, sources, captions, file names) for their full names, in both orders and without accents, and remove them.
5. Search the finished output again, as an independent last lock.

The names of living direct ancestors can be shown if the user asks for it, after asking them.

### Documents

- Civil records and other documents: 25 years after the death of everyone they concern. Let the user choose a longer time.
- A picture that shows a living person is left out, whoever else is on it.
- Strip hidden data from images: position, date, camera.

These defaults are careful habits, not legal advice. Rules differ from one country to another.

### What may leave the computer

| Allowed | Never |
|---|---|
| place names, coordinates, place identifiers | names of people |
| bare dates, without context | family links, notes, documents |

An AI provider is an outside service too. The user must have chosen it, and it receives only the published atlas, without the living.

### Code repositories

- Never commit an export, a picture, a generated atlas, a corrections file or a key.
- Examples, tests, screenshots and commit messages use invented people.
- Before a first public push, look for personal words in the text, in images and in the **history**. If the history has any, start a new repository.
- Run `npm run check:privacy`. It also reads a private list of words from `.private-words`, which Git ignores: put your family's surnames and villages there.
