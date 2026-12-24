/* Rebuilds the pictures of the README from the invented family.   npm run build && node scripts/screenshots.mjs
   Needs Playwright and the network.  Never run it on a real tree: the pictures are published. */
import { createServer } from 'node:http'; import { readFileSync, existsSync } from 'node:fs'; import { join } from 'node:path'; import { createRequire } from 'node:module';
let chromium; try { ({ chromium } = await import('playwright')); } catch { ({ chromium } = createRequire(import.meta.url)('playwright')); }
const sharp = (await import('sharp')).default, server = createServer((q, r) => { const f = join('dist', q.url.split('?')[0].replace(/\/$/, '/index.html')); existsSync(f) ? r.end(readFileSync(f)) : r.writeHead(404).end(); }); await new Promise(r => server.listen(0, r));
const b = await chromium.launch(), c = await b.newContext({ locale: 'en-GB', viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2, reducedMotion: 'reduce', userAgent: 'storigin/0.1 (family atlas generator)' }), p = await c.newPage(), url = `http://localhost:${server.address().port}/`;
const wait = ms => p.waitForTimeout(ms), shot = async (n, ms) => { await wait(ms); await sharp(await p.screenshot()).resize(1600).webp({ quality: 84 }).toFile(`docs/images/${n}.webp`); }, nav = v => p.locator('header nav button', { hasText: new RegExp(`^${v}$`) }).click();
await p.goto(url); await shot('import', 1200); await p.click('text=Try it with an invented family'); await p.waitForSelector('.cover .door'); await shot('cover', 9000);
await p.locator('.door').first().click(); await wait(3000); await p.keyboard.press('/'); await p.keyboard.type('duvallon'); await p.keyboard.press('Enter'); await shot('person', 8000); await p.keyboard.press('Escape');
await nav('Lineage'); await shot('lineage', 1200); await nav('Figures'); await shot('figures', 1200);
await nav('Booklets'); await wait(500); await p.locator('button:has(.lab)').first().click({ timeout: 8000 }); await p.waitForSelector('.cov'); await p.keyboard.press('ArrowRight'); await wait(1200); await p.keyboard.press('ArrowRight'); await shot('booklet', 2500); await p.keyboard.press('Escape');
await nav('Workshop'); await wait(300); await p.click('text=Ask an AI for help'); await shot('assistant', 1200);
await b.close(); server.close();
