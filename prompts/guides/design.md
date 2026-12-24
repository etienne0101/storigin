# Design: an atlas, not a dashboard

The model is an old printed atlas: paper, ink, engraving, two colours. The family is the ornament.

## Colour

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

## Type

- **Spectral** for reading: 19 px, line height 1.5, old-style figures. Large titles in weight 300.
- **Alegreya Sans** 500 for map labels, axes and legends.
- Two families, no third. No capitals for emphasis, no letter-spaced labels.
- Lines of 60 to 70 characters.

## Layout

- No cards, no boxes, no shadows, no pills, no icons beside every word. White space and hairlines do the separating.
- Links are underlined words that say what they do. Few buttons.
- One idea per screen. The map keeps most of the room; the card opens beside it.
- The ruler of years stays at the bottom of the time-based views and drives them all.
- The navigation is a line of plain words.

## The map

- Tinted relief lit from the north-west, hachures down the slopes, ripples along the coasts, a double black-and-white frame.
- Full bubble: documented. Hollow: estimated. Number inside: people.
- Moves are thin arcs. The selected person's are thicker, and the rest fade.
- The borders of the year are a dashed bistre line that can be hidden.

## Charts

- Draw data, not decoration. Direct labels rather than a legend when possible.
- Every chart has a sentence above that says what it shows, and a table for those who cannot see it.
- Tooltips repeat; they never hold the only copy of a fact.

## Booklets

- A cloth-like patterned cover with a pasted label, then real pages that turn.
- Flow the text for the actual screen, with pages of equal height. No scrolling inside a page.
- The pictures of the family come before those of the encyclopaedia.

## Motion

- Movement explains: the years pass, a page turns, the map travels to a place. Nothing moves to attract attention.
- With `prefers-reduced-motion`, everything arrives in place.

## Words

- Address the reader simply. "Not known", "about 1720", "4 children known".
- No jargon on screen: "great-grandmother", not "Sosa 13".
- Say what happened when something fails, and what to do.

## Always check

- Phone at 390 px, laptop, large screen. Nothing wider than the screen.
- Keyboard: every control reachable, Escape closes, focus visible.
- Contrast of at least 4.5 for text.
- An empty state for each view: no picture, no occupation, one single side, a tree of five people.
- A hundred ancestors in one village, a surname of thirty letters.
