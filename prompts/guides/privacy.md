# Privacy: the living, and the recently dead

## Who counts as living

- A death, burial or probate record, even undated: dead.
- No such record and born less than 111 years ago: living.
- No date: estimate the birth from parents, spouses, children and marriages. Without a clue: living.
- Marked confidential in the tree: treated as living.

When in doubt, living. Hiding someone dead is a small loss; showing someone living is a harm.

## What happens to them

1. Remove them **before** anything is geocoded, drawn, written, exported or sent to an AI.
2. A living direct ancestor stays as a nameless link, so the people above remain reachable.
3. Their marriages, children's lists and counts give nothing away.
4. Search every remaining text (notes, sources, captions, file names) for their full names, in both orders and without accents, and remove them.
5. Search the finished output again, as an independent last lock.

The names of living direct ancestors can be shown if the user asks for it, after asking them.

## Documents

- Civil records and other documents: 25 years after the death of everyone they concern. Let the user choose a longer time.
- A picture that shows a living person is left out, whoever else is on it.
- Strip hidden data from images: position, date, camera.

These defaults are careful habits, not legal advice. Rules differ from one country to another.

## What may leave the computer

| Allowed | Never |
|---|---|
| place names, coordinates, place identifiers | names of people |
| bare dates, without context | family links, notes, documents |

An AI provider is an outside service too. The user must have chosen it, and it receives only the published atlas, without the living.

## Code repositories

- Never commit an export, a picture, a generated atlas, a corrections file or a key.
- Examples, tests, screenshots and commit messages use invented people.
- Before a first public push, look for personal words in the text, in images and in the **history**. If the history has any, start a new repository.
- Run `npm run check:privacy`. It also reads a private list of words from `.private-words`, which Git ignores: put your family's surnames and villages there.
