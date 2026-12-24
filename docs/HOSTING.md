# Put your atlas online

**Download my atlas** (or `npm run atlas`) gives you a folder with `index.html`, `atlas/data.js` and `media/`. It is a plain website: any host that serves files will do, and it also opens from a disk or a USB stick.

Read it first with fresh eyes. Look for the living, in notes and in pictures.

## For the family only

A long, secret address is not a lock: it gets forwarded and indexed. Use a host that asks who is there, for example Cloudflare Access in front of Cloudflare Pages, or the password protection of your own web host. The zip can also simply be sent to your relatives.

Hiding a page from search engines does not make it private.

## In public

Netlify, Cloudflare Pages, GitHub Pages, or a folder on your own host: upload the content of the folder that contains `index.html`.

With GitHub Pages, use a **separate repository** for your atlas, never this one: everything in a public repository, history included, can be copied by anyone. On a free account, the site is public even when you would prefer otherwise.

## What readers' browsers load

The map, the relief, the old borders and the pictures of Wikimedia Commons come from their public servers, which see your readers' IP addresses. The family's own pictures come from your host. There is no tracker.

A busy site should not lean on `tile.openstreetmap.org`: choose a tile provider in `src/app/map/style.js`.

## Offer the tool itself

`npm run build` writes to `dist/` a page where anyone can drop their own export. It keeps no file: everything stays in the visitor's browser. Host the whole `dist/` folder.

## Update

Import the newer export in the same browser, or run `npm run atlas` again, and replace the folder. Your corrections are applied again. If you change computer, take the corrections file with you (**Save the corrections in a file**).
