/* A short, general timeline.  Written for this project, deliberately plain, and shown only where the family was:
   each event has a circle (lon, lat, km) or concerns the world.  Add your own with "stories" (see docs/CUSTOMISE.md). */
import { t } from '../../i18n/index.svelte.js';
const E = (id, y0, y1, title, text, ...c) => ({ id, years: [y0, y1], title, text, circles: c });
const WORLD = [10, 45, 6000], FR = [2.5, 46.8, 560], GB = [-2, 53.5, 480], IE = [-8, 53.3, 230], DE = [10.5, 51, 480], IT = [12.5, 42.8, 560], ES = [-3.7, 40.2, 560], US = [-90, 39, 2600], EU = [9, 49, 1500], NL = [5, 52, 260], PL = [19.5, 52, 420], CA = [-75, 48, 1500], RU = [38, 55, 1500];
export const EVENTS = [
  E('black-death', 1347, 1352, 'The Black Death', 'The plague crosses Europe in five years and kills perhaps a third of its people. Hardly any register keeps their names.', EU),
  E('printing', 1455, 1456, 'Gutenberg prints his Bible', 'Books stop being copied one at a time. Two centuries later, half the bridegrooms of many towns can sign their name.', [8.27, 50, 500]),
  E('columbus', 1492, 1493, 'Ships reach the Caribbean', 'Maize, beans, tomatoes and potatoes will slowly change what families grow and eat.', WORLD),
  E('reformation', 1517, 1555, 'The Reformation', 'Luther’s theses divide the Church. From now on, the faith of a village decides which register its children are written in.', DE, NL),
  E('villers', 1539, 1540, 'French parishes must record baptisms', 'The ordinance of Villers-Cotterêts asks every priest to keep a register, in French. Many family trees begin here.', FR),
  E('cromwell', 1538, 1539, 'English parish registers begin', 'Thomas Cromwell orders each parish to write down every wedding, christening and burial.', GB),
  E('trent', 1563, 1564, 'The Council of Trent', 'Catholic parishes everywhere are told to record baptisms and marriages.', IT, ES, FR),
  E('calendar', 1582, 1583, 'Ten days disappear', 'Catholic countries adopt the Gregorian calendar: the day after 4 October is 15 October. Others follow much later, and dates differ from one side of a border to the other.', EU),
  E('thirty-years', 1618, 1648, 'The Thirty Years’ War', 'Armies, hunger and plague empty whole regions of the Empire, Lorraine and Franche-Comté. Registers stop, then start again with new names.', [10, 49.5, 520]),
  E('fronde', 1648, 1653, 'The Fronde', 'Civil war in France, troops living off the land around Paris, in Champagne and Picardy.', [3, 49.2, 260]),
  E('london', 1665, 1666, 'Plague, then fire, in London', 'A hundred thousand Londoners die of plague; the next year the city burns for four days.', [-.1, 51.5, 60]),
  E('nantes', 1685, 1686, 'The Edict of Nantes is revoked', 'French Protestants lose the right to their worship. About two hundred thousand leave for Geneva, the Palatinate, the Netherlands, England and beyond.', FR),
  E('famine-1693', 1693, 1694, 'The great hunger', 'Two failed harvests: more than a million deaths in France in two years.', FR),
  E('great-frost', 1709, 1710, 'The Great Frost', 'In January the temperature falls below −15 °C across Europe. Rivers, wells, wine and seed corn freeze.', EU),
  E('smallpox', 1796, 1797, 'The first vaccination', 'Edward Jenner protects a child against smallpox, which had killed about one child in ten.', EU),
  E('lisbon', 1755, 1756, 'The Lisbon earthquake', 'The shock and the wave destroy the city on All Saints’ Day. It is felt as far as Finland.', [-9.1, 38.7, 900]),
  E('us-independence', 1775, 1783, 'American independence', 'Thirteen colonies leave the Crown. Loyalists move north to Canada.', US, CA),
  E('laki', 1783, 1784, 'A dry fog from Iceland', 'The Laki eruption veils the summer sun. A harsh winter follows and burials rise in many parishes.', EU),
  E('revolution', 1789, 1799, 'The French Revolution', 'From 1792, the town hall and no longer the priest records births, marriages and deaths. The new calendar counts days in décades.', FR),
  E('napoleon', 1803, 1815, 'The Napoleonic wars', 'Conscription takes the young men of half the continent. Many never have a death record.', EU),
  E('summer-1816', 1816, 1817, 'The year without a summer', 'After the eruption of Tambora, snow falls in June, grain rots in the fields and the price of bread doubles.', EU, [-73, 43.5, 700]),
  E('railways', 1830, 1870, 'The railways', 'In one generation a journey of a week becomes a journey of a day. People start marrying further from home.', EU, US),
  E('cholera', 1832, 1833, 'Cholera', 'The first epidemic reaches western Europe. Whole streets die in a few weeks.', EU),
  E('civil-registration', 1837, 1838, 'Civil registration in England and Wales', 'Births, marriages and deaths are now certified by a registrar.', GB),
  E('famine-ireland', 1845, 1852, 'The Great Famine in Ireland', 'The potato fails. A million people die and another million leave.', IE),
  E('1848', 1848, 1849, 'The springtime of nations', 'Revolutions in Paris, Vienna, Berlin, Milan and Budapest. When they fail, many leave for America.', EU),
  E('phylloxera', 1865, 1890, 'Phylloxera', 'A tiny insect kills the vines of France, then of Europe. Winegrowers become workers, or emigrate.', FR, ES, IT),
  E('us-civil-war', 1861, 1865, 'The American Civil War', 'Six hundred thousand soldiers die. Their pension files are a treasure for their descendants.', [-82, 37, 1100]),
  E('italy-one', 1861, 1871, 'Italy becomes one country', 'Civil registers begin in most of the peninsula.', IT),
  E('war-1870', 1870, 1871, 'The Franco-Prussian War', 'Alsace and part of Lorraine become German. More than a hundred thousand people choose to leave to remain French.', [6.8, 48.6, 330]),
  E('school', 1881, 1883, 'School becomes free and compulsory in France', 'Within a generation almost everyone can sign their marriage record.', FR),
  E('ellis', 1892, 1924, 'Ellis Island', 'Twelve million immigrants pass through the station in New York harbour.', [-74, 40.7, 500], IT, PL, IE),
  E('great-war', 1914, 1918, 'The Great War', 'Nearly ten million soldiers die. Almost every village has its monument, and almost every tree its missing branch.', EU),
  E('influenza', 1918, 1919, 'The influenza pandemic', 'It kills more people than the war, above all adults between twenty and forty.', WORLD),
  E('russia', 1917, 1922, 'Revolution and civil war in Russia', 'Millions flee or disappear; archives are scattered.', RU, PL),
  E('crash', 1929, 1935, 'The Great Depression', 'Factories close on both sides of the Atlantic and people take to the road.', US, EU),
  E('spain', 1936, 1939, 'The Spanish Civil War', 'Half a million refugees cross the Pyrenees in the winter of 1939.', ES),
  E('ww2', 1939, 1945, 'The Second World War', 'Exodus, bombing, deportation, displaced borders. The genocide of the Jews destroys entire families, sometimes with no one left to remember them.', EU),
  E('water', 1950, 1970, 'Running water at last', 'In the countryside, the tap, the refrigerator and the tractor change daily life more in twenty years than the three centuries before.', EU),
  E('moon', 1969, 1970, 'The first steps on the Moon', 'Half a billion people watch the same picture.', WORLD),
];
const km = (a, b, c, d) => { const r = Math.PI / 180, s = Math.sin((d - b) * r / 2) ** 2 + Math.cos(b * r) * Math.cos(d * r) * Math.sin((c - a) * r / 2) ** 2; return 12742 * Math.asin(Math.sqrt(s)); };
export const touches = (e, l) => e.circles.some(([x, y, r]) => km(x, y, l.lon, l.lat) <= r);
const memo = new WeakMap();
/* the events that concern a side of this family: someone was alive, and near */
export function eventsFor(A, side) {
  const m = memo.get(A) || memo.set(A, {}).get(A); if (m[side]) return m[side];
  const own = A.stories.map((s, i) => ({ id: 's' + i, years: s.years, title: s.title, text: s.text, own: true, circles: s.places.map(n => A.places.find(l => l.label === n || l.name === n)).filter(Boolean).map(l => [l.lon, l.lat, 12]) }));
  const near = e => A.branch[side].lives.some(p => p.life[1] >= e.years[0] && p.life[0] <= e.years[1] && p.trail?.some(x => touches(e, A.places[x[1]])));
  return (m[side] = [...own, ...EVENTS.filter(near).map(e => ({ ...e, circles: e.circles.filter(c => A.places.some(l => km(c[0], c[1], l.lon, l.lat) <= c[2])) }))].sort((a, b) => a.years[0] - b.years[0]));
}
export const noteOf = (id, A) => A.sides.flatMap(s => eventsFor(A, s)).find(e => e.id === id) || null;
export const during = (A, side, y) => eventsFor(A, side).filter(e => Math.floor(e.years[0]) <= y && y <= Math.max(Math.floor(e.years[0]), e.years[1] - .01));
/* what someone lived through: rare, near them, and at an age to remember it */
export function lived(A, p, side, n = 4) { if (!p.trail?.length || p.living) return []; return eventsFor(A, side).filter(e => e.years[0] >= p.life[0] && e.years[0] <= p.life[1] && (e.own || p.trail.some(x => touches(e, A.places[x[1]])))).map(e => ({ e, age: e.years[0] - p.life[0], w: (e.own ? 5 : 0) + (e.circles[0]?.[2] < 700 ? 2 : 0) - (e.years[1] - e.years[0]) / 20 })).filter(x => x.age > 0).sort((a, b) => b.w - a.w).slice(0, n).sort((a, b) => a.age - b.age); }
export const titleOf = e => e.own ? e.title : t(e.title), textOf = e => e.own ? e.text : t(e.text);
