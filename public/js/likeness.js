'use strict';
/* Choosing a likeness: every option is shown on the hero you are making. Used for heroes and for the people of the world. */
const Likeness = (() => {
  const { B, dlg } = Panels, O = Avatar.OPT; let L = null, sp = 'Human', done = null, who = false, tab = 'face';
  const DYE = ['#a83a3a', '#c26a35', '#c9a13f', '#5b7a3a', '#2f7f78', '#34589c', '#6a4a9a', '#8d3f77', '#7c4a2c', '#8c98a4', '#3b3346', '#efe6d2'];
  const sw = (k, C, I) => `<div class="cols">${I.map(i => `<button type="button" data-a="lk" data-k="${k}" data-v="${i}" class="${(L[k] | 0) === i ? 'on' : ''}" style="background-color:${C[i]}" aria-label="Color ${i + 1}" aria-pressed="${(L[k] | 0) === i}"></button>`).join('')}</div>`;
  const dye = (k, t) => `<h3>${t}</h3><div class="cols">${DYE.map((q, i) => `<button type="button" data-a="lkd" data-k="${k}" data-v="${q}" class="${(L[k] || '').toLowerCase() === q ? 'on' : ''}" style="background-color:${q}" aria-label="${t} ${i + 1}"></button>`).join('')}<label class="anyc" title="Any color"><input type="color" data-c="lkc" data-k="${k}" value="${L[k]}" aria-label="${t}, any color"></label></div>`;
  const tiles = (k, N, box, x) => `<div class="lts ${x || ''}">${N.map((n, i) => `<button type="button" class="lt ${(L[k] | 0) === i ? 'on' : ''}" data-a="lk" data-k="${k}" data-v="${i}" aria-pressed="${(L[k] | 0) === i}"><img alt="" src="${Portrait.peek(Object.assign({}, L, { [k]: i }, k === 'hs' || k === 'mk' ? { hw: 0 } : k === 'bd' ? { hw: L.hw === 4 ? 0 : L.hw } : {}), sp, box)}"><span>${n}</span></button>`).join('')}</div>`;
  const TAB = () => [['face', sp === 'Dragonborn' ? 'Scales' : 'Face'], ...(sp === 'Dragonborn' ? [] : [['hair', 'Hair']]), ['outfit', 'Outfit'], ['head', 'Headwear'], ['held', 'In hand'], ['place', 'Backdrop']];
  function part() {
    const d = sp === 'Dragonborn', all = C => C.map((_, i) => i);
    if (tab === 'hair' && !d) return `<h3>Style</h3>${tiles('hs', O.hs, '16 0 68 68')}<h3>Hair color</h3>${sw('hc', Avatar.HC, all(Avatar.HC))}<h3>Beard</h3>${tiles('bd', O.bd, '20 34 60 60')}`;
    if (tab === 'outfit') return `<h3>What they wear</h3>${tiles('ou', O.ou, '4 58 92 92')}${dye('oc', 'Cloth')}${dye('bg', 'Trim and token')}<h3>Cloak</h3>${tiles('cl', ['None', 'Worn'], '-4 40 108 108')}`;
    if (tab === 'head') return `<h3>Headwear</h3>${tiles('hw', O.hw, '8 -4 84 84')}`; if (tab === 'held') return `<h3>In their hand</h3>${tiles('it', O.it, '12 34 100 118', 'tall')}`;
    if (tab === 'place') return `<h3>Where they stand</h3><div class="ths">${Lore.SCENES.map(s => `<button type="button" class="${L.bs === s ? 'on' : ''}" data-a="lk" data-k="bs" data-v="${s}"><img src="art/${s}-s.jpg" alt=""><span>${Camp.NAME[s]}</span></button>`).join('')}</div>`;
    return `<h3>${d ? 'Scales' : 'Skin'}</h3>${sw('sk', Avatar.SK, all(Avatar.SK))}<h3>Eyes</h3>${sw('ey', Avatar.EY, all(Avatar.EY))}<h3>Build</h3>${tiles('fr', ['Broad', 'Slight'], '4 14 92 92')}${d ? '' : `<h3>Marks</h3>${tiles('mk', O.mk, '24 22 52 52')}`}`;
  }
  const body = () => { if (!TAB().some(t => t[0] === tab)) tab = 'face'; return `<div class="lkb"><div class="lkt" role="tablist">${TAB().map(([k, n]) => `<button type="button" role="tab" aria-selected="${k === tab}" class="${k === tab ? 'on' : ''}" data-a="lktab" data-k="${k}">${n}</button>`).join('')}</div>${part()}</div>`; };
  const src = () => Portrait.tall(L, sp), paint = () => { document.querySelectorAll('.lk-now').forEach(i => i.src = src()); document.querySelectorAll('.lk-tok').forEach(i => i.src = Avatar.uri(L, sp)); };
  function redraw(top) { const b = document.querySelector('.lkb'); if (!b) return paint(); const s = b.closest('.db,.main'), y = s && !top ? s.scrollTop : 0, t = b.querySelector('.lkt').scrollLeft; b.outerHTML = body(); if (s) s.scrollTop = y; const n = document.querySelector('.lkt'); if (n) n.scrollLeft = t; paint(); }
  function use(look, species, fn) { L = look; sp = species; done = fn || null; if (!L.bs) L.bs = Portrait.norm(L).bs; }
  const now = () => `<img class="pt lk-now" src="${src()}" alt="Portrait"><span class="lk-t" title="On the map"><img class="lk-tok" src="${Avatar.uri(L, sp)}" alt="Token"></span>`;
  function open(look, species, fn, people) { use(JSON.parse(JSON.stringify(look)), species, fn); who = !!people; tab = 'face'; Panels.modal(`${Panels.head('Their likeness')}<div class="lkm"><div class="hc lone">${now()}</div><div class="db">${who ? `<label class="f">People<select data-c="lksp">${Rules.data().species.map(s => `<option ${s.n === sp ? 'selected' : ''}>${esc(s.n)}</option>`).join('')}</select></label>` : ''}${body()}</div></div><div class="df">${B('lkr', 'Surprise me', { c: 'ghost' })}${B('lkok', 'Keep this one', { c: 'go' })}</div>`, 'wide lkd'); }
  const tell = () => { if (typeof Builder !== 'undefined') Builder.looked(L); };
  const P = { lk(d) { L[d.k] = d.k === 'bs' ? d.v : +d.v; tell(); redraw(); }, lkd(d) { L[d.k] = d.v; tell(); redraw(); }, lktab(d) { tab = d.k; redraw(1); }, lkr() { const n = Avatar.random(sp, ''); n.fr = Math.random() < .5 ? 1 : 0; n.li = 0; n.cl = Math.random() < .35 ? 1 : 0; n.it = Math.floor(Math.random() * O.it.length); n.bs = Lore.SCENES[Math.floor(Math.random() * 8)]; for (const k in L) delete L[k]; Object.assign(L, n); tell(); redraw(); }, lkok() { const f = done; dlg.close(); if (f) f(L, sp); } };
  const C = { lkc(v, d) { L[d.k] = v; tell(); paint(); }, lksp(v) { sp = v; const s = Avatar.skins(v); if (!s.includes(L.sk)) L.sk = s[1] || s[0]; redraw(); } };
  return { open, use, body, now, paint, P, C, show(t) { tab = t; } };
})();
