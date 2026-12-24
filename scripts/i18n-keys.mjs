/* Every English sentence the interface can show: the literals given to t(), and the tables read through t(variable). */
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
const walk = d => readdirSync(d, { withFileTypes: true }).flatMap(f => f.isDirectory() ? walk(join(d, f.name)) : /\.(svelte|js)$/.test(f.name) ? [join(d, f.name)] : []);
export function literals(root = 'src/app') {
  const keys = new Set(), loose = [];
  for (const f of walk(root)) { const s = readFileSync(f, 'utf8'); for (const m of s.matchAll(/(?<![\w.$])t\(\s*(?:'((?:[^'\\]|\\.)*)'|"((?:[^"\\]|\\.)*)"|`([^`$]*)`|([^)]{1,60}))/g)) { const k = m[1] ?? m[2] ?? m[3]; if (k != null) keys.add(k.replace(/\\(['"])/g, '$1')); else loose.push(f + ': ' + m[4]); } }
  return { keys, loose };
}
if (process.argv[1]?.endsWith('i18n-keys.mjs')) { const { keys, loose } = literals(); console.log([...keys].join('\n')); console.log('\n— read through a variable —\n' + [...new Set(loose)].join('\n')); }
