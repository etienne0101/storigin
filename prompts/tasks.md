# Small tasks, ready to paste

For an agent opened in this repository. It reads [AGENTS.md](../AGENTS.md) by itself.

**Build my atlas**
> My export is in `sources/`. Do not open it: run `npm run atlas`, then read `.cache/report.json` and tell me what needs attention: files tied to nobody, places not found, sources that did not answer.

**Change the colours**
> Replace garnet and blue with two colours I will name. Follow docs/CUSTOMISE.md, keep a text contrast of at least 4.5, and show me the map, the fan chart and a booklet, before and after.

**Add a language**
> Add German to the interface. Follow docs/CUSTOMISE.md. Translate for a reader, not word by word. Check the plurals, the dates and the family relations on ten people, then run the tests.

**Add the events of my region**
> Add ten local events between 1700 and 1950 for the area I will name. Each needs a source you have opened. Give me the list with its sources before you write it in the code.

**Read another program's export**
> My program writes places in a different order. Here is an invented example of three people. Add it to the tests, make it pass, and do not break the others.

**Write a life**
> Write a page about the ancestor I will name, only from what the atlas says and sources you can cite. Mark what is a hypothesis. No invented feelings. Save it as a correction of type `person` with a `bio`.

**Prepare a public version**
> I want to publish my copy of this code. Run `npm run check:privacy`, search the files and the Git history for the words in `.private-words`, and tell me what you find. Do not push anything.
