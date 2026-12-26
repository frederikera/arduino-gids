/* Alles draait lokaal: geen internet, geen account, geen externe diensten. */
(function (root) {
'use strict';

/* ---------- Aansluitingen: één bron voor de tekening én voor de test ---------- */
const kleur = { rood: '#e2362c', geel: '#f4c51c', groen: '#2fa84f' };
const lamp = (naam, pin, col, k) => [
  { id: 'led-' + naam, soort: 'led', naam, kort: ['e', col], lang: ['e', col + 1] },
  { id: 'r-' + naam, soort: 'weerstand', van: ['c', col], naar: ['-', col] },
  { id: 'd-' + naam, soort: 'draad', kleur: k, van: ['pin', pin], naar: ['a', col + 1] }
];
const draad = (id, k, van, naar, route) => ({ id, soort: 'draad', kleur: k, van, naar, route });
const S2 = [draad('gnd', '#23292b', ['pin', 'GND'], ['-', 4]), ...lamp('rood', 10, 5, '#d9483b')];
const S3 = [...S2, ...lamp('geel', 9, 12, '#d99a11'), ...lamp('groen', 8, 19, '#2c8a45')];
const S4 = [...S3, { id: 'knop', soort: 'knop', a: ['e', 24], b: ['e', 26] },
  draad('knop-pin', '#7a4fb0', ['pin', 7], ['a', 24]), draad('knop-gnd', '#23292b', ['a', 26], ['-', 27], 'M560 308C566 330 580 330 580 372')];
const S5 = [...S4, { id: 'zoemer', soort: 'zoemer', a: ['d', 29], b: ['d', 32] },
  draad('zoemer-pin', '#e07b28', ['pin', 6], ['a', 29]), draad('zoemer-gnd', '#23292b', ['a', 32], ['-', 33], 'M680 308C684 330 700 330 700 372')];
const S6 = [...S5, { id: 'sensor', soort: 'sensor' },
  draad('vijf', '#d9483b', ['uno', '5V'], ['+', 1], 'M296 705V728Q296 742 282 742H8Q-6 742 -6 728V432Q-6 418 8 418H46Q60 418 60 404V352'),
  draad('s-vcc', '#d9483b', ['sensor', 'VCC'], ['+', 34], 'M700 500H686Q672 500 672 486V432Q672 418 686 418H706Q720 418 720 404V352'),
  draad('s-trig', '#2b63b8', ['sensor', 'Trig'], ['pin', 5], 'M700 525H664Q650 525 650 511V448Q650 434 636 434H458Q444 434 444 448V470'),
  draad('s-echo', '#2c8a45', ['sensor', 'Echo'], ['pin', 4], 'M700 550H650Q632 550 632 536V462Q632 448 618 448H476Q464 448 464 460V470'),
  draad('s-gnd', '#23292b', ['sensor', 'Gnd'], ['uno', 'GND'], 'M700 575H660Q646 575 646 589V728Q646 742 632 742H350Q336 742 336 728V705')];
const S8 = [...S6, { id: 'lcd', soort: 'lcd' },
  draad('l-gnd', '#23292b', ['lcd', 'GND'], ['uno', 'GND²'], 'M300 800H262Q248 800 248 786V770Q248 756 262 756H302Q316 756 316 742V705'),
  draad('l-vcc', '#d9483b', ['lcd', 'VCC'], ['+', 3], 'M300 822H-8Q-22 822 -22 808V420Q-22 406 -8 406H86Q100 406 100 392V352'),
  draad('l-sda', '#2b63b8', ['lcd', 'SDA'], ['uno', 'A4'], 'M300 844H236Q222 844 222 858V896Q222 910 236 910H724Q738 910 738 896V764Q738 750 724 750H538Q524 750 524 736V705'),
  draad('l-scl', '#2c8a45', ['lcd', 'SCL'], ['uno', 'A5'], 'M300 866H254Q240 866 240 880V882Q240 896 254 896H706Q720 896 720 882V778Q720 764 706 764H558Q544 764 544 750V705')];
const SCHEMA = { 1: [], 2: S2, 3: S3, 4: S4, 5: S5, 6: S6, 7: S6, 8: S8 };

/* ---------- Simulatie: dezelfde volgorde als de Arduino-code ----------
   b = bordje: p (pinnen), toon, lcd. Een yield is wachten, in milliseconden. */
const knopIn = function* (b) { yield [1]; return b.in.knop(); };
const meet = function* (b) { yield [10]; return Math.trunc(b.in.cm()); };
const alarm = (metScherm) => function* (b, g) {
  const s = (x, y) => { if (metScherm) b.lcd = [x, y]; }, grens = g[0];
  s('Alarm staat uit', 'Druk op de knop');
  b.p.groen = 1; while (!(yield* knopIn(b))) yield 20; b.p.groen = 0;
  for (let i = 0; i < 10; i++) { s('Ga nu weg!', String(10 - i)); b.p.geel = 1; b.toon = 1000; yield 100; b.p.geel = 0; b.toon = 0; yield 900; }
  s('Alarm staat aan', 'Ik let op...');
  b.p.geel = 1; while ((yield* meet(b)) > grens) yield 100; b.p.geel = 0;
  s('STOP!', 'Wie is daar?');
  b.p.rood = 1; while (!(yield* knopIn(b))) { b.toon = 1500; yield 150; b.toon = 900; yield 150; }
  b.toon = 0; b.p.rood = 0; yield 1000;
};
const SIM = {
  1: function* (b, g) { b.p.L = 1; yield g[0]; b.p.L = 0; yield g[1]; },
  2: function* (b, g) { b.p.rood = 1; yield g[0]; b.p.rood = 0; yield g[1]; },
  3: function* (b, g) { for (const [i, k] of ['rood', 'groen', 'geel'].entries()) { b.p[k] = 1; yield g[i]; b.p[k] = 0; } },
  4: function* (b, g) {
    b.p.groen = 1;
    if (yield* knopIn(b)) { b.p.groen = 0; b.p.geel = 1; yield g[0]; b.p.geel = 0; b.p.rood = 1; yield g[1]; b.p.rood = 0; }
  },
  5: function* (b, g) { if (yield* knopIn(b)) { b.toon = g[0]; yield g[1]; b.toon = g[2]; yield g[3]; b.toon = 0; } },
  6: function* (b, g) {
    const a = yield* meet(b); b.p.rood = b.p.geel = b.p.groen = 0;
    if (a < g[0]) b.p.rood = 1; else if (a < g[1]) b.p.geel = 1; else b.p.groen = 1;
    yield 200;
  },
  7: alarm(false), 8: alarm(true)
};
const nieuwBord = invoer => ({ p: {}, toon: 0, lcd: ['', ''], in: invoer });

/* ---------- Tekenen ---------- */
const X0 = 60, P = 20, PINY = 470;
const RIJ = { j: 104, i: 124, h: 144, g: 164, f: 184, e: 228, d: 248, c: 268, b: 288, a: 308, '+': 352, '-': 372 };
const PINX = { AREF: 232, GND: 252, 13: 272, 12: 292, 11: 312, 10: 332, 9: 352, 8: 372, 7: 404, 6: 424, 5: 444, 4: 464, 3: 484, 2: 504, 1: 524, 0: 544 };
const ONDER = { '5V': 296, 'GND²': 316, GND: 336, A4: 524, A5: 544 };
const MOD = { sensor: { VCC: [700, 500], Trig: [700, 525], Echo: [700, 550], Gnd: [700, 575] }, lcd: { GND: [300, 800], VCC: [300, 822], SDA: [300, 844], SCL: [300, 866] } };
const gat = ([r, k]) => r === 'pin' ? [PINX[k], PINY] : r === 'uno' ? [ONDER[k], 705] : MOD[r] ? MOD[r][k] : [X0 + (k - 1) * P, RIJ[r]];
const railGat = k => k % 6 !== 2;

function breadboard(n) {
  const w = n * 20 + 40;
  let s = `<rect x="30" y="18" width="${w}" height="376" rx="8" fill="#f1f1ec" stroke="#bfc6c2"/><rect x="30" y="198" width="${w}" height="16" fill="#dcdcd4"/>`;
  const lijn = (y, c) => `<line x1="42" x2="${w + 18}" y1="${y}" y2="${y}" stroke="${c}" stroke-width="2"/>`;
  s += lijn(30, '#cf3b32') + lijn(78, '#2b63b8') + lijn(338, '#cf3b32') + lijn(386, '#2b63b8');
  let d = '';
  const h = (x, y) => { d += `M${x - 3.5} ${y - 3.5}h7v7h-7z`; };
  for (let k = 1; k <= n; k++) {
    const x = X0 + (k - 1) * P;
    for (const r of 'jihgfedcba') h(x, RIJ[r]);
    if (railGat(k)) for (const y of [44, 64, RIJ['-'], RIJ['+']]) h(x, y);
    if (k === 1 || k % 5 === 0) s += `<text x="${x}" y="94" text-anchor="middle" font-size="12" fill="#4f5a58">${k}</text><text x="${x}" y="328" text-anchor="middle" font-size="12" fill="#4f5a58">${k}</text>`;
  }
  s += `<path d="${d}" fill="#4b5553"/>`;
  for (const r of 'jihgfedcba') s += `<text x="43" y="${RIJ[r] + 4}" text-anchor="middle" font-size="13" fill="#4f5a58">${r}</text>`;
  /* volgorde zoals op het echte breadboard, met a vooraan en 1 links: rood, blauw, j-f, e-a, rood, blauw */
  for (const [plus, min] of [[44, 64], [RIJ['+'], RIJ['-']]]) s += `<text x="43" y="${plus + 5}" text-anchor="middle" font-size="16" font-weight="700" fill="#cf3b32">+</text><text x="43" y="${min + 6}" text-anchor="middle" font-size="19" font-weight="700" fill="#2b63b8">−</text>`;
  return `<g>${s}</g>`;
}

function uno(gebruikt, onder) {
  let s = '<path d="M48 452H562l14 14V566l-14 14V722a6 6 0 0 1-6 6H48a6 6 0 0 1-6-6V458a6 6 0 0 1 6-6Z" fill="#17687b" stroke="#0d4350" stroke-width="2"/>';
  s += '<rect x="14" y="506" width="92" height="70" rx="4" fill="#c9cfd1" stroke="#7d8789"/><text x="60" y="547" text-anchor="middle" font-size="15" font-weight="700" fill="#374143">USB</text>';
  s += '<rect x="26" y="646" width="86" height="58" rx="5" fill="#202628"/>';
  s += '<rect x="222" y="458" width="162" height="24" rx="3" fill="#1b2022"/><rect x="394" y="458" width="162" height="24" rx="3" fill="#1b2022"/>';
  const rechtop = (x, y, t, g) => (g ? `<rect x="${x - 10}" y="${y}" width="20" height="38" rx="4" fill="#fbeecb"/>` : '') + `<text transform="translate(${x + 4.5} ${y + 33}) rotate(-90)" font-size="13" font-weight="${g ? 700 : 400}" fill="${g ? '#17333a' : '#fff'}">${t}</text>`;
  for (const [n, x] of Object.entries(PINX)) {
    const g = gebruikt.includes(String(n));
    s += `<rect x="${x - 4}" y="${PINY - 4}" width="8" height="8" rx="1" fill="#6d777a"/>`;
    if (n === 'AREF') continue;
    if (n === 'GND') { s += rechtop(x, 486, 'GND', g); continue; }
    if (g) s += `<rect x="${x - 10}" y="486" width="20" height="26" rx="4" fill="#fbeecb"/>`;
    s += `<text x="${x}" y="504" text-anchor="middle" font-size="14" font-weight="${g ? 700 : 400}" fill="${g ? '#17333a' : '#fff'}">${n}</text>`;
  }
  s += '<rect x="206" y="693" width="160" height="24" rx="3" fill="#1b2022"/><rect x="434" y="693" width="120" height="24" rx="3" fill="#1b2022"/>';
  for (let i = 0; i < 8; i++) s += `<rect x="${212 + i * 20}" y="701" width="8" height="8" rx="1" fill="#6d777a"/>`;
  for (let i = 0; i < 6; i++) s += `<rect x="${440 + i * 20}" y="701" width="8" height="8" rx="1" fill="#6d777a"/>`;
  if (onder.length) for (const [n, x] of Object.entries(ONDER)) s += rechtop(x, 652, n.replace('²', ''), onder.includes(n));
  s += '<rect x="286" y="600" width="244" height="44" rx="4" fill="#1b2022"/><circle cx="298" cy="622" r="5" fill="#3a4346"/>';
  s += '<text x="430" y="578" text-anchor="middle" font-size="27" font-weight="700" fill="#fff">UNO</text>';
  s += '<rect x="528" y="536" width="16" height="9" rx="2" fill="#6be07f"/><text x="536" y="560" text-anchor="middle" font-size="12" fill="#fff">ON</text>';
  s += '<g data-lamp="L"><circle class="gloed" cx="272" cy="545" r="28" fill="#ffb52e" fill-opacity=".55"/><rect class="lens" x="263" y="540" width="18" height="10" rx="2" fill="#ffc247" stroke="#fff"/><text x="246" y="551" text-anchor="middle" font-size="16" font-weight="700" fill="#fff">L</text></g>';
  return `<g>${s}</g>`;
}

const banden = ['#d0312d', '#d0312d', '#1c1c1c', '#1c1c1c', '#7a4a21'];
const naamVan = ([r, k]) => r === '-' ? 'blauwe − rij' : r === '+' ? 'rode + rij' : r === 'pin' || r === 'uno' || MOD[r] ? String(k).replace('²', '') : r + k;
/* grote labels bij de uiteinden: enkel zichtbaar bij de stap van nu */
function punten(lijst) {
  return '<g class="punten">' + lijst.map(([plek, kant]) => {
    const [x, y] = gat(plek), l = kant === 'l', midden = plek[0] === 'pin' || plek[0] === 'uno';
    const tx = midden ? x : x + (l ? -16 : 16), ty = plek[0] === 'pin' ? y + 78 : plek[0] === 'uno' ? y - 62 : y + 8;
    return `<circle cx="${x}" cy="${y}" r="11" fill="none" stroke="#fff" stroke-width="7"/><circle cx="${x}" cy="${y}" r="11" fill="none" stroke="#e3a62f" stroke-width="4"/><text x="${tx}" y="${ty}" text-anchor="${midden ? 'middle' : l ? 'end' : 'start'}" font-size="24" font-weight="700" fill="#17333a" stroke="#fff" stroke-width="7" stroke-linejoin="round" paint-order="stroke">${naamVan(plek)}</text>`;
  }).join('') + '</g>';
}
function teken(o) {
  const g = (s, p, extra = '') => `<g class="deel" data-deel="${o.id}" ${extra}>${s}${punten(p)}</g>`;
  if (o.soort === 'draad') {
    const [x1, y1] = gat(o.van), [x2, y2] = gat(o.naar);
    const d = o.route || `M${x1} ${y1}C${x1} ${y1 - 52} ${x2} ${y2 + 96} ${x2} ${y2}`;
    const kant = p => MOD[p[0]] ? 'r' : gat(p)[0] > 560 ? 'l' : 'r';
    return g(`<path d="${d}" fill="none" stroke="#fff" stroke-width="10" stroke-linecap="round"/><path d="${d}" fill="none" stroke="${o.kleur}" stroke-width="6" stroke-linecap="round"/>`, [[o.van, kant(o.van)], [o.naar, kant(o.naar)]]);
  }
  if (o.soort === 'weerstand') {
    const [x, y1] = gat(o.van), [, y2] = gat(o.naar), m = (y1 + y2) / 2;
    let s = `<line x1="${x}" x2="${x}" y1="${y1}" y2="${y2}" stroke="#7f898b" stroke-width="3"/><rect x="${x - 7}" y="${m - 24}" width="14" height="48" rx="5" fill="#79b8d8" stroke="#3f7d9d"/>`;
    banden.forEach((c, i) => { s += `<rect x="${x - 7}" y="${m - 18 + i * 8}" width="14" height="4" fill="${c}"/>`; });
    return g(s, [[o.van, 'r'], [o.naar, 'r']]);
  }
  if (o.soort === 'knop') {
    const [x1] = gat(o.a), [x2] = gat(o.b);
    return g(`<path d="M${x1} 184V228M${x2} 184V228" stroke="#8b9496" stroke-width="4"/><rect x="${x1 - 6}" y="182" width="${x2 - x1 + 12}" height="48" rx="5" fill="#b9c0c2" stroke="#4b5553" stroke-width="2"/><circle class="knopdop" cx="${(x1 + x2) / 2}" cy="206" r="14" fill="#23292b"/>`, [[o.a, 'l'], [o.b, 'r']], 'data-knop');
  }
  if (o.soort === 'zoemer') {
    const [x1, y] = gat(o.a), [x2] = gat(o.b), m = (x1 + x2) / 2;
    return g(`<g class="golven" fill="none" stroke="#e07b28" stroke-width="5" stroke-linecap="round"><path d="M${m - 58} ${y - 28}a48 48 0 0 0 0 56M${m + 58} ${y - 28}a48 48 0 0 1 0 56"/></g><circle cx="${m}" cy="${y}" r="43" fill="#262c2e" stroke="#0f1314" stroke-width="2"/><circle cx="${m}" cy="${y}" r="7" fill="#8b9496"/><text x="${x1 - 1}" y="${y - 12}" text-anchor="middle" font-size="22" font-weight="700" fill="#fff">+</text>`, [[o.a, 'l'], [o.b, 'r']], 'data-zoemer');
  }
  if (o.soort === 'sensor') {
    let s = '<rect x="712" y="440" width="84" height="200" rx="5" fill="#2f62b5" stroke="#1d3f78" stroke-width="2"/>';
    for (const y of [482, 598]) s += `<circle cx="759" cy="${y}" r="31" fill="#cfd5d7" stroke="#6d777a" stroke-width="3"/><circle cx="759" cy="${y}" r="21" fill="#7d8789"/>`;
    for (const [n, [x, y]] of Object.entries(MOD.sensor)) s += `<path d="M${x} ${y}h16" stroke="#8b9496" stroke-width="4"/>`;
    return g(s, Object.keys(MOD.sensor).map(k => [['sensor', k], 'r']));
  }
  let s = '<rect x="312" y="780" width="372" height="108" rx="5" fill="#2c8a55" stroke="#1c5a37" stroke-width="2"/><rect x="334" y="794" width="328" height="80" rx="4" fill="#1c2a6b"/><g data-lcd font-size="25" fill="#eaf4ff"><text class="lcdtekst" x="346" y="826"></text><text class="lcdtekst" x="346" y="860"></text></g>';
  for (const [x, y] of Object.values(MOD.lcd)) s += `<path d="M${x} ${y}h14" stroke="#8b9496" stroke-width="4"/>`;
  return g(s, Object.keys(MOD.lcd).map(k => [['lcd', k], 'r']));
}

function tekening(m) {
  m = +m;
  const s = SCHEMA[m], pak = r => s.filter(o => o.soort === 'draad').flatMap(o => [o.van, o.naar]).filter(p => p[0] === r).map(p => String(p[1]));
  const doos = m === 1 ? '4 440 584 300' : m < 4 ? '4 8 600 732' : m < 6 ? '4 8 782 732' : m < 8 ? '-34 8 840 752' : '-34 8 840 916';
  const titel = m === 1 ? 'Het UNO-bordje, met het lampje L naast de USB-poort' : 'Aansluittekening. De stappen beschrijven elke aansluiting in woorden.';
  const volgorde = ['weerstand', 'led', 'knop', 'sensor', 'lcd', 'draad', 'zoemer'];
  return `<svg viewBox="${doos}" role="img" aria-label="${titel}">${m === 1 ? '' : breadboard(m < 4 ? 26 : 35)}${uno(pak('pin'), pak('uno'))}${volgorde.map(v => s.filter(o => o.soort === v).map(o => o.soort === 'led' ? tekenLed(o) : teken(o)).join('')).join('')}</svg>`;
}
function tekenLed(o) {
  const [xk, y] = gat(o.kort), [xl] = gat(o.lang), c = kleur[o.naam];
  const t = 'font-size="14" font-weight="700" fill="#17333a" stroke="#f1f1ec" stroke-width="5" paint-order="stroke"';
  return `<g class="deel" data-deel="${o.id}" data-lamp="${o.naam}"><circle class="gloed" cx="${xk + 10}" cy="150" r="46" fill="${c}" fill-opacity=".35"/><path d="M${xk + 3} 178V${y}" stroke="#8b9496" stroke-width="3" fill="none"/><path d="M${xk + 17} 178V204L${xl} 212V${y}" stroke="#8b9496" stroke-width="3" fill="none"/><path d="M${xk - 7} 172V144a17 17 0 0 1 34 0V172Z" fill="#fff"/><path class="lens" d="M${xk - 7} 172V144a17 17 0 0 1 34 0V172Z" fill="${c}" stroke="#17333a" stroke-opacity=".5"/><rect x="${xk - 7}" y="170" width="38" height="9" rx="2" fill="${c}" stroke="#17333a" stroke-opacity=".5"/><text x="${xk - 13}" y="206" text-anchor="end" ${t}>kort</text><text x="${xl + 9}" y="206" ${t}>lang</text>${punten([[o.kort, 'l'], [o.lang, 'r']])}</g>`;
}

const icoon = {
  uno: '<rect x="4" y="10" width="34" height="24" rx="3" fill="#17687b"/><rect x="1" y="15" width="8" height="8" fill="#c9cfd1"/><rect x="14" y="12" width="21" height="4" fill="#1b2022"/><rect x="18" y="26" width="16" height="5" fill="#1b2022"/>',
  usb: '<path d="M8 32C8 12 34 34 34 10" fill="none" stroke="#2b63b8" stroke-width="4"/><rect x="3" y="28" width="10" height="11" rx="2" fill="#7d8789"/><rect x="29" y="3" width="10" height="11" rx="2" fill="#7d8789"/>',
  bord: '<rect x="2" y="9" width="38" height="25" rx="3" fill="#f1f1ec" stroke="#8b9496"/><path d="M6 14h30M6 18h30M6 25h30M6 29h30" stroke="#4b5553" stroke-width="2" stroke-dasharray="2 3"/>',
  draad: '<path d="M6 34C6 4 36 38 36 8" fill="none" stroke="#d9483b" stroke-width="4" stroke-linecap="round"/>',
  fm: '<path d="M8 34C8 6 34 38 34 14" fill="none" stroke="#2c8a45" stroke-width="4"/><rect x="29" y="2" width="10" height="14" rx="2" fill="#23292b"/><path d="M8 33v7" stroke="#8b9496" stroke-width="3"/>',
  weerstand: '<path d="M2 21h38" stroke="#7f898b" stroke-width="2"/><rect x="9" y="14" width="24" height="14" rx="5" fill="#79b8d8"/><path d="M13 14v14M17 14v14" stroke="#d0312d" stroke-width="2.5"/><path d="M21 14v14M25 14v14" stroke="#1c1c1c" stroke-width="2.5"/><path d="M30 14v14" stroke="#7a4a21" stroke-width="2.5"/>',
  knop: '<rect x="8" y="8" width="26" height="26" rx="3" fill="#b9c0c2" stroke="#4b5553"/><circle cx="21" cy="21" r="8" fill="#23292b"/>',
  zoemer: '<circle cx="21" cy="19" r="16" fill="#262c2e"/><circle cx="21" cy="19" r="3" fill="#8b9496"/>',
  sensor: '<rect x="1" y="9" width="40" height="22" rx="2" fill="#2f62b5"/><circle cx="11" cy="20" r="8" fill="#cfd5d7"/><circle cx="31" cy="20" r="8" fill="#cfd5d7"/><path d="M17 31v6M20 31v6M23 31v6M26 31v6" stroke="#8b9496" stroke-width="1.6"/>',
  lcd: '<rect x="1" y="10" width="40" height="22" rx="2" fill="#2c8a55"/><rect x="5" y="14" width="32" height="14" fill="#1c2a6b"/>'
};
for (const k in kleur) icoon['led-' + k] = `<path d="M17 24v14M25 24v10" stroke="#8b9496" stroke-width="2.5"/><path d="M12 22V13a9 9 0 0 1 18 0v9Z" fill="${kleur[k]}"/><rect x="11" y="21" width="21" height="4" fill="${kleur[k]}"/>`;

/* ---------- Code kleuren, met invulvakjes: [[waarde|uitleg|min|max]] ---------- */
const VAK = /\[\[(\d+)\|([^\]|]+)(?:\|(\d+)\|(\d+))?\]\]/g;
const KW = 'void|int|long|bool|return|if|else|while|for|String|INPUT_PULLUP|INPUT|OUTPUT|HIGH|LOW|LED_BUILTIN';
const FN = 'setup|loop|pinMode|digitalWrite|digitalRead|delayMicroseconds|delay|tone|noTone|pulseIn|meetAfstand|schrijf';
const KNIP = new RegExp(`(\\/\\/.*|"[^"]*"|\\[\\[[^\\]]+\\]\\]|#include|\\b(?:${KW}|${FN}|0x27|\\d+)\\b)`, 'g');
function kleurCode(t) {
  const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');
  return t.split(KNIP).map(d => {
    const v = /^\[\[(\d+)\|([^\]|]+)(?:\|(\d+)\|(\d+))?\]\]$/.exec(d);
    if (v) return `<input type="number" min="${v[3] || 50}" max="${v[4] || 20000}" value="${v[1]}" aria-label="${v[2]}">`;
    const k = /^\/\//.test(d) ? 'op' : new RegExp(`^(${KW}|#include)$`).test(d) ? 'kw' : new RegExp(`^(${FN})$`).test(d) ? 'fn' : /^("|0x|\d+$)/.test(d) ? 'nu' : '';
    return k ? `<span class="t-${k}">${esc(d)}</span>` : esc(d);
  }).join('');
}
const codeHtml = bron => bron.split('\n').map((r, i) => `<span class="regel" data-n="${i + 1}">${kleurCode(r)}</span>`).join('');

