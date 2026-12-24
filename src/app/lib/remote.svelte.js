/* A picture that lives on another site can be refused or gone.  Try once more a little later, then step aside. */
import { SvelteSet } from 'svelte/reactivity';
export const gone = new SvelteSet();
export function remote(img, name) {
  let tried = false, timer; const src = img.src;
  const fail = () => { if (tried) return gone.add(name); tried = true; timer = setTimeout(() => { img.src = src + (src.includes('?') ? '&' : '?') + 'retry=1'; }, 2500); };
  img.addEventListener('error', fail); return { destroy() { clearTimeout(timer); img.removeEventListener('error', fail); } };
}
