# Prompts

The method behind Storigin, written so that a coding agent can apply it.

| File | Use it to |
|---|---|
| [adapt.md](adapt.md) | improve a genealogy site you already have |
| [rebuild.md](rebuild.md) | build the same atlas from an empty folder |
| [tasks.md](tasks.md) | ask for one small thing in this repository |
| [all-in-one.md](all-in-one.md) | paste everything at once in a chat that cannot read a repository |

The guides: [method](guides/method.md), [sources](guides/sources.md), [pitfalls](guides/pitfalls.md), [design](guides/design.md), [privacy](guides/privacy.md).

Before you give an agent your family's files, remember that what it reads is sent to its provider. Living people included, unless you remove them first: build the atlas, then let the agent read `out/` rather than `sources/`.

`all-in-one.md` is made from the other files. After changing one, run `npm run prompts`.
