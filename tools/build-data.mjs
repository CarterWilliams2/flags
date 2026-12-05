// Regenerates data/countries.js and flags/*.svg from the npm packages
// flag-icons (MIT) and world-countries (ODbL). Run: npm install && npm run build-data
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const nm = path.join(root, 'node_modules');
const countries = JSON.parse(fs.readFileSync(path.join(nm, 'world-countries/countries.json'), 'utf8'));

// Non-UN entries worth knowing: partially recognised states, observers, and
// territories with their own flag that show up in GeoGuessr.
const EXTRA_STATES = ['XK', 'TW', 'PS', 'VA'];
const TERRITORIES = [
  'GL', 'FO', 'PR', 'GU', 'MP', 'VI', 'AS', 'HK', 'MO', 'CX', 'CC', 'IM', 'JE', 'GG',
  'GI', 'BM', 'CW', 'AW', 'AX', 'PN', 'FK', 'GS', 'SX', 'KY', 'TC', 'VG', 'MS', 'AI',
  'NF', 'CK', 'NU',
];

// Places with regular official Google Street View coverage in GeoGuessr: GeoHints'
// "common" and "uncommon" countries, checked 2026-11-26. Rare ones (a handful of
// spots, e.g. Egypt, Mali, Falklands) are left out. Coverage changes, so recheck now and then.
const GEOGUESSR = [
  // Africa
  'BW', 'SZ', 'GH', 'KE', 'LS', 'NA', 'NG', 'RW', 'ST', 'SN', 'ZA', 'TN', 'UG', 'MG',
  // Asia
  'BD', 'BT', 'KH', 'CX', 'HK', 'IN', 'ID', 'IL', 'JP', 'JO', 'KZ', 'KG', 'LA', 'LB',
  'MO', 'MY', 'MN', 'NP', 'OM', 'PS', 'PH', 'QA', 'RU', 'SG', 'KR', 'LK', 'TW', 'TH',
  'AE', 'VN', 'CN', 'CC', 'PK',
  // Europe
  'AX', 'AL', 'AD', 'AT', 'BE', 'BA', 'BG', 'HR', 'CY', 'CZ', 'DK', 'EE', 'FO', 'FI',
  'FR', 'GE', 'DE', 'GI', 'GR', 'HU', 'IS', 'IE', 'IM', 'IT', 'JE', 'XK', 'LV', 'LI',
  'LT', 'LU', 'MT', 'MC', 'ME', 'NL', 'MK', 'NO', 'PL', 'PT', 'RO', 'SM', 'RS', 'SK',
  'SI', 'ES', 'SE', 'CH', 'TR', 'UA', 'GB',
  // Americas
  'BM', 'CA', 'CR', 'CW', 'DO', 'GL', 'GT', 'MX', 'PA', 'PR', 'US', 'VI',
  'AR', 'BO', 'BR', 'CL', 'CO', 'EC', 'PY', 'PE', 'UY',
  // Oceania
  'AS', 'AU', 'GU', 'NZ', 'MP',
];

// Display names that differ from world-countries' common name.
const DISPLAY = {
  TR: 'Turkey',
  VI: 'US Virgin Islands',
  CC: 'Cocos Islands',
  GS: 'South Georgia',
};