/* volledige code van een uitdaging: {{nr:waarde}} volgt het gele vakje van de missie, nieuwe regels worden aangeduid */
const VOLVAK = /\{\{(\d+):(\d+)\}\}/g;
const volHtml = (bron, nieuw) => {
  const v = [...bron.matchAll(VOLVAK)];
  return bron.replace(VOLVAK, (_, i) => `9999${i}`).split('\n').map((r, i) => `<span class="vregel${nieuw.includes(i + 1) ? ' nieuw' : ''}">${kleurCode(r) || ' '}</span>`).join('')
    .replace(/<span class="t-nu">9999(\d+)<\/span>/g, (_, i) => `<span class="t-nu" data-volgt="${i}">${v.find(q => q[1] === i)[2]}</span>`);
};
root.GIDS = { VOLVAK, volHtml, SCHEMA, SIM, VAK, nieuwBord, railGat, tekening, icoon, codeHtml };
if (typeof document === 'undefined') return;

/* ================= Pagina ================= */
const $ = (s, e = document) => e.querySelector(s), $$ = (s, e = document) => [...e.querySelectorAll(s)];
const bewaar = {
  lees(k) { try { return localStorage.getItem('gids-' + k); } catch (e) { return null; } },
  zet(k, v) { try { v ? localStorage.setItem('gids-' + k, v) : localStorage.removeItem('gids-' + k); } catch (e) { /* bewaren lukt niet: de gids werkt gewoon verder */ } }
};
const rustig = matchMedia('(prefers-reduced-motion: reduce)').matches;
const pagina = document.body.dataset.pagina;

