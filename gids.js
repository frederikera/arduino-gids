/* Alles draait lokaal: geen internet, geen account, geen externe diensten. */
(function (root) {
'use strict';

/* ---------- Aansluitingen: één bron voor de tekening én voor de test ---------- */
const kleur = { rood: '#e2362c', geel: '#f4c51c', groen: '#2fa84f' };
function lamp(naam, pin, col, draadkleur) {
  return [
    { id: 'led-' + naam, soort: 'led', naam, kort: ['e', col], lang: ['e', col + 1] },
    { id: 'r-' + naam, soort: 'weerstand', van: ['c', col], naar: ['-', col] },
    { id: 'd-' + naam, soort: 'draad', kleur: draadkleur, van: ['pin', pin], naar: ['a', col + 1] }
  ];
}
const gnd = { id: 'gnd', soort: 'draad', kleur: '#23292b', van: ['pin', 'GND'], naar: ['-', 3] };
const SCHEMA = {
  1: [],
  2: [gnd, ...lamp('rood', 10, 5, '#d9483b')],
  3: [gnd, ...lamp('rood', 10, 5, '#d9483b'), ...lamp('geel', 9, 12, '#d99a11'), ...lamp('groen', 8, 19, '#2c8a45')]
};

/* ---------- Simulatie: dezelfde volgorde als de Arduino-code ---------- */
const SIM = {
  1: g => [[['L'], g[0]], [[], g[1]]],
  2: g => [[['rood'], g[0]], [[], g[1]]],
  3: g => [[['rood'], g[0]], [['groen'], g[1]], [['geel'], g[2]]]
};

/* ---------- Tekenen ---------- */
const X0 = 60, P = 20;
const RIJ = { j: 104, i: 124, h: 144, g: 164, f: 184, e: 228, d: 248, c: 268, b: 288, a: 308, '-': 352, '+': 372 };
const PINX = { AREF: 232, GND: 252, 13: 272, 12: 292, 11: 312, 10: 332, 9: 352, 8: 372, 7: 404, 6: 424, 5: 444, 4: 464, 3: 484, 2: 504, 1: 524, 0: 544 };
const PINY = 470;
const gat = ([r, k]) => r === 'pin' ? [PINX[k], PINY] : [X0 + (k - 1) * P, RIJ[r]];
const railGat = k => k % 6 !== 2;

function breadboard() {
  let s = '<rect x="30" y="18" width="560" height="376" rx="8" fill="#f1f1ec" stroke="#bfc6c2"/>';
  s += '<rect x="30" y="198" width="560" height="16" fill="#dcdcd4"/>';
  const lijn = (y, c) => `<line x1="42" x2="578" y1="${y}" y2="${y}" stroke="${c}" stroke-width="2"/>`;
  s += lijn(30, '#2b63b8') + lijn(78, '#cf3b32') + lijn(338, '#2b63b8') + lijn(386, '#cf3b32');
  const h = (x, y) => `<rect x="${x - 3.5}" y="${y - 3.5}" width="7" height="7" rx="1.5" fill="#4b5553"/>`;
  for (let k = 1; k <= 26; k++) {
    const x = X0 + (k - 1) * P;
    for (const r of 'jihgfedcba') s += h(x, RIJ[r]);
    if (railGat(k)) for (const y of [44, 64, RIJ['-'], RIJ['+']]) s += h(x, y);
    if (k === 1 || k % 5 === 0) s += `<text x="${x}" y="94" text-anchor="middle" font-size="11" fill="#4f5a58">${k}</text><text x="${x}" y="328" text-anchor="middle" font-size="11" fill="#4f5a58">${k}</text>`;
  }
  for (const r of 'jihgfedcba') s += `<text x="43" y="${RIJ[r] + 4}" text-anchor="middle" font-size="12" fill="#4f5a58">${r}</text>`;
  s += `<text x="43" y="${RIJ['-'] + 6}" text-anchor="middle" font-size="19" font-weight="700" fill="#2b63b8">−</text><text x="43" y="${RIJ['+'] + 5}" text-anchor="middle" font-size="16" font-weight="700" fill="#cf3b32">+</text>`;
  return `<g class="deel" data-deel="bord">${s}</g>`;
}

function uno(gebruikt) {
  let s = '<path d="M48 452H562l14 14V566l-14 14V722a6 6 0 0 1-6 6H48a6 6 0 0 1-6-6V458a6 6 0 0 1 6-6Z" fill="#17687b" stroke="#0d4350" stroke-width="2"/>';
  s += '<rect x="14" y="506" width="92" height="70" rx="4" fill="#c9cfd1" stroke="#7d8789"/><text x="60" y="547" text-anchor="middle" font-size="15" font-weight="700" fill="#374143">USB</text>';
  s += '<rect x="26" y="646" width="86" height="58" rx="5" fill="#202628"/>';
  s += '<rect x="222" y="458" width="162" height="24" rx="3" fill="#1b2022"/><rect x="394" y="458" width="162" height="24" rx="3" fill="#1b2022"/>';
  for (const [n, x] of Object.entries(PINX)) {
    const g = gebruikt.includes(String(n));
    s += `<rect x="${x - 4}" y="${PINY - 4}" width="8" height="8" rx="1" fill="#6d777a"/>`;
    if (n === 'AREF') continue;
    if (g) s += `<rect x="${x - 10}" y="486" width="20" height="${n === 'GND' ? 38 : 26}" rx="4" fill="#fbeecb"/>`;
    s += n === 'GND'
      ? `<text transform="translate(${x + 4.5} 519) rotate(-90)" font-size="13" font-weight="${g ? 700 : 400}" fill="${g ? '#17333a' : '#fff'}">GND</text>`
      : `<text x="${x}" y="504" text-anchor="middle" font-size="13" font-weight="${g ? 700 : 400}" fill="${g ? '#17333a' : '#fff'}">${n}</text>`;
  }
  s += '<rect x="196" y="694" width="180" height="22" rx="3" fill="#1b2022"/><rect x="432" y="694" width="124" height="22" rx="3" fill="#1b2022"/>';
  s += '<rect x="286" y="622" width="244" height="46" rx="4" fill="#1b2022"/><circle cx="298" cy="645" r="5" fill="#3a4346"/>';
  s += '<text x="430" y="586" text-anchor="middle" font-size="27" font-weight="700" fill="#fff">UNO</text>';
  s += '<rect x="528" y="536" width="16" height="9" rx="2" fill="#6be07f"/><text x="536" y="560" text-anchor="middle" font-size="12" fill="#fff">ON</text>';
  s += '<g data-lamp="L"><circle class="gloed" cx="272" cy="545" r="28" fill="#ffb52e" fill-opacity=".55"/><rect class="lens" x="263" y="540" width="18" height="10" rx="2" fill="#ffc247" stroke="#fff"/><text x="246" y="551" text-anchor="middle" font-size="16" font-weight="700" fill="#fff">L</text></g>';
  return `<g class="deel" data-deel="uno">${s}</g>`;
}

const banden = ['#d0312d', '#d0312d', '#1c1c1c', '#1c1c1c', '#7a4a21'];
function teken(o) {
  const g = (s, extra = '') => `<g class="deel" data-deel="${o.id}" ${extra}>${s}</g>`;
  if (o.soort === 'draad') {
    const [x1, y1] = gat(o.van), [x2, y2] = gat(o.naar);
    const d = `M${x1} ${y1}C${x1} ${y1 - 52} ${x2} ${y2 + 96} ${x2} ${y2}`;
    return g(`<path d="${d}" fill="none" stroke="#fff" stroke-width="10" stroke-linecap="round"/><path d="${d}" fill="none" stroke="${o.kleur}" stroke-width="6" stroke-linecap="round"/>`);
  }
  if (o.soort === 'weerstand') {
    const [x, y1] = gat(o.van), [, y2] = gat(o.naar), m = (y1 + y2) / 2;
    let s = `<line x1="${x}" x2="${x}" y1="${y1}" y2="${y2}" stroke="#7f898b" stroke-width="3"/><rect x="${x - 7}" y="${m - 24}" width="14" height="48" rx="5" fill="#79b8d8" stroke="#3f7d9d"/>`;
    banden.forEach((c, i) => s += `<rect x="${x - 7}" y="${m - 18 + i * 8}" width="14" height="4" fill="${c}"/>`);
    return g(s);
  }
  const [xk, y] = gat(o.kort), [xl] = gat(o.lang), c = kleur[o.naam];
  return g(`<circle class="gloed" cx="${xk + 10}" cy="150" r="46" fill="${c}" fill-opacity=".35"/>
    <path d="M${xk + 3} 178V${y}" stroke="#8b9496" stroke-width="3" fill="none"/><path d="M${xk + 17} 178V204L${xl} 212V${y}" stroke="#8b9496" stroke-width="3" fill="none"/>
    <path d="M${xk - 7} 172V144a17 17 0 0 1 34 0V172Z" fill="#fff"/><path class="lens" d="M${xk - 7} 172V144a17 17 0 0 1 34 0V172Z" fill="${c}" stroke="#17333a" stroke-opacity=".5"/>
    <rect x="${xk - 7}" y="170" width="38" height="9" rx="2" fill="${c}" stroke="#17333a" stroke-opacity=".5"/>
    <text x="${xk - 13}" y="206" text-anchor="end" font-size="14" font-weight="700" fill="#17333a" stroke="#f1f1ec" stroke-width="5" paint-order="stroke">kort</text><text x="${xl + 9}" y="206" font-size="14" font-weight="700" fill="#17333a" stroke="#f1f1ec" stroke-width="5" paint-order="stroke">lang</text>`, `data-lamp="${o.naam}"`);
}

function tekening(m) {
  const s = SCHEMA[m];
  const pins = s.filter(o => o.soort === 'draad').map(o => String(o.van[1]));
  const doos = m == 1 ? '4 440 584 300' : '4 8 600 732';
  const titel = m == 1 ? 'Het UNO-bordje, met het lampje L naast de USB-poort' : 'Aansluittekening: het UNO-bordje onderaan en het breadboard bovenaan. De stappen beschrijven elke aansluiting.';
  const volgorde = ['weerstand', 'led', 'draad'];
  return `<svg viewBox="${doos}" role="img" aria-label="${titel}">${m == 1 ? '' : breadboard()}${uno(pins)}${volgorde.map(v => s.filter(o => o.soort === v).map(teken).join('')).join('')}</svg>`;
}

const icoon = {
  uno: '<rect x="4" y="10" width="34" height="24" rx="3" fill="#17687b"/><rect x="1" y="15" width="8" height="8" fill="#c9cfd1"/><rect x="14" y="12" width="21" height="4" fill="#1b2022"/><rect x="18" y="26" width="16" height="5" fill="#1b2022"/>',
  usb: '<path d="M8 32C8 12 34 34 34 10" fill="none" stroke="#2b63b8" stroke-width="4"/><rect x="3" y="28" width="10" height="11" rx="2" fill="#7d8789"/><rect x="29" y="3" width="10" height="11" rx="2" fill="#7d8789"/>',
  bord: '<rect x="2" y="9" width="38" height="25" rx="3" fill="#f1f1ec" stroke="#8b9496"/><path d="M6 14h30M6 18h30M6 25h30M6 29h30" stroke="#4b5553" stroke-width="2" stroke-dasharray="2 3"/>',
  draad: '<path d="M6 34C6 4 36 38 36 8" fill="none" stroke="#d9483b" stroke-width="4" stroke-linecap="round"/>',
  weerstand: '<path d="M2 21h38" stroke="#7f898b" stroke-width="2"/><rect x="9" y="14" width="24" height="14" rx="5" fill="#79b8d8"/><path d="M13 14v14M17 14v14" stroke="#d0312d" stroke-width="2.5"/><path d="M21 14v14M25 14v14" stroke="#1c1c1c" stroke-width="2.5"/><path d="M30 14v14" stroke="#7a4a21" stroke-width="2.5"/>'
};
for (const k in kleur) icoon['led-' + k] = `<path d="M17 24v14M25 24v10" stroke="#8b9496" stroke-width="2.5"/><path d="M12 22V13a9 9 0 0 1 18 0v9Z" fill="${kleur[k]}"/><rect x="11" y="21" width="21" height="4" fill="${kleur[k]}"/>`;

/* ---------- Code kleuren, met invulvakjes ---------- */
function kleurCode(t) {
  const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');
  return t.split(/(\/\/.*|\[\[\d+\|[^\]]+\]\]|\b(?:void|int|OUTPUT|HIGH|LOW|LED_BUILTIN)\b|\b(?:setup|loop|pinMode|digitalWrite|delay)\b|\b\d+\b)/g).map(d => {
    const v = d.match(/^\[\[(\d+)\|(.+)\]\]$/);
    if (v) return `<input type="number" min="50" max="20000" step="50" value="${v[1]}" aria-label="${v[2]}">`;
    const k = /^\/\//.test(d) ? 'op' : /^(void|int|OUTPUT|HIGH|LOW|LED_BUILTIN)$/.test(d) ? 'kw' : /^(setup|loop|pinMode|digitalWrite|delay)$/.test(d) ? 'fn' : /^\d+$/.test(d) ? 'nu' : '';
    return k ? `<span class="t-${k}">${esc(d)}</span>` : esc(d);
  }).join('');
}
const codeHtml = bron => bron.split('\n').map((r, i) => `<span class="regel" data-n="${i + 1}">${kleurCode(r)}</span>`).join('');

root.GIDS = { SCHEMA, SIM, railGat, tekening, icoon, codeHtml };
if (typeof document === 'undefined') return;

/* ---------- Pagina ---------- */
const $ = (s, e = document) => e.querySelector(s), $$ = (s, e = document) => [...e.querySelectorAll(s)];
const bewaar = {
  lees(k) { try { return localStorage.getItem('gids-' + k); } catch (e) { return null; } },
  zet(k, v) { try { v ? localStorage.setItem('gids-' + k, v) : localStorage.removeItem('gids-' + k); } catch (e) { /* bewaren lukt niet: de gids werkt gewoon verder */ } }
};
const rustig = matchMedia('(prefers-reduced-motion: reduce)').matches;

/* stappen: afvinken en aanwijzen in de tekening */
const pagina = document.body.dataset.pagina;
$$('.stappen li').forEach((li, i) => {
  const vink = $('input', li), sleutel = pagina + '-stap-' + i;
  if (vink) { vink.checked = !!bewaar.lees(sleutel); vink.addEventListener('change', () => bewaar.zet(sleutel, vink.checked ? '1' : '')); }
  const doel = (li.dataset.deel || '').split(' ').filter(Boolean), svg = $('.bouw svg');
  if (!doel.length || !svg) return;
  const wijs = aan => {
    svg.classList.toggle('zoek', aan); li.classList.toggle('kijk', aan);
    $$('.deel', svg).forEach(d => d.classList.toggle('kijk', aan && (doel.includes(d.dataset.deel) || ['bord', 'uno'].includes(d.dataset.deel))));
  };
  li.addEventListener('mouseenter', () => wijs(true)); li.addEventListener('mouseleave', () => wijs(false));
  li.addEventListener('focusin', () => wijs(true)); li.addEventListener('focusout', () => wijs(false));
});

/* code met invulvakjes */
const getal = i => Math.min(20000, Math.max(50, Math.round(+i.value) || +i.defaultValue));
$$('.codeblok').forEach(blok => {
  const bron = $('script', blok).textContent.trim(), pre = $('pre', blok);
  $$('input', pre).forEach(i => i.addEventListener('change', () => { i.value = getal(i); }));
  const knop = $('[data-kopieer]', blok);
  knop.addEventListener('click', async () => {
    const vakjes = $$('input', pre); let n = 0;
    const tekst = bron.replace(/\[\[\d+\|[^\]]+\]\]/g, () => getal(vakjes[n++])) + '\n';
    let ok = false;
    try { await navigator.clipboard.writeText(tekst); ok = true; } catch (e) {
      const t = document.createElement('textarea'); t.value = tekst; document.body.append(t); t.select();
      try { ok = document.execCommand('copy'); } catch (f) { ok = false; } t.remove(); knop.focus();
    }
    knop.textContent = ok ? 'Gekopieerd' : 'Lukt niet: selecteer de code zelf';
    setTimeout(() => { knop.textContent = 'Kopieer de code'; }, 2500);
  });
});
$$('.uitleg li').forEach(li => {
  const [a, b] = li.dataset.regels.split('-').map(Number);
  const wijs = aan => $$('.regel').forEach(r => { const n = +r.dataset.n; if (n >= a && n <= (b || a)) r.classList.toggle('kijk', aan); });
  li.addEventListener('mouseenter', () => wijs(true)); li.addEventListener('mouseleave', () => wijs(false));
});

