/* One file with every prompt and guide, for a chat that cannot read a repository.   npm run prompts */
import { readFileSync, writeFileSync } from 'node:fs';
const dir = new URL('../prompts/', import.meta.url), read = f => readFileSync(new URL(f, dir), 'utf8').trim(), below = f => read(f).split('\n---\n').slice(1).join('\n---\n').trim();
/* inside the bundle, links to the other guides become plain words */
const plain = s => s.replace(/\[([^\]]+)\]\((?!https?:)[^)]*\)/g, 'the $1 guide').replace(/\bsee the /gi, m => m);
export const bundle = () => ['# Storigin, all in one', 'Paste this whole file, then say which of the two jobs you want: **improve my existing site** (part 1) or **build the atlas from nothing** (part 2). The guides that follow apply to both.',
  '# Part 1. Improve my existing site', below('adapt.md'), '# Part 2. Build the atlas from nothing', below('rebuild.md').replace(/^## /gm, '### '), '# The guides',
  ...['method', 'sources', 'pitfalls', 'design', 'privacy'].map(g => plain(read(`guides/${g}.md`)).replace(/^#/gm, '##'))].join('\n\n') + '\n';
if (process.argv[1] && import.meta.url.endsWith(process.argv[1].split('/').pop())) { writeFileSync(new URL('all-in-one.md', dir), bundle()); console.log('prompts/all-in-one.md'); }