/* ---------- Eén stap tegelijk ---------- */
const stappen = $$('.stap'), delen = $$('.deel-blok'), bouwSvg = $('.bouw svg'), balk = $('.nu-balk');
const isKlaar = li => $('input[type=checkbox]', li).checked;
const PLEK = { gids: 'Kijk in deze gids', bord: 'Werk aan je bordje', arduino: 'Ga naar Arduino' };
let huidig = null, naKlaar = !!bewaar.lees('klaar-' + pagina);

function toonTekening() {
  if (!bouwSvg) return;
  const status = {};
  stappen.forEach(li => (li.dataset.deel || '').split(' ').filter(Boolean).forEach(d => { status[d] = li === huidig ? 'nu' : isKlaar(li) ? 'klaar' : 'straks'; }));
  $$('.deel', bouwSvg).forEach(d => { const s = status[d.dataset.deel]; d.classList.toggle('kijk', s === 'nu'); d.classList.toggle('straks', s === 'straks'); });
  bouwSvg.classList.toggle('zoek', !!huidig && !!huidig.dataset.deel);
}
function ververs() {
  huidig = stappen.find(li => !isKlaar(li)) || null;
  stappen.forEach(li => { li.classList.toggle('klaar', isKlaar(li)); li.classList.toggle('nu', li === huidig); if (li === huidig) li.setAttribute('aria-current', 'step'); else li.removeAttribute('aria-current'); });
  let open = true;
  delen.forEach(d => {
    const mijn = $$('.stap', d), rest = mijn.filter(li => !isKlaar(li)).length;
    d.classList.toggle('dicht', !open && !naKlaar && !d.dataset.open);
    d.classList.toggle('af', mijn.length > 0 && rest === 0);
    const v = $('.vorige-rest', d); if (v) v.textContent = open ? '' : 'Eerst het vorige deel afwerken. Vink daar alle stappen af.';
    if (rest) open = false;
  });
  const kop = $('.codekop [data-kopieer]'); if (kop) kop.hidden = !!huidig && !naKlaar && !huidig.closest('#deel-arduino');
  document.body.classList.toggle('bezig', !!huidig && !naKlaar);
  toonTekening(); toonBalk();
}
function toonBalk() {
  if (!balk) return;
  if (!huidig || naKlaar) { balk.hidden = true; return; }
  const r = huidig.getBoundingClientRect();
  balk.hidden = r.top < innerHeight - 90 && r.bottom > 60;
  const d = huidig.closest('.deel-blok'), mijn = $$('.stap', d);
  $('span', balk).textContent = `Jij bent bij: ${$('h2', d).textContent}, stap ${mijn.indexOf(huidig) + 1} van ${mijn.length}`;
}
const naarHuidig = () => { if (huidig) huidig.scrollIntoView({ block: innerWidth <= 860 && huidig.closest('.bouw') ? 'start' : 'center', behavior: rustig ? 'auto' : 'smooth' }); };
function vink(li, aan, spring) {
  const i = $('input[type=checkbox]', li); i.checked = aan; bewaar.zet(`${pagina}-v2-${stappen.indexOf(li)}`, aan ? '1' : '');
  ververs();
  if (spring && aan) { if (huidig) { naarHuidig(); const f = $('button,input', huidig); if (f) f.focus({ preventScroll: true }); } else { const e = $('.einde'); if (e) e.scrollIntoView({ block: 'center', behavior: rustig ? 'auto' : 'smooth' }); } }
}
stappen.forEach((li, i) => {
  const v = $('input[type=checkbox]', li);
  v.checked = naKlaar || !!bewaar.lees(`${pagina}-v2-${i}`);
  v.addEventListener('change', () => vink(li, v.checked, false));
  const k = $('[data-gedaan]', li); if (k) k.addEventListener('click', () => vink(li, true, true));
  /* vraagje: enkel het juiste antwoord brengt je verder */
  $$('[data-antwoord]', li).forEach(a => a.addEventListener('click', () => {
    const goed = a.dataset.antwoord === 'goed', u = $('.oordeel', li);
    u.textContent = goed ? 'Juist!' : a.dataset.antwoord; u.classList.toggle('goed', goed);
    if (goed) setTimeout(() => vink(li, true, true), 700);
  }));
});
delen.forEach(d => { const o = $('.toch-open', d); if (o) o.addEventListener('click', () => { d.dataset.open = '1'; ververs(); }); });
if (balk) { $('button', balk).addEventListener('click', naarHuidig); addEventListener('scroll', toonBalk, { passive: true }); addEventListener('resize', toonBalk); }

