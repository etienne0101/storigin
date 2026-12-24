/* Invents a family and writes it exactly as Geneanet would export it: a GEDCOM and a zip of media whose clocks carry the proof.
   Nobody here ever existed.  Names are drawn at random from common ones, towns are real so that maps and weather work.
     npm run demo  →  public/demo/demo-family.gedcom.txt, public/demo/demo-family_media_images_1.zip */
import { writeFileSync, mkdirSync } from 'node:fs';
import { deflateSync, crc32 } from 'node:zlib';
import { writeZip } from '../src/core/zip.js';
import { parisEpoch } from '../src/core/media.js';

let seed = 20240; const rnd = () => ((seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648), pick = a => a[Math.floor(rnd() * a.length)], int = (a, b) => a + Math.floor(rnd() * (b - a + 1));
const FR = {
  norm: { towns: [['Honfleur', '14333', 'Calvados', 'Normandie'], ['Pont-l’Évêque', '14514', 'Calvados', 'Normandie'], ['Trouville-sur-Mer', '14715', 'Calvados', 'Normandie'], ['Lisieux', '14366', 'Calvados', 'Normandie']], sur: ['LEMARCHAND', 'HAUTEMER', 'DUVALLON', 'QUESNOT', 'BELLAMER', 'FONTENOY', 'MARIVAL', 'TOUTBOIS'], jobs: { M: ['marin pêcheur', 'charpentier de marine', 'cultivateur', 'tonnelier', 'matelot', 'laboureur', 'cordier, puis marin'], F: ['dentellière', 'couturière', 'ménagère', 'fileuse', 'marchande de poisson'] } },
  loire: { towns: [['Saumur', '49328', 'Maine-et-Loire', 'Pays de la Loire'], ['Chinon', '37072', 'Indre-et-Loire', 'Centre'], ['Montsoreau', '49219', 'Maine-et-Loire', 'Pays de la Loire'], ['Doué-la-Fontaine', '49125', 'Maine-et-Loire', 'Pays de la Loire']], sur: ['VERDELET', 'ROCHEBRUNE', 'PASQUERAY', 'CLOSIER', 'TONNELLIER', 'BEAUVIGNE', 'GABORIN', 'TUFFEAU'], jobs: { M: ['vigneron', 'maçon', 'tonnelier', 'batelier sur la Loire', 'tailleur de pierre', 'meunier', 'sellier'], F: ['lingère', 'fileuse', 'domestique', 'vigneronne', 'sage-femme'] } },
};
const UK = { towns: [['Whitby', 'North Yorkshire'], ['Pickering', 'North Yorkshire'], ['Scarborough', 'North Yorkshire']], sur: ['Harrowgate', 'Thornwick', 'Kettleby', 'Saltersgill', 'Marrick'], jobs: { M: ['fisherman', 'farmer', 'blacksmith', 'ship carpenter', 'agricultural labourer'], F: ['dressmaker', 'housemaid', 'lace maker'] } };
const GIV = { fr: { M: ['Jean', 'Pierre', 'Louis', 'Jacques', 'François', 'Étienne', 'Nicolas', 'Augustin', 'Émile', 'Théodore', 'Gustave', 'Armand', 'Honoré', 'Célestin', 'Mathurin'], F: ['Marie', 'Jeanne', 'Louise', 'Marguerite', 'Anne', 'Madeleine', 'Rosalie', 'Joséphine', 'Eugénie', 'Clémence', 'Françoise', 'Adélaïde', 'Victoire', 'Perrine'] }, en: { M: ['John', 'William', 'Thomas', 'George', 'Robert', 'Isaac', 'Matthew'], F: ['Mary', 'Elizabeth', 'Hannah', 'Ann', 'Sarah', 'Jane', 'Esther'] } };
const MON = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'], REP = ['VEND', 'BRUM', 'FRIM', 'NIVO', 'PLUV', 'VENT', 'GERM', 'FLOR', 'PRAI', 'MESS', 'THER', 'FRUC'];
const P = [], F = [], zipped = []; let clock = Date.UTC(2019, 2, 3, 9, 12, 7) / 1000;
const place = (r, t) => r === UK ? `${t[0]}, ${t[1]}, England` : `${rnd() < .12 ? '[' + pick(['Le Moulin', 'La Croix', 'Les Prés']) + '] - ' : ''}${t[0]}, ${t[1]}, ${t[2]}, ${t[3]}, France`;
const date = (y, depth) => { if (depth > 7 || rnd() < .12) return pick(['ABT ', 'BEF ', '']) + y; if (y >= 1794 && y <= 1804 && rnd() < .7) return `@#DFRENCH R@ ${int(1, 28)} ${pick(REP)} ${Math.max(2, y - 1792)}`; return `${int(1, 28)} ${pick(MON)} ${y}`; };
/* a small PNG: aged paper with ruled lines, or an oval "portrait" */
function png(kind, k) {
  const w = 420, h = kind === 'photo' ? 540 : 300, raw = Buffer.alloc((w * 3 + 1) * h); const n = (x, y) => (Math.sin(x * 12.9898 + y * 78.233 + k) * 43758.5453) % 1;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    let v = 226 + n(x, y) * 9 - 26 * Math.hypot(x / w - .5, y / h - .5), t = [v, v * .94, v * .8];
    if (kind === 'photo') { const u = (x - w / 2) / 150, z = (y - h / 2) / 200, d = Math.hypot(u, z); if (d < 1) { const hd = Math.hypot((x - w / 2) / 52, (y - 210) / 66), sh = Math.hypot((x - w / 2) / 118, (y - 420) / 130); const g = hd < 1 ? 176 - hd * 34 : sh < 1 && y > 270 ? 62 + 20 * sh : 128 - d * 30; t = [g, g * .9, g * .76]; } else if (d < 1.03) t = [120, 104, 84]; }
    else if (y > 40 && y < h - 40 && (y - 40) % 22 < 2 && x > 36 && x < w - 36 - ((y * 37) % 90) && Math.sin(x * .55 + y) + Math.sin(x * .21 + y * 3) > -.5) t = [84, 70, 58];
    const o = y * (w * 3 + 1) + 1 + x * 3; raw[o] = t[0]; raw[o + 1] = t[1]; raw[o + 2] = t[2];
  }
  const ch = (t, d) => { const b = Buffer.concat([Buffer.from(t), d]), o = Buffer.alloc(b.length + 8); o.writeUInt32BE(d.length); b.copy(o, 4); o.writeUInt32BE(crc32(b), b.length + 4); return o; }, ih = Buffer.alloc(13); ih.writeUInt32BE(w); ih.writeUInt32BE(h, 4); ih[8] = 8; ih[9] = 2;
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), ch('IHDR', ih), ch('IDAT', deflateSync(raw, { level: 9 })), ch('IEND', Buffer.alloc(0))]);
}
const media = (name, kind, linked = true) => { clock += int(4000, 900000); clock -= clock % 2; const d = new Date(clock * 1000), f = Object.fromEntries(new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Paris', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric', second: 'numeric', hourCycle: 'h23' }).formatToParts(d).map(x => [x.type, +x.value])), c = [f.year, f.month, f.day, f.hour, f.minute, f.second]; if (parisEpoch(c) !== clock) throw Error('clock'); zipped.push({ path: name, data: png(kind, zipped.length), clock: c }); return linked ? `https://gw.geneanet.org/public/img/media/deposits/00/00/${1000000 + zipped.length}/medium.jpg?t=${clock}` : null; };

