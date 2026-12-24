# Pitfalls, each one met for real

## Reading exports

- **GEDCOM encodings lie.** A file may say ANSI and be UTF-8, or the reverse. Try UTF-8 strictly, then fall back. Handle UTF-16, ANSEL, the byte order mark and all three line endings.
- **Long notes** are split with `CONC` and `CONT`. Some programs cut a word in two, others drop the space.
- **Married names** may come first. Use the birth name.
- **Place labels** differ by program: `[Hamlet] - Town, 12345, County, Region, Country`, `Town, County, State, USA`, or only `Town`. Honour `PLAC.FORM` when present.
- **"Georgia"** is more often a state than a country. Historic counties and merged communes are not errors.
- **No export says who the root is.** Guess (most ancestors, first in file), then let the user change it.
- **Several trees in one zip:** use the largest and say so.
- **Zip files** use old filename encodings, Zip64, and data descriptors with sizes of zero. Read the central directory.

## Geneanet

- Pictures come in separate zips, loose, with no link to the people.
- The `?t=` stamp in the GEDCOM's picture address equals the file's clock in the zip, once the clock is read as Paris time, daylight saving included. Allow a few seconds; if several files share a second, let the file name decide.
- Archives are numbered. A missing number means a missing download: warn.
- People's numbers may change from one export to the next.

## Privacy

- Notes about the dead name their living grandchildren. Hiding the living person's card is not enough.
- A file name can name someone living. So can a caption, a source, or a spouse's marriage line.
- If you drop a living parent entirely, the whole branch above becomes unreachable. Keep a nameless link.
- A family's title may be a living person's surname. Take the name of the nearest published ancestor.
- Photographs carry GPS positions and dates in their EXIF. Re-encode them.
- Git remembers. A personal file committed once stays in the history after you delete it.

## Time

- `new Date('1850')` and time zones shift days. Handle dates as year, month, day.
- Years below 100, Republican years, dual years (`1699/00`) and "between" ranges all occur.
- Compare ages with precise dates only. "About 1700" minus "about 1650" is not an age.

## The map

- Many ancestors share one point. Group by town and show a count; never jitter points at random.
- Relief tiles engraved one by one show seams. Compute each with a margin and anchor every pattern to world coordinates.
- Do the engraving in a worker, or the page freezes.
- A *module* worker does not start from a page opened as a file on disk. Use a classic worker.
- Old borders move: filter by the ruler's year, and accept that some regions are empty.

## The outside world

- Long SPARQL queries fail with a `503` that looks like an outage. Keep batches small (about 45 date pairs).
- Shared networks get `429` from Wikipedia. The page must read well without its answer.
- A remote picture can be refused. Replace it with an initial, not a broken icon.
- Retrying a silent server five times on each of a hundred requests blocks the page for minutes. Give up on the host.

## Speed

- Anything rebuilt for each note (a list of all living names, for example) is quadratic. Ten thousand people will show it, two hundred will not. Test with a large invented tree.
- Keep zip entries as references and read them one by one. Two gigabytes of scans do not fit in memory.

## Interface

- A panel that covers the map hides the place it talks about. Move the map's centre.
- A page break can leave a hole before a picture. Shrink the picture or let the next paragraph go first.
- Text cut by "…" in a family tree is a name lost. Shorten the first names, never the surname.
- Check both sides of the family. The second one always has the bug.
