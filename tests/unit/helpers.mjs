import { readFileSync } from 'node:fs';
export const bytes = s => new TextEncoder().encode(s);
export const file = (path, data) => ({ name: path.split('/').pop(), path, blob: new Blob([data]) });
export const demo = async () => [file('demo-family.ged', readFileSync('public/demo/demo-family.gedcom.txt')), file('demo-family_media_images_1.zip', readFileSync('public/demo/demo-family_media_images_1.zip'))];
/* a world without network: a few towns, and nothing else */
const TOWNS = { ashford: [51.15, .87, 'GB'], honfleur: [49.42, .23, 'FR'], boston: [42.36, -71.06, 'US'] };
export const net = { down: new Map(), stats: {}, asked: [], async get(url, o = {}) { this.asked.push(decodeURIComponent(url)); const q = decodeURIComponent(url).toLowerCase(), hit = Object.entries(TOWNS).find(([k]) => q.includes(k)); if (/open-meteo.*search/.test(url)) { const r = { results: hit ? [{ name: hit[0][0].toUpperCase() + hit[0].slice(1), latitude: hit[1][0], longitude: hit[1][1], country_code: hit[1][2], id: 1, feature_code: 'PPL', population: 9000 }] : [] }; return o.pick ? o.pick(r) : r; } throw Object.assign(Error('no network in tests'), { host: new URL(url).host }); }, async request(u, o) { return this.get(u, o); } };
export const imaging = { lanes: 2, process: async (blob, path) => ({ ext: 'webp', w: 100, h: 80, large: blob, small: blob }) };
export const G = (...lines) => ['0 HEAD', '1 GEDC', '2 VERS 5.5.1', '1 CHAR UTF-8', ...lines.flat(), '0 TRLR'].join('\n');
export const indi = (id, given, sur, sex, birth, death, ...more) => [`0 @${id}@ INDI`, `1 NAME ${given} /${sur}/`, `1 SEX ${sex}`, ...(birth ? ['1 BIRT', '2 DATE ' + birth, '2 PLAC Ashford, Kent, England'] : []), ...(death ? ['1 DEAT', '2 DATE ' + death] : []), ...more];
export const fam = (id, h, w, kids, ...more) => [`0 @${id}@ FAM`, ...(h ? [`1 HUSB @${h}@`] : []), ...(w ? [`1 WIFE @${w}@`] : []), ...kids.map(k => `1 CHIL @${k}@`), ...more];
/* three generations: a living child, a father who died, grandparents long gone */
export const small = (...more) => G(
  indi('I1', 'Alice', 'Woodrow', 'F', '3 MAY 1990', null), indi('I2', 'Peter', 'Woodrow', 'M', '1 JAN 1955', '4 FEB 2020', '1 OCCU Baker', '1 NOTE His daughter Alice Woodrow sang.'), indi('I3', 'Mary', 'Fenn', 'F', '9 SEP 1957', null),
  indi('I4', 'Thomas', 'Woodrow', 'M', '12 MAR 1890', '30 NOV 1961', '1 OCCU Farm labourer'), indi('I5', 'Edith', 'Marlow', 'F', '1 APR 1893', '2 JUN 1970'),
  fam('F1', 'I2', 'I3', ['I1']), fam('F2', 'I4', 'I5', ['I2'], '1 MARR', '2 DATE 6 JUN 1914', '2 PLAC Ashford, Kent, England'), ...more);