function person(sex, sur, reg, born, depth, given) { const g = given || [pick(GIV[reg === UK ? 'en' : 'fr'][sex]), ...(rnd() < .55 ? [pick(GIV[reg === UK ? 'en' : 'fr'][sex])] : [])].filter((x, i, a) => a.indexOf(x) === i).join(' '); const p = { id: 'I' + (P.length + 1), sex, sur, g, reg, born, depth, ev: [], fams: [], famc: null, obje: [], notes: [], town: pick(reg.towns) }; P.push(p); return p; }
function dress(p, dead) {
  p.ev.push(['BIRT', date(p.born, p.depth), place(p.home || p.reg, p.town)]); if (rnd() < .8 && p.born < 2000 - 25) p.ev.push(['OCCU', pick(p.reg.jobs[p.sex])]);
  if (dead) p.ev.push(['DEAT', rnd() < .82 ? date(dead, p.depth) : null, place(p.home || p.reg, rnd() < .6 ? p.town : pick((p.home || p.reg).towns))]);
}
const SPLIT = { 2: FR.norm, 3: FR.loire, 4: FR.norm, 5: UK, 6: FR.loire, 7: FR.loire };
function climb(child, sosa, depth) {
  if (depth > 9 || (depth > 4 && rnd() < .2 + depth * .035)) return;
  const reg = i => SPLIT[i] || (i > 7 ? [child.reg][0] : child.reg), gap = () => int(23, 36);
  const fa = person('M', child.sur, reg(sosa * 2), child.born - gap() - 2, depth), mo = rnd() < .94 ? person('F', pick(reg(sosa * 2 + 1).sur.filter(s => s !== child.sur)), reg(sosa * 2 + 1), child.born - gap(), depth) : null;
  if (reg(sosa * 2) === UK && child.reg !== UK) fa.sur = pick(UK.sur);
  union(fa, mo, child, depth); climb(fa, sosa * 2, depth + 1); if (mo) climb(mo, sosa * 2 + 1, depth + 1);
}
function union(fa, mo, child, depth) {
  const f = { id: 'F' + (F.length + 1), h: fa, w: mo, kids: [child], ev: [], obje: [] }; F.push(f); fa.fams.push(f); mo?.fams.push(f); child.famc = f;
  const latest = child.born, y = latest - int(1, 6); if (rnd() < .85) f.ev.push(['MARR', date(y, depth), place((mo || fa).reg, (mo || fa).town)]);
  const n = depth < 6 ? int(1, 5) : int(0, 2); for (let k = 0; k < n; k++) { const b = latest + int(-4, 9); if (b < fa.born + 19 || (mo && b < mo.born + 17)) continue; const s = person(rnd() < .5 ? 'M' : 'F', fa.sur, fa.reg, b, depth); s.town = (mo || fa).town; s.home = (mo || fa).reg; dress(s, rnd() < .25 ? b + int(0, 6) : b + int(35, 84) < 2015 ? b + int(35, 84) : null); s.famc = f; f.kids.push(s); }
  f.kids.sort((a, b) => a.born - b.born); for (const x of [fa, mo]) if (x) { const end = Math.max(x.born + int(38, 88), latest + 1); dress(x, end < 2012 ? end : null); }
}
const root = person('F', 'LEMARCHAND', FR.norm, 1988, 1, 'Camille Rose'); root.ev.push(['BIRT', date(1988, 0), place(FR.norm, root.town)]); climb(root, 1, 1);
P.filter(p => p.reg === UK && p.famc === null && p.depth < 9).slice(0, 1).forEach(p => (p.notes = ['Oldest known member of this line.'])); 
/* media: some tied by the clock, some only by their file name, one tied to nothing */
const dead = P.filter(p => p.ev.some(e => e[0] === 'DEAT')); let count = 0;
for (const p of dead.filter(p => p.depth <= 6 && p.fams.length)) {
  if (count++ > 15) break; const s = p.sur[0] + p.sur.slice(1).toLowerCase(), g = p.g.split(' ')[0], y = p.born;
  if (y > 1845) p.obje.push([media(`portrait_${s}_${g}.png`, 'photo'), `Portrait of ${p.g} ${s}`]);
  if (count % 2) p.obje.push([media(`scan${1000 + count}.png`, 'act'), `Naissance ${p.g} ${s} ${y}`]);
}
const lone = dead.find(p => p.fams.length && p.depth === 5); media(`Naissance ${lone.sur} ${lone.g} ${lone.born}.png`, 'act', false); media('IMG_0042.png', 'photo', false);
const out = ['0 HEAD', '1 SOUR Geneanet', '2 VERS 6.0', '2 NAME Storigin demo — an invented family', '1 GEDC', '2 VERS 5.5.1', '2 FORM LINEAGE-LINKED', '1 CHAR UTF-8', '1 PLAC', '2 FORM Town, Area code, County, Region, Country'];
const ev = ([t, d, p], a) => { if (t === 'OCCU') a.push('1 OCCU ' + d); else { a.push('1 ' + t + (t === 'DEAT' && !d ? ' Y' : '')); if (d) a.push('2 DATE ' + d); if (p) a.push('2 PLAC ' + p); if (rnd() < .3) a.push('2 SOUR Parish and civil registers (invented)'); } };
for (const p of P) { out.push(`0 @${p.id}@ INDI`, `1 NAME ${p.g} /${p.sur}/`, '2 GIVN ' + p.g, '2 SURN ' + p.sur, '1 SEX ' + p.sex); for (const e of p.ev) ev(e, out); for (const n of p.notes) out.push('1 NOTE ' + n); for (const [u, t] of p.obje) out.push('1 OBJE', '2 FORM jpg', '2 FILE ' + u, '2 TITL ' + t); if (p.famc) out.push(`1 FAMC @${p.famc.id}@`); for (const f of p.fams) out.push(`1 FAMS @${f.id}@`); }
for (const f of F) { out.push(`0 @${f.id}@ FAM`); if (f.h) out.push(`1 HUSB @${f.h.id}@`); if (f.w) out.push(`1 WIFE @${f.w.id}@`); for (const k of f.kids) out.push(`1 CHIL @${k.id}@`); for (const e of f.ev) ev(e, out); }
out.push('0 TRLR', '');
mkdirSync('public/demo', { recursive: true }); writeFileSync('public/demo/demo-family.gedcom.txt', out.join('\n')); writeFileSync('public/demo/demo-family_media_images_1.zip', Buffer.from(await (await writeZip(zipped)).arrayBuffer()));
console.log(P.length, 'people,', F.length, 'families,', zipped.length, 'files');