/* ---------- Code: invulvakjes, kopiëren, uitleg ---------- */
const blok = $('.codeblok'), vakjes = blok ? $$('pre input', blok) : [];
const getal = i => Math.min(+i.max, Math.max(+i.min, Math.round(+i.value) || +i.defaultValue));
vakjes.forEach(i => i.addEventListener('change', () => { i.value = getal(i); }));
async function kopieer(knop, tekst) {
  let ok = false; const naam = knop.dataset.naam = knop.dataset.naam || knop.textContent;
  try { await navigator.clipboard.writeText(tekst); ok = true; } catch (e) {
    const t = document.createElement('textarea'); t.value = tekst; document.body.append(t); t.select();
    try { ok = document.execCommand('copy'); } catch (f) { ok = false; } t.remove(); knop.focus();
  }
  knop.textContent = ok ? 'Gekopieerd!' : 'Lukt niet: selecteer de code zelf';
  setTimeout(() => { knop.textContent = naam; }, 2500);
  return ok;
}
$$('[data-kopieer]').forEach(knop => knop.addEventListener('click', async () => {
  let n = 0;
  const ok = await kopieer(knop, $('script', blok).textContent.trim().replace(VAK, () => getal(vakjes[n++])) + '\n');
  const li = knop.closest('.stap'); if (ok && li && !isKlaar(li)) setTimeout(() => vink(li, true, true), 700);
}));
$$('[data-kopieer-vol]').forEach(knop => knop.addEventListener('click', () => {
  kopieer(knop, $('script', knop.closest('.volcode')).textContent.trim().replace(VOLVAK, (_, i) => getal(vakjes[i])) + '\n');
}));
const volg = () => $$('[data-volgt]').forEach(s => { s.textContent = getal(vakjes[s.dataset.volgt]); });
vakjes.forEach(i => i.addEventListener('input', volg)); if (vakjes.length) volg();
$$('.uitleg li').forEach(li => {
  const [a, b] = li.dataset.regels.split('-').map(Number);
  const wijs = aan => $$('.regel').forEach(r => { const n = +r.dataset.n; if (n >= a && n <= (b || a)) r.classList.toggle('kijk', aan); });
  li.addEventListener('mouseenter', () => wijs(true)); li.addEventListener('mouseleave', () => wijs(false));
});