// Extra accepted answers on top of world-countries' names and altSpellings.
const EXTRA_ALIASES = {
  US: ['USA', 'US', 'America', 'United States of America'],
  GB: ['UK', 'Britain', 'Great Britain', 'England'],
  AE: ['UAE', 'Emirates'],
  CD: ['DRC', 'Democratic Republic of the Congo', 'Congo Kinshasa', 'Zaire'],
  CG: ['Congo Brazzaville', 'Republic of Congo'],
  CF: ['CAR'],
  CI: ['Ivory Coast', "Cote d'Ivoire"],
  CZ: ['Czech Republic', 'Czechia'],
  SZ: ['Swaziland'],
  MM: ['Burma'],
  TL: ['East Timor'],
  MK: ['Macedonia'],
  NL: ['Holland'],
  KR: ['Korea', 'South Korea'],
  KP: ['North Korea', 'DPRK'],
  TR: ['Turkiye', 'Türkiye'],
  CV: ['Cape Verde', 'Cabo Verde'],
  VA: ['Vatican', 'Holy See'],
  FM: ['Micronesia'],
  BA: ['Bosnia', 'Bosnia Herzegovina'],
  VC: ['St Vincent', 'Saint Vincent'],
  KN: ['St Kitts', 'Saint Kitts', 'St Kitts and Nevis'],
  LC: ['St Lucia'],
  TT: ['Trinidad'],
  AG: ['Antigua'],
  ST: ['Sao Tome'],
  PG: ['PNG'],
  VI: ['Virgin Islands', 'USVI'],
  VG: ['BVI'],
  GS: ['South Sandwich Islands'],
  FK: ['Falklands', 'Malvinas'],
  CC: ['Keeling Islands', 'Cocos Keeling Islands'],
  TC: ['Turks and Caicos'],
  PS: ['Palestinian Territories'],
  RU: ['Russian Federation'],
  LA: ['Lao', 'Laos'],
  SY: ['Syrian Arab Republic'],
  IR: ['Persia'],
};

function continentOf(c) {
  if (c.region === 'Americas') return c.subregion === 'South America' ? 'South America' : 'North America';
  if (c.region === 'Antarctic') return 'South America'; // South Georgia
  return c.region; // Africa, Asia, Europe, Oceania
}

const flagDir = path.join(root, 'flags');
fs.rmSync(flagDir, { recursive: true, force: true });
fs.mkdirSync(flagDir, { recursive: true });

const out = [];
for (const c of countries) {
  const code = c.cca2;
  const isTerritory = TERRITORIES.includes(code);
  if (!(c.unMember || EXTRA_STATES.includes(code) || isTerritory)) continue;
  const src = path.join(nm, 'flag-icons/flags/4x3', code.toLowerCase() + '.svg');
  if (!fs.existsSync(src)) throw new Error('missing flag ' + code);
  fs.copyFileSync(src, path.join(flagDir, code.toLowerCase() + '.svg'));

  const name = DISPLAY[code] || c.name.common;
  const aliases = new Set([c.name.common, c.name.official, ...(c.altSpellings || []), ...(EXTRA_ALIASES[code] || [])]);
  // Drop bare ISO codes (unless deliberately added) and non-Latin spellings.
  for (const a of [...aliases]) {
    if (/^[A-Z]{2}$/.test(a) && !(EXTRA_ALIASES[code] || []).includes(a)) aliases.delete(a);
    if (/[^\u0000-ɏḀ-ỿ]/.test(a)) aliases.delete(a);
  }
  aliases.delete(name);
  out.push({ code: code.toLowerCase(), name, continent: continentOf(c), territory: isTerritory, geoguessr: GEOGUESSR.includes(code), aliases: [...aliases] });
}
out.sort((a, b) => a.name.localeCompare(b.name));

// Drop aliases that would be accepted for more than one flag (e.g. "Virgin Islands").
const norm = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]/g, '');
const owners = {};
for (const x of out) for (const a of [x.name, ...x.aliases]) (owners[norm(a)] ||= new Set()).add(x.code);
for (const x of out) x.aliases = x.aliases.filter(a => owners[norm(a)].size === 1);

const js = '// Generated by tools/build-data.mjs. Data: world-countries (ODbL), flags: flag-icons (MIT).\n' +
  'window.COUNTRIES = ' + JSON.stringify(out, null, 0).replace(/\},\{/g, '},\n{') + ';\n';
fs.mkdirSync(path.join(root, 'data'), { recursive: true });
fs.writeFileSync(path.join(root, 'data/countries.js'), js);
console.log(out.length + ' entries, ' + out.filter(x => x.territory).length + ' territories, ' + out.filter(x => x.geoguessr).length + ' on GeoGuessr');
const missing = GEOGUESSR.filter(c => !out.some(x => x.code === c.toLowerCase()));
if (missing.length) throw new Error('GeoGuessr codes not in the set: ' + missing);
const byC = {};
for (const x of out) byC[x.continent] = (byC[x.continent] || 0) + 1;
console.log(byC);