/* simulatie */
function speel(svg, stappen) {
  let klok, i = 0;
  const licht = aan => $$('[data-lamp]', svg).forEach(l => l.classList.toggle('aan', aan.includes(l.dataset.lamp)));
  const tik = () => { const s = stappen(); const [aan, ms] = s[i % s.length]; i++; licht(aan); klok = setTimeout(tik, ms); };
  tik();
  return () => { clearTimeout(klok); licht([]); };
}
const simKnop = $('[data-sim]');
if (simKnop) {
  const m = simKnop.dataset.sim, svg = $('.speel svg'); let stop = null;
  simKnop.addEventListener('click', () => {
    if (stop) { stop(); stop = null; } else stop = speel(svg, () => SIM[m]($$('.codeblok pre input').map(getal)));
    simKnop.textContent = stop ? 'Stop de test' : 'Test op het scherm';
  });
}
const held = $('.held svg'); if (held && !rustig) speel(held, () => SIM[1]([900, 900]));

/* voortgang */
const einde = $('.einde');
if (einde) {
  const k = $('[data-klaar]', einde), toon = () => {
    const ok = !!bewaar.lees('klaar-' + pagina); einde.classList.toggle('klaar', ok);
    k.textContent = ok ? 'Gelukt! Toch niet klaar?' : k.dataset.klaar; $('.verder', einde).hidden = !ok;
  };
  let nu = !!bewaar.lees('klaar-' + pagina);
  k.addEventListener('click', () => { nu = !nu; bewaar.zet('klaar-' + pagina, nu ? '1' : ''); toon(); if (nu) { einde.classList.add('klaar'); $('.verder', einde).hidden = false; } });
  toon();
}
$$('.route li[data-id]').forEach(li => { if (bewaar.lees('klaar-' + li.dataset.id)) { li.classList.add('klaar'); $('.led', li).insertAdjacentHTML('beforeend', '<span style="position:absolute;left:-9999px"> (klaar)</span>'); } });
const verder = $('[data-verder]');
if (verder) {
  const v = $$('.route li[data-id]').find(li => !li.classList.contains('klaar'));
  if (v) { verder.href = $('a', v).getAttribute('href'); if ($('.route li.klaar')) verder.textContent = 'Ga verder: ' + $('a', v).textContent; }
}
})(typeof globalThis !== 'undefined' ? globalThis : this);