/* ---------- Test op het scherm ---------- */
let geluid = null;
function toonHz(hz) {
  if (!geluid) return;
  geluid.osc.frequency.setValueAtTime(hz || 440, geluid.ctx.currentTime);
  geluid.vol.gain.setValueAtTime(hz ? 0.035 : 0, geluid.ctx.currentTime);
}
function speel(svg, m, waarden, invoer) {
  let klok, loopt = true; const b = nieuwBord(invoer); let gen = SIM[m](b, waarden()), vorig = null;
  const beeld = () => {
    $$('[data-lamp]', svg).forEach(l => l.classList.toggle('aan', !!b.p[l.dataset.lamp]));
    const z = $('[data-zoemer]', svg); if (z) z.classList.toggle('klinkt', !!b.toon);
    $$('.lcdtekst', svg).forEach((t, i) => { t.textContent = b.lcd[i]; });
    if (b.toon !== vorig) { toonHz(b.toon); vorig = b.toon; }
  };
  const tik = () => {
    if (!loopt) return;
    let r = gen.next(invoer), rondes = 0;
    while (r.done && rondes++ < 3) { gen = SIM[m](b, waarden()); r = gen.next(); }
    beeld(); klok = setTimeout(tik, Array.isArray(r.value) ? r.value[0] : r.value);
  };
  tik();
  return () => { loopt = false; clearTimeout(klok); b.p = {}; b.toon = 0; b.lcd = ['', '']; beeld(); };
}
const simKnop = $('[data-sim]');
if (simKnop) {
  const m = simKnop.dataset.sim, svg = $('.speel svg'), druk = $('[data-druk]'), ver = $('[data-ver]'); let stop = null, in1 = false, los;
  const zet = aan => { clearTimeout(los); if (aan) { in1 = true; svg.classList.add('gedrukt'); } else los = setTimeout(() => { in1 = false; svg.classList.remove('gedrukt'); }, 350); };
  const start = () => {
    if (+m >= 5 && !geluid && root.AudioContext) { const ctx = new AudioContext(), osc = ctx.createOscillator(), vol = ctx.createGain(); osc.type = 'square'; vol.gain.value = 0; osc.connect(vol).connect(ctx.destination); osc.start(); geluid = { ctx, osc, vol }; }
    stop = speel(svg, m, () => vakjes.map(getal), { knop: () => in1, cm: () => ver ? +ver.value : 400 });
    simKnop.textContent = 'Stop de test';
  };
  simKnop.addEventListener('click', () => { if (stop) { stop(); stop = null; simKnop.textContent = 'Test op het scherm'; } else start(); });
  if (druk) {
    druk.addEventListener('pointerdown', () => { if (!stop) start(); zet(true); });
    ['pointerup', 'pointerleave', 'pointercancel'].forEach(e => druk.addEventListener(e, () => { if (in1) zet(false); }));
    druk.addEventListener('keydown', e => { if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) { if (!stop) start(); zet(true); } });
    druk.addEventListener('keyup', () => zet(false));
  }
  if (ver) { const t = () => { $('[data-cm]').textContent = ver.value + ' cm'; }; ver.addEventListener('input', () => { if (!stop) start(); t(); }); t(); }
}
const held = $('.held svg'); if (held && !rustig) speel(held, 1, () => [900, 900], {});

