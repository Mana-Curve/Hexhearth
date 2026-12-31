'use strict';
/* Layered hero portraits, drawn as SVG from a handful of choices. */
const Avatar = (() => {
  const SK = ['#ffe0c7', '#f3c6a0', '#e0a67c', '#c98a5e', '#a86a42', '#84502f', '#5f3822', '#452a1c', '#9aa3ad', '#7fa05f', '#c4525a', '#6d7fc4', '#b9c4cf', '#c8963a', '#a9413a', '#4d8c6b'];
  const HC = ['#1d1719', '#4a2d1e', '#7b4a25', '#b5702e', '#dcab55', '#a63a22', '#cfd2d6', '#5b3b8c', '#2c7d86', '#c94f86'];
  const EY = ['#4a3222', '#c67a1c', '#3f7fc0', '#3f9a5a', '#e0c13a', '#b0303a'];
  const OPT = { hs: ['Bald', 'Short', 'Tousled', 'Curls', 'Long', 'Mohawk', 'Topknot', 'Braids'], bd: ['None', 'Stubble', 'Full', 'Long', 'Moustache'], ou: ['Furs', 'Leathers', 'Mail', 'Plate', 'Robes', 'Doublet'], hw: ['None', 'Hood', 'Wizard hat', 'Circlet', 'Helm', 'Feathered cap', 'Leaf crown'], mk: ['None', 'Freckles', 'War paint', 'Scar', 'Sigil', 'Eye patch'] };
  const shade = (h, k) => { const n = parseInt(h.slice(1), 16), f = c => Math.max(0, Math.min(255, Math.round(k < 0 ? c * (1 + k) : c + (255 - c) * k))); return '#' + [n >> 16, n >> 8 & 255, n & 255].map(c => f(c).toString(16).padStart(2, '0')).join(''); };
  const pick = (a, i) => a[(i | 0) % a.length];
  function svg(l, sp, noBg) {
    l = l || {}; const s = pick(SK, l.sk), sd = shade(s, -.22), sl = shade(s, .18), h = pick(HC, l.hc), hd = shade(h, -.3), hl = shade(h, .18), e = pick(EY, l.ey), o = l.oc || '#6a4a7a', od = shade(o, -.35), ol = shade(o, .25), bg = l.bg || '#3f8fd2', drg = sp === 'Dragonborn';
    const small = sp === 'Halfling' || sp === 'Gnome', big = sp === 'Goliath' || sp === 'Orc', dw = sp === 'Dwarf', K = '#20131c', fw = big ? 23 : dw ? 23 : small ? 20 : 20.5, jaw = (big || dw ? 18 : 12.5) - (l.fr ? 1.5 : 0), sh = (big ? 45 : dw ? 42 : small ? 31 : 36) - (l.fr ? 4 : 0), top = 24, cy = 46;
    let b = '', f = '';
    const hw = l.hw | 0, hs = hw === 1 || hw === 4 ? (l.hs === 4 || l.hs === 7 ? l.hs : 0) : l.hs | 0;
    if (!noBg) b += `<rect width="100" height="100" fill="${bg}"/><circle cx="50" cy="44" r="36" fill="${shade(bg, .16)}"/><path d="M0 78Q50 60 100 78V100H0Z" fill="${shade(bg, -.22)}"/>`;
    /* behind the head */
    if (hw === 1) b += `<path d="M50 9C24 9 20 36 21 58L15 82H85L79 58C80 36 76 9 50 9Z" fill="${od}"/>`;
    if (!drg && hs === 4) b += `<path d="M50 17C26 17 25 42 27 60C27 70 23 76 21 82H79C77 76 73 70 73 60C75 42 74 17 50 17Z" fill="${hd}"/>`;
    if (!drg && hs === 7) b += `<path d="M50 18C27 18 26 42 28 58H72C74 42 73 18 50 18Z" fill="${hd}"/>` + [27, 73].map(x => `<path d="M${x} 52q-6 10 0 16q-5 8 1 18" stroke="${h}" stroke-width="7.5" fill="none" stroke-linecap="round"/><path d="M${x - 3} 68h6" stroke="${ol}" stroke-width="2.6"/>`).join('');
    if (!drg && hs === 6) b += `<circle cx="50" cy="13" r="8.5" fill="${h}"/><path d="M44 20h12" stroke="${ol}" stroke-width="3"/>`;
    /* shoulders */
    const x0 = 50 - sh, x1 = 50 + sh; b += `<path d="M${x0} 101C${x0} 84 ${x0 + 9} 76 41 73H59C${x1 - 9} 76 ${x1} 84 ${x1} 101Z" fill="${o}"/><path d="M${x1} 101C${x1} 84 ${x1 - 9} 76 59 73H54C70 82 72 92 71 101Z" fill="${od}" opacity=".55"/>`;
    b += `<path d="M42 60H58V75Q50 83 42 75Z" fill="${sd}"/>`;
    switch (l.ou | 0) {
      case 0: b += `<path d="M${x0 + 3} 86Q26 70 42 74L50 84L58 74Q74 70 ${x1 - 3} 86L${x1 - 8} 93L74 86L66 95L58 87L50 97L42 87L34 95L26 86L${x0 + 8} 93Z" fill="${shade(o, .4)}"/><circle cx="50" cy="90" r="3.4" fill="#e8dcc3" stroke="${K}" stroke-width="1"/>`; break;
      case 1: b += `<path d="M41 73L50 86L59 73L64 76L54 101H46L36 76Z" fill="${od}"/><path d="M30 78L64 101" stroke="${shade(o, -.55)}" stroke-width="5"/><path d="M44 84h12M45 90h10M46 96h8" stroke="${ol}" stroke-width="1.6"/>`; break;
      case 2: b += `<path d="M38 74Q50 88 62 74L66 79Q50 96 34 79Z" fill="#aeb6bd"/><path d="M37 78Q50 90 63 78" stroke="#6f7982" stroke-width="1.6" fill="none" stroke-dasharray="2 1.6"/><path d="M50 88v13M44 93h12" stroke="${ol}" stroke-width="3.4"/>`; break;
      case 3: b += `<path d="M40 72Q50 82 60 72L63 80Q50 90 37 80Z" fill="${ol}"/><path d="M50 86V101" stroke="${od}" stroke-width="2"/>` + [[x0 + 13, -1], [x1 - 13, 1]].map(([x, d]) => `<path d="M${x - 14} 94Q${x - 12} 74 ${x + 2 * d} 75Q${x + 13} 76 ${x + 14} 92Q${x} 85 ${x - 14} 94Z" fill="${ol}" stroke="${od}" stroke-width="1.6"/><path d="M${x - 11} 85Q${x} 78 ${x + 11} 84" stroke="${shade(o, .55)}" stroke-width="1.6" fill="none"/>`).join(''); break;
      case 4: b += `<path d="M39 73L50 92L61 73L68 77L54 101H46L32 77Z" fill="${ol}"/><path d="M39 73L50 92L61 73" stroke="#e8c76a" stroke-width="2" fill="none"/>`; break;
      default: b += `<path d="M38 74Q36 66 42 68L50 78L58 68Q64 66 62 74L54 88H46Z" fill="#f3ead9"/><path d="M50 84V101" stroke="${od}" stroke-width="1.6"/><g fill="#e8c76a"><circle cx="46" cy="91" r="1.7"/><circle cx="46" cy="97" r="1.7"/><circle cx="54" cy="91" r="1.7"/><circle cx="54" cy="97" r="1.7"/></g>`;
    }
    /* ears and horns */
    const ear = (len, up, w) => [-1, 1].forEach(d => { const x = 50 + d * (fw - 1.5); b += `<path d="M${x} ${cy - 5}Q${x + d * len * .6} ${cy - 5 - up * .6} ${x + d * len} ${cy - 5 - up}Q${x + d * len * .7} ${cy + 3} ${x} ${cy + w}Z" fill="${s}"/><path d="M${x + d} ${cy - 2}L${x + d * len * .62} ${cy - 4 - up * .5}" stroke="${sd}" stroke-width="1.8"/>`; });
    if (!drg && hw !== 1) { if (sp === 'Elf') ear(17, 11, 5); else if (sp === 'Tiefling' || sp === 'Orc') ear(12, 6, 6); else if (sp === 'Gnome') ear(14, 5, 8); else if (sp === 'Halfling') ear(8, 4, 7); else ear(5, 1, 7); }
    if (sp === 'Tiefling') f += [-1, 1].map(d => `<path d="M${50 + d * 10} 28Q${50 + d * 16} 10 ${50 + d * 31} 13Q${50 + d * 37} 22 ${50 + d * 29} 27Q${50 + d * 32} 19 ${50 + d * 26} 19Q${50 + d * 20} 20 ${50 + d * 17} 31Z" fill="#4b3540" stroke="${K}" stroke-width="1"/>`).join('');
    /* head */
    if (drg) {
      b += [-1, 1].map(d => `<path d="M${50 + d * 14} 32L${50 + d * 33} 12L${50 + d * 24} 36L${50 + d * 36} 32L${50 + d * 22} 48Z" fill="${sd}"/>`).join('');
      b += `<path d="M50 17C35 17 29 29 30 42C30 50 37 53 39 60C40 70 45 74 50 74C55 74 60 70 61 60C63 53 70 50 70 42C71 29 65 17 50 17Z" fill="${s}"/><path d="M50 17C65 17 71 29 70 42C70 50 63 53 61 60C60 70 55 74 50 74Z" fill="${sd}" opacity=".4"/><path d="M50 20L54 34L50 52L46 34Z" fill="${sl}"/><path d="M42 65Q50 69 58 65" stroke="${K}" stroke-width="1.8" fill="none" stroke-linecap="round"/><path d="M46 58l-1.6 2.4M54 58l1.6 2.4" stroke="${K}" stroke-width="2" stroke-linecap="round"/>` + [[36, 52], [40, 57], [64, 52], [60, 57], [38, 28], [62, 28]].map(p => `<circle cx="${p[0]}" cy="${p[1]}" r="1.7" fill="${sl}"/>`).join('');
      b += [-1, 1].map(d => `<path d="M${50 + d * 7} 43Q${50 + d * 12} 36 ${50 + d * 18} 39Q${50 + d * 14} 45 ${50 + d * 7} 43Z" fill="${e}" stroke="${K}" stroke-width="1.4"/><ellipse cx="${50 + d * 12.4}" cy="41" rx="1.1" ry="2.6" fill="${K}"/><path d="M${50 + d * 5} 40L${50 + d * 19} 34" stroke="${sd}" stroke-width="3.4" stroke-linecap="round"/>`).join('');
    } else {
      b += `<path d="M50 ${top}C${50 - fw} ${top} ${50 - fw} 38 ${50 - fw} 46C${50 - fw} 58 ${50 - jaw} 68 50 69C${50 + jaw} 68 ${50 + fw} 58 ${50 + fw} 46C${50 + fw} 38 ${50 + fw} ${top} 50 ${top}Z" fill="${s}"/><path d="M57 ${top + 1}C${50 + fw} 28 ${50 + fw} 38 ${50 + fw} 46C${50 + fw} 58 ${50 + jaw} 68 50 69C60 62 64 48 57 ${top + 1}Z" fill="${sd}" opacity=".42"/>`;
      if (l.mk === 1) b += `<g fill="${sd}"><circle cx="37" cy="53" r="1"/><circle cx="40" cy="55" r="1"/><circle cx="35.500" cy="56" r=".9"/><circle cx="63" cy="53" r="1"/><circle cx="60" cy="55" r="1"/><circle cx="64.500" cy="56" r=".9"/></g>`;
      if (l.mk === 2) b += `<path d="M31 50H43M57 50H69M33 54H42M58 54H67" stroke="#b7323c" stroke-width="2.6"/>`;
      if (l.mk === 4) b += `<path d="M50 26l3.500 5-3.500 5-3.500-5ZM50 37v3" stroke="#7fe0d2" stroke-width="1.500" fill="none"/>`;
      /* eyes, nose, mouth */
      b += [-1, 1].map(d => l.mk === 5 && d < 0 ? '' : `<path d="M${50 + d * 9 - 5} 47Q${50 + d * 9} 42.500 ${50 + d * 9 + 5} 47Q${50 + d * 9} 50.500 ${50 + d * 9 - 5} 47Z" fill="#fbf7ef"/><circle cx="${50 + d * 9}" cy="46.700" r="2.500" fill="${e}"/><circle cx="${50 + d * 9}" cy="46.700" r="1.200" fill="${K}"/><path d="M${50 + d * 9 - 5.500} 47Q${50 + d * 9} 42 ${50 + d * 9 + 5.500} 47" stroke="${K}" stroke-width="1.700" fill="none" stroke-linecap="round"/>`).join('');
      if (l.fr) b += [-1, 1].map(d => l.mk === 5 && d < 0 ? '' : `<path d="M${50 + d * 13.6} 45.6l${d * 3} -2.200M${50 + d * 12.4} 44.200l${d * 2.200} -2.600" stroke="${K}" stroke-width="1.300" stroke-linecap="round"/>`).join('');
      const br = l.hs === 0 && l.bd === 0 ? sd : hd; b += `<path d="M${36} ${big ? 41 : 40}Q41 ${big ? 39 : 36.500} 45.500 ${big ? 41.500 : 39.500}M64 ${big ? 41 : 40}Q59 ${big ? 39 : 36.500} 54.500 ${big ? 41.500 : 39.500}" stroke="${br}" stroke-width="${big || dw ? 3.200 : 2.300}" fill="none" stroke-linecap="round"/>`;
      if (l.mk === 5) b += `<path d="M29 36L71 42" stroke="${K}" stroke-width="2"/><path d="M34 41H48V48Q41 55 34 48Z" fill="${K}"/>`; if (l.mk === 3) b += `<path d="M62 36L57.500 57" stroke="${sl}" stroke-width="2" stroke-linecap="round"/>`;
      b += `<path d="M50 46L${dw || sp === 'Gnome' ? 45 : 47} 55Q50 57.500 53 55.500" stroke="${sd}" stroke-width="2" fill="${dw || sp === 'Gnome' ? sd : 'none'}" stroke-linejoin="round" stroke-linecap="round"/>`;
      const B = l.bd | 0; if (B === 1) b += `<path d="M${50 - fw + 2} 52Q${50 - jaw + 1} 68 50 69Q${50 + jaw - 1} 68 ${50 + fw - 2} 52Q60 58 50 57Q40 58 ${50 - fw + 2} 52Z" fill="${hd}" opacity=".32"/>`;
      if (B === 2 || B === 3) b += `<path d="M${50 - fw} 46Q${50 - fw + 4} 57 41 57.500Q50 54 59 57.500Q${50 + fw - 4} 57 ${50 + fw} 46Q${50 + fw} ${B === 3 ? 80 : 66} 50 ${B === 3 ? 95 : 76}Q${50 - fw} ${B === 3 ? 80 : 66} ${50 - fw} 46Z" fill="${h}"/><path d="M50 66V${B === 3 ? 88 : 72}M42 66Q43 ${B === 3 ? 78 : 70} 47 ${B === 3 ? 86 : 73}M58 66Q57 ${B === 3 ? 78 : 70} 53 ${B === 3 ? 86 : 73}" stroke="${hd}" stroke-width="1.700" fill="none"/>`;
      b += `<path d="M43.500 61.500Q50 ${B > 1 ? 64 : 65} 56.500 61.500" stroke="${B > 1 && B < 4 ? '#5c2430' : shade(s, -.5)}" stroke-width="2" fill="none" stroke-linecap="round"/>`; if (B === 4) b += `<path d="M50 57Q40 55 36 62Q44 63 50 59.500Q56 63 64 62Q60 55 50 57Z" fill="${h}"/>`;
      if (sp === 'Orc') b += `<path d="M42 62.500L43.500 55L46 63ZM58 62.500L56.500 55L54 63Z" fill="#f4ecd8" stroke="${K}" stroke-width=".8"/>`; if (sp === 'Goliath') b += `<path d="M50 25V34M42 27L40 36M58 27L60 36" stroke="${shade(s, -.45)}" stroke-width="2.200" stroke-linecap="round"/>`;
      /* hair front */
      const cap = `M${50 - fw - 1} 45C${50 - fw - 3} 24 38 17 50 17C62 17 ${50 + fw + 3} 24 ${50 + fw + 1} 45`;
      if (hs === 1) b += `<path d="${cap}Q${50 + fw - 2} 34 62 31Q48 34 40 29Q${50 - fw + 3} 34 ${50 - fw - 1} 45Z" fill="${h}"/><path d="M40 23Q50 19 60 24" stroke="${hl}" stroke-width="2" fill="none"/>`;
      if (hs === 2) b += `<path d="M${50 - fw - 2} 46L${50 - fw - 5} 30L33 26L35 15L45 18L53 11L58 18L69 17L68 27L${50 + fw + 5} 33L${50 + fw + 1} 46L65 34L59 37L55 30L48 37L43 30L36 38Z" fill="${h}"/><path d="M41 21L48 25M56 20L61 26" stroke="${hl}" stroke-width="2"/>`;
      if (hs === 3) b += [[29, 40], [30, 30], [36, 22], [45, 18], [55, 18], [64, 22], [70, 30], [71, 40], [42, 27], [52, 26], [61, 29]].map((p, i) => `<circle cx="${p[0]}" cy="${p[1]}" r="6.800" fill="${i % 3 ? h : hl}"/>`).join('');
      if (hs === 4) b += `<path d="${cap}Q${50 + fw} 34 54 25Q40 32 ${50 - fw - 1} 45Z" fill="${h}"/><path d="M54 21Q40 26 33 38" stroke="${hl}" stroke-width="2" fill="none"/>`;
      if (hs === 5) b += `<path d="M44 34Q42 20 45 8L49 13L52 5L55 12L59 8Q58 22 56 34Q50 28 44 34Z" fill="${h}"/><path d="M50 13V29" stroke="${hl}" stroke-width="2"/>`;
      if (hs === 6) b += `<path d="${cap}Q${50 + fw - 1} 30 50 27Q${50 - fw + 1} 30 ${50 - fw - 1} 45Z" fill="${h}"/><path d="M36 30Q44 22 50 20M64 30Q56 22 50 20" stroke="${hd}" stroke-width="1.500" fill="none"/>`;
      if (hs === 7) b += `<path d="${cap}Q${50 + fw - 2} 31 50 24Q${50 - fw + 2} 31 ${50 - fw - 1} 45Z" fill="${h}"/><path d="M50 18V25" stroke="${hd}" stroke-width="1.500"/>`;
    }
    b += f;
    if (hw === 1) b += `<path d="M50 9C24 9 20 36 21 58C21 66 26 74 38 78C30 66 29 54 30 44C31 30 40 24 50 24C60 24 69 30 70 44C71 54 70 66 62 78C74 74 79 66 79 58C80 36 76 9 50 9Z" fill="${o}"/><path d="M50 9C40 12 30 22 27 40" stroke="${ol}" stroke-width="2.200" fill="none"/>`;
    if (hw === 2) b += `<path d="M20 33Q50 20 80 33Q50 41 20 33Z" fill="${od}"/><path d="M31 31Q39 10 61 4Q57 11 63 16Q66 22 69 31Q50 24 31 31Z" fill="${o}"/><path d="M31.500 30Q50 22 68.500 30L68 25Q50 17 33 25Z" fill="#e8c76a"/>`;
    if (hw === 3) b += `<path d="M${50 - fw} 33Q50 26 ${50 + fw} 33" stroke="#e8c76a" stroke-width="3" fill="none"/><path d="M50 24L54 30L50 36L46 30Z" fill="${ol}" stroke="#e8c76a" stroke-width="1.500"/>`;
    if (hw === 4) b += `<path d="M${50 - fw - 3} 52V36C${50 - fw - 3} 20 38 14 50 14C62 14 ${50 + fw + 3} 20 ${50 + fw + 3} 36V52L${50 + fw - 4} 56V39H53V55L50 58L47 55V39H${50 - fw + 4}V56Z" fill="#a9b3bc"/><path d="M50 14V39" stroke="#e3e9ee" stroke-width="3"/><path d="M${50 - fw + 1} 37H${50 + fw - 1}" stroke="#6b7680" stroke-width="2.500"/>`;
    if (hw === 5) b += `<path d="M24 31Q46 17 78 27Q74 34 50 32Q32 32 24 31Z" fill="${od}"/><path d="M29 28Q34 12 54 14Q70 16 72 27Q50 22 29 28Z" fill="${o}"/><path d="M66 24Q84 16 88 2Q70 4 62 20Z" fill="#f0e2c4"/><path d="M65 22Q76 14 86 4" stroke="#b99a63" stroke-width="1.300" fill="none"/>`;
    if (hw === 6) b += [[30, 34, -50], [34, 26, -30], [42, 21, -12], [50, 19, 0], [58, 21, 12], [66, 26, 30], [70, 34, 50]].map((p, i) => `<path transform="translate(${p[0]} ${p[1]}) rotate(${p[2]})" d="M0 5Q-6 -2 0 -9Q6 -2 0 5Z" fill="${i % 2 ? '#5f9a4a' : '#86b857'}" stroke="#355f2c" stroke-width=".9"/>`).join('');
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">${b}</svg>`;
  }
  const uri = (l, sp) => 'data:image/svg+xml,' + encodeURIComponent(svg(l, sp));
  const skins = sp => ({ Orc: [9, 15, 8, 4], Goliath: [8, 12, 4, 5], Tiefling: [10, 11, 14, 2, 5], Dragonborn: [12, 13, 14, 15, 11, 8, 6] }[sp] || [0, 1, 2, 3, 4, 5, 6, 7]);
  const rnd = n => Math.floor(Math.random() * n);
  function random(sp, cls) { const sk = skins(sp), ou = { Barbarian: 0, Druid: 1, Ranger: 1, Rogue: 1, Cleric: 2, Fighter: 3, Paladin: 3, Wizard: 4, Sorcerer: 4, Warlock: 4, Monk: 4, Bard: 5 }[cls] || 0, pal = ['#8d3f77', '#34589c', '#5b7a3a', '#a83a3a', '#7c4a2c', '#8c98a4', '#44305e', '#c26a35'], bg = ['#b8453b', '#3f7fb8', '#4a9460', '#d58a2f', '#8460b5', '#2f9a94', '#c25f8c']; return { sk: sk[rnd(sk.length)], hs: rnd(8), hc: rnd(8), bd: sp === 'Dwarf' ? 2 + rnd(2) : rnd(3) ? 0 : 1 + rnd(4), ey: rnd(5), ou, oc: pal[rnd(pal.length)], hw: cls === 'Wizard' && rnd(2) ? 2 : rnd(3) ? 0 : 1 + rnd(6), mk: rnd(2) ? 0 : 1 + rnd(5), bg: bg[rnd(bg.length)] }; }
  return { svg, uri, random, skins, SK, HC, EY, OPT, shade };
})();
