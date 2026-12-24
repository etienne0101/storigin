/* The shape of the family seen from one person: Sosa numbers, the two sides, and how everyone else is related. */
import { value } from './dates.js';

export function parentsOf(tree) {
  const cache = {};
  return id => cache[id] ||= (() => { const f = tree.families[tree.people[id]?.parentsIn[0]?.family]; return f ? [f.husband, f.wife] : [null, null]; })();
}
export function childrenOf(tree) {
  const m = {}; for (const f of Object.values(tree.families)) for (const x of [f.husband, f.wife]) if (x) (m[x] ||= []).push(...f.children.filter(c => !(m[x] || []).includes(c)));
  return id => m[id] || [];
}
function countAncestors(id, par) { const seen = new Set([id]), q = [id]; let depth = 0; for (let level = q; level.length && depth < 60; depth++) { const next = []; for (const i of level) for (const x of par(i)) if (x && !seen.has(x)) { seen.add(x); next.push(x); } level = next; } return [seen.size, depth]; }
/* No export says whose tree it is.  The best guess: the person with the most known ancestors, the youngest if several. */
export function guessRoot(tree) {
  if (tree.rootHint) return tree.rootHint;
  const par = parentsOf(tree), kid = childrenOf(tree); let best = null;
  const birth = id => value(tree.people[id].events.find(e => e.type === 'birth')?.date) ?? 0;
  /* only the ends of lines can be candidates */
  const ends = tree.order.filter(i => !kid(i).length), pool = ends.length ? ends : tree.order;
  pool.forEach((id, k) => { if (!par(id)[0] && !par(id)[1]) return; const [n] = countAncestors(id, par), s = [n, id === tree.order[0] ? 1 : 0, birth(id), -k]; if (!best || s.some((v, i) => v !== best.s[i]) && s.find((v, i) => v !== best.s[i]) > best.s.find((v, i) => v !== s[i])) best = { id, s }; });
  /* the first person of the file is often its owner: prefer them if their children merely add one generation */
  const first = tree.order[0]; if (best && first !== best.id && par(first).some(Boolean)) { const [n] = countAncestors(first, par); if (n >= best.s[0] * .8) return first; }
  return best?.id || tree.order[0];
}

/* sosa: 1 the root, 2n the father, 2n+1 the mother.  An ancestor met twice keeps the smallest number; the others are aliases. */
export function number(tree, root) {
  const par = parentsOf(tree), sosa = new Map(), alias = {}, all = new Map(); let level = [[1, root]];
  for (let g = 0; level.length && g < 48; g++) {
    const next = [];
    for (const [s, id] of level) { (all.get(id) || all.set(id, []).get(id)).push(s); if (sosa.has(id)) { alias[s] = sosa.get(id); continue; } sosa.set(id, s); par(id).forEach((x, k) => x && next.push([s * 2 + k, x])); }
    level = next.sort((a, b) => a[0] - b[0]);
  }
  return { sosa, alias, all };
}
/* 'A' the father's side, 'B' the mother's, both when the two families meet */
export const sideOf = s => { while (s > 3) s = Math.floor(s / 2); return s === 2 ? 'A' : s === 3 ? 'B' : ''; };

/* relation of everyone who is not an ancestor: [kind, id, depth]
   sibling of an ancestor · child of an ancestor · descendant of those siblings · spouse of someone · allied, further away */
export function relate(tree, sosa) {
  const par = parentsOf(tree), kid = childrenOf(tree), rel = new Map(); let front = [...sosa.keys()]; for (const i of front) rel.set(i, null);
  const spouses = i => tree.people[i].families.flatMap(f => { const F = tree.families[f]; return [F.husband, F.wife]; }).filter(x => x && x !== i);
  while (front.length) {
    const next = [], add = (x, r) => { if (x && !rel.has(x)) { rel.set(x, r); next.push(x); } };
    for (const i of front) {
      const r = rel.get(i);
      for (const c of kid(i)) { const on = !r && kid(i).find(x => sosa.has(x)); add(c, !r ? on ? ['sibling', on, 0] : ['child', i, 0] : r[0] === 'sibling' || r[0] === 'descendant' ? ['descendant', r[1], r[2] + 1] : r[0] === 'child' || r[0] === 'grandchild' ? ['grandchild', r[1], r[2] + 1] : ['allied', i, 9]); }
      for (const x of spouses(i)) add(x, ['spouse', i, 0]);
    }
    for (const i of front) for (const x of par(i)) add(x, ['allied', i, 9]);
    front = next;
  }
  const anchor = id => { let n = 0; while (rel.get(id) && n++ < 400) id = rel.get(id)[1]; return sosa.has(id) ? id : null; };
  return { rel, anchor };
}