/* ---------- Einde en voortgang ---------- */
const einde = $('.einde');
if (einde) {
  const ja = $('[data-klaar]', einde), nee = $('[data-nee]', einde), zoek = $('.zoekhulp', einde), toon = () => {
    einde.classList.toggle('klaar', naKlaar); $('h2', einde).textContent = naKlaar ? einde.dataset.goed : einde.dataset.vraag;
    ja.hidden = naKlaar; if (nee) nee.hidden = naKlaar; $('.verder', einde).hidden = !naKlaar; $('.opnieuw', einde).hidden = !naKlaar && !stappen.some(isKlaar);
  };
  ja.addEventListener('click', () => { naKlaar = true; bewaar.zet('klaar-' + pagina, '1'); if (zoek) zoek.hidden = true; toon(); ververs(); });
  if (nee) nee.addEventListener('click', () => { zoek.hidden = false; zoek.scrollIntoView({ block: 'nearest' }); });
  $('.opnieuw', einde).addEventListener('click', () => { naKlaar = false; bewaar.zet('klaar-' + pagina, ''); stappen.forEach((li, i) => { $('input[type=checkbox]', li).checked = false; bewaar.zet(`${pagina}-v2-${i}`, ''); }); toon(); ververs(); scrollTo(0, 0); });
  toon();
}
if (stappen.length) { document.body.classList.add('stap-voor-stap'); ververs(); }
$$('.route li[data-id]').forEach(li => { if (bewaar.lees('klaar-' + li.dataset.id)) { li.classList.add('klaar'); $('.led', li).insertAdjacentHTML('beforeend', '<span class="onzichtbaar"> (klaar)</span>'); } });
const verder = $('[data-verder]');
if (verder) {
  const v = $$('.route li[data-id]').find(li => !li.classList.contains('klaar'));
  if (v) { verder.href = $('a', v).getAttribute('href'); if ($('.route li.klaar')) verder.textContent = 'Ga verder: ' + $('a', v).textContent; }
}
})(typeof globalThis !== 'undefined' ? globalThis : this);
