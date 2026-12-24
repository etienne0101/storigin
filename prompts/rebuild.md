# Prompt: build the atlas from nothing

Copy everything below the line into your coding agent, in an empty folder. Attach the five files of `prompts/guides/`, or give it this repository to read. If you only want to change this atlas, it is quicker to start from the repository.

---

Build an illustrated family atlas from a genealogy export. It is a static website, made entirely in the reader's browser or by a local command. No server, no account, no tracking. Follow the guides (method, sources, pitfalls, design, privacy): they settle what this prompt leaves open.

**What I will give it:** a GEDCOM file, and optionally zips or folders of pictures, from Geneanet or any other program. One drop must be enough.

**Suggested tools:** Svelte 5, Vite, MapLibre GL, d3-shape, one single HTML file as output. Core logic in plain JavaScript modules, shared by the browser and the command line.

## Build in this order. Each stage runs and is checked before the next.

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

## Done means

- The invented export becomes an atlas in one drop, and the exported zip opens from the disk by double-click.
- Tests cover: no living person in any output, no name in any outgoing request, both sides of the family, a tree of five people and one of ten thousand.
- Every view has been looked at on a phone and on a laptop, in every language.
- Each source is credited on a Sources page.

Tell me at each stage what works, what you could not check, and what you would do next.
