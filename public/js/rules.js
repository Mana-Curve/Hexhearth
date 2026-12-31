/* Fifth-edition rules maths, shared by the server and the browser. */
(function (root, make) { if (typeof module === 'object' && module.exports) module.exports = make(); else root.Rules = make(); })(this, function () {
'use strict';
const AB = ['STR', 'DEX', 'CON', 'INT', 'WIS', 'CHA'];
const ABN = { STR: 'Strength', DEX: 'Dexterity', CON: 'Constitution', INT: 'Intelligence', WIS: 'Wisdom', CHA: 'Charisma' };
const SKILLS = { 'Acrobatics': 'DEX', 'Animal Handling': 'WIS', 'Arcana': 'INT', 'Athletics': 'STR', 'Deception': 'CHA', 'History': 'INT', 'Insight': 'WIS', 'Intimidation': 'CHA', 'Investigation': 'INT', 'Medicine': 'WIS', 'Nature': 'INT', 'Perception': 'WIS', 'Performance': 'CHA', 'Persuasion': 'CHA', 'Religion': 'INT', 'Sleight of Hand': 'DEX', 'Stealth': 'DEX', 'Survival': 'WIS' };
const CASTER = { Bard: 'CHA', Cleric: 'WIS', Druid: 'WIS', Paladin: 'CHA', Ranger: 'WIS', Sorcerer: 'CHA', Warlock: 'CHA', Wizard: 'INT' };
const XP = [0, 300, 900, 2700, 6500, 14000, 23000, 34000, 48000, 64000, 85000, 100000, 120000, 140000, 165000, 195000, 225000, 265000, 305000, 355000];
/* XP budget per character for low / moderate / high encounters, levels 1-20 */
const BUDGET = [[50, 75, 100], [100, 150, 200], [150, 225, 400], [250, 375, 500], [500, 750, 1100], [600, 1000, 1400], [750, 1300, 1700], [1000, 1700, 2100], [1300, 2000, 2600], [1600, 2300, 3100], [1900, 2900, 4100], [2200, 3700, 4700], [2600, 4200, 5400], [2900, 4900, 6200], [3300, 5400, 7800], [3800, 6100, 9800], [4500, 7200, 11700], [5000, 8700, 14200], [5500, 10700, 17200], [6400, 13200, 22000]];
const mod = s => Math.floor((s - 10) / 2);
const sgn = n => (n < 0 ? '−' + -n : '+' + n);
let D = null;
const by = {};
function load(data) { D = data; for (const k of Object.keys(data)) { by[k] = {}; for (const r of data[k]) by[k][r.n] = r; } return D; }
/* a table's own spells, peoples and items sit on top of the book */
let hbNow = null, hbBy = {}, hbAll = null;
function use(hb) { if (hb === hbNow) return false; hbNow = hb || null; hbBy = {}; hbAll = null; if (hb) for (const k in hb) { hbBy[k] = {}; for (const r of hb[k]) hbBy[k][r.n] = r; } return true; }
const data = () => { if (!hbNow || !D) return D; if (!hbAll) { hbAll = Object.assign({}, D); for (const k in hbNow) if (hbNow[k].length && D[k]) hbAll[k] = D[k].concat(hbNow[k].filter(r => !own_(by[k], r.n))); } return hbAll; };
const own_ = (o, k) => !!o && Object.prototype.hasOwnProperty.call(o, k);
const get = (k, n) => own_(hbBy[k], n) && !own_(by[k], n) ? hbBy[k][n] : (by[k] && Object.prototype.hasOwnProperty.call(by[k], n)) ? by[k][n] : null;

/* ---- dice ---- */
function roll(expr, rng) {
  rng = rng || Math.random;
  const src = String(expr).toLowerCase().replace(/−/g, '-').replace(/\s+/g, '');
  if (!src || src.length > 80 || !/^[+\-]?(\d*d(\d+|%)(k[hl]\d+)?|\d+)([+\-](\d*d(\d+|%)(k[hl]\d+)?|\d+))*$/.test(src)) return null;
  let total = 0, m = 0, count = 0; const dice = [];
  for (const t of src.match(/[+\-]?[^+\-]+/g)) {
    const neg = t[0] === '-', b = t.replace(/^[+\-]/, ''), q = b.match(/^(\d*)d(\d+|%)(?:k([hl])(\d+))?$/);
    if (!q) { const v = Math.min(+b, 99999); m += neg ? -v : v; continue; }
    const n = q[1] === '' ? 1 : +q[1], s = q[2] === '%' ? 100 : +q[2];
    count += n; if (n < 1 || count > 100 || s < 2 || s > 1000) return null;
    const set = []; for (let i = 0; i < n; i++) set.push({ d: s, v: 1 + Math.floor(rng() * s) });
    if (q[3]) { const o = set.slice().sort((a, b) => q[3] === 'h' ? b.v - a.v : a.v - b.v); o.slice(+q[4]).forEach(x => x.x = 1); }
    set.forEach(x => { if (!x.x) total += neg ? -x.v : x.v; if (neg) x.neg = 1; dice.push(x); });
  }
  return { e: src, total: total + m, m, dice };
}
const d20 = (bonus, adv) => (adv > 0 ? '2d20kh1' : adv < 0 ? '2d20kl1' : '1d20') + (bonus ? (bonus > 0 ? '+' : '') + bonus : '');
const critExpr = e => e.replace(/(\d*)d(\d+)/g, (_, n, s) => (n === '' ? 1 : +n) * 2 + 'd' + s);

/* ---- characters ---- */
const DTYPES = ['Acid', 'Bludgeoning', 'Cold', 'Fire', 'Force', 'Lightning', 'Necrotic', 'Piercing', 'Poison', 'Psychic', 'Radiant', 'Slashing', 'Thunder'];
const BLOOD = { Black: 'Acid', Blue: 'Lightning', Brass: 'Fire', Bronze: 'Lightning', Copper: 'Acid', Gold: 'Fire', Green: 'Poison', Red: 'Fire', Silver: 'Cold', White: 'Cold', Abyssal: 'Poison', Chthonic: 'Necrotic', Infernal: 'Fire' };
/* magic items whose numbers are simple enough to apply automatically once attuned */
const CHARM = { 'Cloak of Protection': { ac: 1, sv: 1 }, 'Ring of Protection': { ac: 1, sv: 1 }, 'Bracers of Defense': { bare: 2 }, 'Stone of Good Luck': { sv: 1, ck: 1 }, 'Amulet of Health': { set: [2, 19] }, 'Gauntlets of Ogre Power': { set: [0, 19] }, 'Headband of Intellect': { set: [3, 19] } };
const hasFeat = (c, n) => c.feat === n || (c.feats || []).includes(n), charms = c => (c.items || []).filter(i => i.a && CHARM[i.n]).map(i => CHARM[i.n]), plus = (c, n) => Math.max(0, ...(c.items || []).filter(i => i.n === n).map(i => i.b || 0));
const scores = c => { const a = c.ab.slice(); charms(c).forEach(q => { if (q.set) a[q.set[0]] = Math.max(a[q.set[0]], q.set[1]); }); return a; };
function defenses(c) { const o = {}; if (c.species === 'Dwarf') o.Poison = 'r'; if ((c.species === 'Dragonborn' || c.species === 'Tiefling') && BLOOD[c.lineage]) o[BLOOD[c.lineage]] = 'r'; if (c.rage) ['Bludgeoning', 'Piercing', 'Slashing'].forEach(t => o[t] = 'r'); subFx(c).forEach(q => (q.res || []).forEach(t => o[t] = 'r')); Object.assign(o, c.res || {}); const f = k => DTYPES.filter(t => o[t] === k); return { r: f('r'), i: f('i'), v: f('v') }; }
const weight = c => Math.round(((c.items || []).reduce((a, i) => { const g = get('items', i.n); return a + (i.w != null ? i.w : g ? g.w : 0) * i.q; }, 0) + ((c.gold || 0) + Object.values(c.coin || {}).reduce((a, b) => a + b, 0)) / 50) * 10) / 10;
const gainsAt = (cls, l) => { const k = get('classes', cls), f = k ? k.lv[l - 1].f : ''; return { asi: /Ability Score Improvement/.test(f), boon: /Epic Boon/.test(f) }; };
/* ---- classes: the first one, plus any others taken later ---- */
const mcl = c => { const o = (c.mc || []).filter(m => m.lvl > 0); return [[c.cls, Math.max(1, c.lvl - o.reduce((a, m) => a + m.lvl, 0)), c.sub], ...o.map(m => [m.cls, m.lvl, m.sub])]; };
const lvOf = (c, n) => { const e = mcl(c).find(m => m[0] === n); return e ? e[1] : 0; };
const clsText = c => { const L = mcl(c); return L.length > 1 ? L.map(m => m[0] + ' ' + m[1]).join(', ') : c.cls; };
/* the ability scores a class asks for before you may mix it with another: every group needs one 13 */
const NEED = { Barbarian: [[0]], Bard: [[5]], Cleric: [[4]], Druid: [[4]], Fighter: [[0, 1]], Monk: [[1], [4]], Paladin: [[0], [5]], Ranger: [[1], [4]], Rogue: [[1]], Sorcerer: [[5]], Warlock: [[5]], Wizard: [[3]] };
const lacks = (c, n) => [...new Set([n, ...mcl(c).map(m => m[0])])].filter(k => NEED[k].some(g => !g.some(i => c.ab[i] >= 13))).map(k => k + ' needs ' + NEED[k].map(g => g.map(i => ABN[AB[i]]).join(' or ')).join(' and ') + ' 13');
const subsOf = (c, cls) => [...((data() && data().subclasses) || []).filter(q => q.c === cls), ...((c && c.csub) || []).filter(q => q.c === cls)];
const subOf = (c, cls, n) => subsOf(c, cls).find(q => q.n === n) || null;
const subFx = c => { const out = []; for (const [cls, l, n] of mcl(c)) { const q = l >= 3 && subOf(c, cls, n); if (q) for (const f of q.fx || []) if (l >= f.l) out.push(f); } return out; };
/* spells a subclass keeps ready for free */
const grants = c => { const out = []; for (const [cls, l, n] of mcl(c)) { const q = l >= 3 && subOf(c, cls, n); if (q) for (const k in q.sp || {}) if (l >= +k) q.sp[k].forEach(x => out.includes(x) || out.push(x)); } return out; };
/* [level, name, text, subclass, class] for everything earned so far */
function featuresOf(c) { const out = []; for (const [cls, l, n] of mcl(c)) { const k = get('classes', cls), q = subOf(c, cls, n); if (!k) continue; for (const f of k.fe) if (!f[3] && f[0] <= l && !/Subclass$|^Ability Score/.test(f[1])) out.push([f[0], f[1], f[2], '', cls]); if (q && l >= 3) for (const f of q.fe) if (f[0] <= l) out.push([f[0], f[1], f[2], n, cls]); } return out; }
const FULL = ['Bard', 'Cleric', 'Druid', 'Sorcerer', 'Wizard'], HALF = ['Paladin', 'Ranger'], NONE = [0, 0, 0, 0, 0, 0, 0, 0, 0];
const rowOf = (cls, l) => { const k = get('classes', cls); return (k && k.lv[l - 1]) || {}; };
const pactOf = c => { const l = lvOf(c, 'Warlock'); return l ? rowOf('Warlock', l).s : NONE; };
function slotsFor(c) {
  const L = mcl(c).filter(m => FULL.includes(m[0]) || HALF.includes(m[0])); let a = NONE;
  if (L.length === 1) a = rowOf(L[0][0], L[0][1]).s || NONE; else if (L.length) { const n = L.reduce((t, m) => t + (FULL.includes(m[0]) ? m[1] : Math.ceil(m[1] / 2)), 0); a = n ? rowOf('Wizard', Math.min(20, n)).s : NONE; }
  const p = pactOf(c); return a.map((n, i) => n + p[i]);
}
const prepOf = c => mcl(c).reduce((a, m) => { const r = rowOf(m[0], m[1]); a.c += r.c || 0; a.p += r.p || 0; return a; }, { c: 0, p: 0 });
const topOf = (cls, l) => (rowOf(cls, l).s || NONE).reduce((a, n, i) => n ? i + 1 : a, 0);
const casters = c => mcl(c).filter(m => CASTER[m[0]]);
const learnable = (c, s) => casters(c).some(m => s.c.includes(m[0]) && s.l <= topOf(m[0], m[1]) && (s.l || rowOf(m[0], m[1]).c));
/* hit dice, biggest first */
const hitDice = c => mcl(c).flatMap(m => Array(m[1]).fill((get('classes', m[0]) || { hd: 8 }).hd)).sort((a, b) => b - a);
/* ---- shapes ---- */
const crNum = c => { const q = String(c).split('/'); return q[1] ? q[0] / q[1] : +q[0] || 0; };
const formOf = c => c.form ? c.form.m || get('monsters', c.form.n) : null;
function wildMax(c) { const l = lvOf(c, 'Druid'), b = l >= 8 ? 1 : l >= 4 ? .5 : l >= 2 ? .25 : -1, f = subFx(c).find(q => q.wcr); return f ? Math.max(1, Math.floor(l / f.wcr)) : b; }
const wildOk = (c, m) => /Beast/.test(m.ty) && !/Swarm/.test(m.ty) && crNum(m.cr) <= wildMax(c) && (lvOf(c, 'Druid') >= 8 || !/Fly/.test(m.sp));
function speedOf(c) {
  const s = get('species', c.species); let v = s ? s.sp : 30;
  if (c.lineage === 'Wood Elf') v += 5;
  const a = get('armor', c.armor);
  if (lvOf(c, 'Barbarian') >= 5 && !(a && a.t === 'Heavy')) v += 10;
  const mk = lvOf(c, 'Monk'); subFx(c).forEach(f => v += f.spd || 0);
  if (mk >= 2 && !a && !c.shield) v += mk >= 18 ? 30 : mk >= 14 ? 25 : mk >= 10 ? 20 : mk >= 6 ? 15 : 10;
  return Math.max(0, v + (c.spB || 0) - 5 * (c.exh || 0));
}
/* attacks one Attack action allows */
const multiOf = c => { const f = lvOf(c, 'Fighter'); return Math.max(f >= 20 ? 4 : f >= 11 ? 3 : f >= 5 ? 2 : 1, ['Barbarian', 'Monk', 'Paladin', 'Ranger'].some(n => lvOf(c, n) >= 5) ? 2 : 1, ...subFx(c).map(q => q.multi || 1)); };
const NUM = { one: 1, two: 2, three: 3, four: 4, five: 5, six: 6 };
function monMulti(m) { const a = m && (m.ac_ || []).find(q => /^Multiattack/.test(q[0])); if (!a) return 1; const s = a[1].split('.')[0]; return Math.max(1, (s.match(/\b(one|two|three|four|five|six)\b(?=[^,]*attack)/g) || []).reduce((t, w) => t + NUM[w], 0)); }
const draconic = c => mcl(c).some(m => m[0] === 'Sorcerer' && m[1] >= 3 && m[2] === 'Draconic Sorcery');
function hpMax(c) {
  const con = mod(scores(c)[2]); let h = 0;
  mcl(c).forEach(([n, l], i) => { const hd = (get('classes', n) || { hd: 8 }).hd, avg = Math.max(1, hd / 2 + 1 + con); h += i ? l * avg : hd + con + (l - 1) * avg; });
  if (c.species === 'Dwarf') h += c.lvl;
  if (draconic(c)) h += lvOf(c, 'Sorcerer');
  return Math.max(1, h + (c.hpB || 0));
}
function proficientWith(c, w) {
  if (w.cat === 'Simple' || subFx(c).some(f => f.martial)) return true;
  return mcl(c).some(([n]) => { const k = get('classes', n); return !k || /Simple and Martial weapons$/.test(k.wp) || (n === 'Monk' && !w.rng && /Light/.test(w.p)) || (n === 'Rogue' && /Finesse|Light/.test(w.p)); });
}
/* a hero in another shape uses the creature's body; Wild Shape keeps the mind, Polymorph takes both */
function shaped(c, k, m) {
  const wild = c.form.k === 'wild', ab = m.ab.map((v, i) => wild && i > 2 ? k.ab[i] : v), M = {}; AB.forEach((a, i) => M[a] = mod(ab[i])); const t = k.tired, pb = wild ? k.pb : m.pb || 2, sk = {}, saves = {}, own = wild && get('classes', c.cls).sv;
  AB.forEach((a, i) => saves[a] = Math.max(m.sv[i], wild ? M[a] + (own.includes(a) || (c.svX || []).includes(a) ? pb : 0) : -99) - t);
  for (const n in SKILLS) { const q = new RegExp(n + ' ([+\\-−]\\d+)').exec((m.ex || {}).Skills || ''), b = q ? parseInt(q[1].replace('−', '-'), 10) : M[SKILLS[n]]; sk[n] = (wild ? Math.max(b, M[SKILLS[n]] + (c.sk.includes(n) ? pb : 0) + (c.ex.includes(n) ? pb : 0)) : b) - t; }
  const atk = (m.atk || []).map(a => a.s ? Object.assign({}, a, { b: 0 }) : { n: a.n, b: a.b - t, d: a.d, r: /^reach/.test(a.r || '') ? a.r.replace(/^reach /, '') : a.r || '5 ft' }), hide = wild && subFx(c).some(f => f.wac) ? 13 + M.WIS : 0;
  return Object.assign({}, k, { m: M, ab, saves, skills: sk, ac: Math.max(m.ac, hide), atk, extra: [], multi: monMulti(m), speed: Math.max(0, (parseInt(m.sp, 10) || 0) - 5 * (c.exh || 0)), init: (m.init || 0) - t, pp: 10 + sk.Perception, pi: 10 + sk.Investigation, pw: 10 + sk.Insight, sz: monSize(m), form: m.n, moves: m.sp });
}
function calc(c) {
  const k = get('classes', c.cls), ov = c.ov || {}, pb = ov.pb != null ? ov.pb : 2 + Math.floor((c.lvl - 1) / 4), ab = scores(c), m = ab.map(mod), M = {}, ch = charms(c), svB = ch.reduce((a, q) => a + (q.sv || 0), 0), ckB = ch.reduce((a, q) => a + (q.ck || 0), 0); AB.forEach((a, i) => M[a] = m[i]);
  const arm = get('armor', c.armor); let ac;
  if (arm) ac = arm.ac + (arm.t === 'Light' ? M.DEX : arm.t === 'Medium' ? Math.min(2, M.DEX) : 0);
  else ac = 10 + M.DEX + Math.max(0, lvOf(c, 'Barbarian') ? M.CON : 0, lvOf(c, 'Monk') && !c.shield ? M.WIS : 0, draconic(c) ? M.CHA : 0);
  const fxs = subFx(c), ro = lvOf(c, 'Rogue');
  ac += (c.shield ? 2 + plus(c, 'Shield') : 0) + (c.acB || 0) + ch.reduce((a, q) => a + (q.ac || 0) + (q.bare && !arm && !c.shield ? q.bare : 0), 0); if (arm) ac += plus(c, arm.n) + (hasFeat(c, 'Defense') ? 1 : 0);
  const tired = 2 * (c.exh || 0), saves = {}; AB.forEach(a => saves[a] = M[a] + ((k && k.sv.includes(a)) || (c.svX || []).includes(a) ? pb : 0));
  fxs.forEach(f => { if (f.svw) saves[f.svw] += Math.max(0, M.WIS); }); if (ro >= 15) { saves.WIS = M.WIS + pb; saves.CHA = M.CHA + pb; }
  if (lvOf(c, 'Monk') >= 14) AB.forEach(a => saves[a] = M[a] + pb);
  if (svB) AB.forEach(a => saves[a] += svB); if (tired) AB.forEach(a => saves[a] -= tired);
  const jack = lvOf(c, 'Bard') >= 2 ? Math.floor(pb / 2) : 0, skills = {};
  for (const s in SKILLS) { const p = c.sk.includes(s), e = (c.ex || []).includes(s); skills[s] = M[SKILLS[s]] + (e ? pb * 2 : p ? pb : jack) + ckB - tired; }
  const bl = lvOf(c, 'Barbarian'), rage = c.rage ? (bl >= 16 ? 4 : bl >= 9 ? 3 : 2) : 0;
  const ml = lvOf(c, 'Monk'), mdie = ml ? (ml >= 17 ? 12 : ml >= 11 ? 10 : ml >= 5 ? 8 : 6) : 0;
  const atk = [];
  for (const n of c.weapons || []) {
    const w = get('weapons', n); if (!w) continue;
    const monk = mdie && !w.rng && (w.cat === 'Simple' || /Light/.test(w.p));
    const dex = w.rng ? !/Finesse/.test(w.p) || M.DEX >= M.STR : (/Finesse/.test(w.p) || monk) && M.DEX > M.STR;
    const a = dex ? M.DEX : M.STR; let die = w.d; const v = w.p.match(/Versatile \((\w+)\)/);
    if (v && !c.shield) die = v[1];
    if (monk && +die.split('d')[1] < mdie) die = '1d' + mdie;
    const b = a + (!dex && !w.rng ? rage : 0) + (c.wB || 0) + plus(c, n);
    const rr = w.p.match(/Range ([\d/]+)/);
    atk.push({ n, b: a + (proficientWith(c, w) ? pb : 0) + (c.wB || 0) + plus(c, n) + (w.rng && hasFeat(c, 'Archery') ? 2 : 0), d: [[die + (b ? sgn(b).replace('−', '-') : ''), w.ty]], r: rr ? rr[1] + ' ft' : /Reach/.test(w.p) ? '10 ft' : '5 ft', m: w.m });
  }
  { const a = mdie ? Math.max(M.DEX, M.STR) : M.STR, b = a + (a === M.STR ? rage : 0); atk.push({ n: 'Unarmed Strike', b: a + pb, d: [[mdie ? '1d' + mdie + (b ? sgn(b).replace('−', '-') : '') : String(Math.max(0, 1 + b)), 'Bludgeoning']], r: '5 ft' }); }
  for (const x of c.cust || []) atk.push({ n: x.n, b: +x.b || 0, d: [[x.d, x.ty || '']], r: x.r || '', own: 1 });
  if (tired) atk.forEach(a => a.b -= tired);
  const extra = [];
  if (ro) extra.push(['Sneak Attack', Math.ceil(ro / 2) + 'd6']);
  const bd = lvOf(c, 'Bard'), fi = lvOf(c, 'Fighter'); if (bd) extra.push(['Bardic Inspiration', '1d' + (bd >= 15 ? 12 : bd >= 10 ? 10 : bd >= 5 ? 8 : 6)]);
  if (fi) extra.push(['Second Wind', '1d10+' + fi]);
  if (c.species === 'Dragonborn') extra.push(['Breath Weapon', (c.lvl >= 17 ? 4 : c.lvl >= 11 ? 3 : c.lvl >= 5 ? 2 : 1) + 'd10']);
  const cs = casters(c), cast = CASTER[c.cls] || (cs[0] && CASTER[cs[0][0]]), cm = cast ? M[cast] : Math.max(M.INT, M.WIS, M.CHA);
  const dv = get('species', c.species), dvt = dv && dv.tr.find(t => t[0] === 'Darkvision');
  let dark = dvt ? +(/(\d+)/.exec(dvt[1]) || [0, 60])[1] : 0; if (c.lineage === 'Drow') dark = 120;
  const casts = cs.map(([n]) => { const v = M[CASTER[n]]; return { cls: n, mod: v, dc: 8 + pb + v, sa: pb + v - tired }; }), extraInit = fxs.reduce((a, f) => a + (f.initpb ? pb : 0) + (f.init ? Math.max(0, M[f.init]) : 0), 0), fm = formOf(c);
  const out = { casts, hds: hitDice(c), pb, m: M, ac, saves, skills, atk, extra, hp: hpMax(c), speed: speedOf(c), init: M.DEX + extraInit + (hasFeat(c, 'Alert') ? pb : 0) + ckB + (c.iB || 0) - tired, cast, castMod: cm, dc: 8 + pb + cm, sa: pb + cm - tired, tired, multi: multiOf(c), slots: slotsFor(c), pp: 10 + skills.Perception, pi: 10 + skills.Investigation, pw: 10 + skills.Insight, ab, def: defenses(c), carry: ab[0] * 15, load: weight(c), vis: dvt ? dark : 0, dark, hd: k ? k.hd : 8 };
  /* anything typed over by hand wins; clearing it hands the number back to the rules */
  for (const k in ov) { const v = ov[k]; if (v == null) continue; const [a, b] = k.split('.'); if (b) { if (a === 'sv' && b in saves) saves[b] = v; if (a === 'sk' && b in skills) skills[b] = v; } else if (['ac', 'hp', 'speed', 'init', 'dc', 'sa', 'pp'].includes(k)) { out[k] = v; if (k === 'dc' || k === 'sa') casts.forEach(q => q[k] = v); } } if (ov.pp == null) out.pp = 10 + skills.Perception; out.pi = 10 + skills.Investigation; out.pw = 10 + skills.Insight;
  return fm ? shaped(c, out, fm) : out;
}
/* which class a spell is cast through: the best one that knows it */
const via = (k, s) => { const L = (k.casts || []).filter(q => s.c.includes(q.cls)), P = L.length ? L : k.casts || []; return P.reduce((a, q) => !a || q.mod > a.mod ? q : a, null) || { mod: k.castMod, dc: k.dc, sa: k.sa }; };
/* spell -> concrete numbers for a caster at a slot level */
function spellFx(s, lvl, slot, cm) {
  const up = Math.max(0, slot - s.l), step = s.l === 0 && s.sl ? (lvl >= 17 ? 4 : lvl >= 11 ? 3 : lvl >= 5 ? 2 : 1) : 1;
  const parts = (s.d || []).map(p => {
    let dice = p[0], b = p[1] + (p[3] ? cm : 0);
    if (step > 1 && !(s.pr && s.pr[2]) && dice) dice = dice.replace(/^(\d*)d/, (_, n) => (+n || 1) * step + 'd');
    return [dice, b, p[2]];
  });
  if (up && s.up) s.up.forEach((u, i) => { const p = parts.find(q => q[2] === u[2]) || parts[i]; if (!p) return; const a = /^(\d+)d(\d+)$/.exec(p[0]), z = /^(\d+)d(\d+)$/.exec(u[0]); if (a && z && a[2] === z[2]) p[0] = (+a[1] + z[1] * up) + 'd' + a[2]; else if (z) p[0] = (p[0] ? p[0] + '+' : '') + z[1] * up + 'd' + z[2]; p[1] += (u[1] || 0) * up; });
  const shots = s.pr ? (s.pr[2] ? (lvl >= 17 ? 4 : lvl >= 11 ? 3 : lvl >= 5 ? 2 : 1) : s.pr[0] + s.pr[1] * up) : 1;
  return { parts: parts.map(p => [(p[0] || '') + (p[1] ? (p[1] > 0 && p[0] ? '+' : '') + p[1] : ''), p[2]]).filter(p => p[0]), shots };
}
const POINT = { 8: 0, 9: 1, 10: 2, 11: 3, 12: 4, 13: 5, 14: 7, 15: 9 };
const STD = [15, 14, 13, 12, 10, 8];
const SIZE = { Tiny: 1, Small: 1, Medium: 1, Large: 2, Huge: 3, Gargantuan: 4 };
const monSize = m => SIZE[(m.ty || '').split(' ')[0]] || 1;
function difficulty(levels, xp) {
  if (!levels.length || !xp) return 'None';
  const b = [0, 1, 2].map(i => levels.reduce((a, l) => a + BUDGET[l - 1][i], 0));
  return xp <= b[0] ? 'Low' : xp <= b[1] ? 'Moderate' : xp <= b[2] ? 'High' : 'Beyond high';
}
return { mcl, lvOf, clsText, lacks, subsOf, subOf, subFx, grants, featuresOf, pactOf, prepOf, topOf, casters, learnable, hitDice, crNum, formOf, wildMax, wildOk, via, AB, ABN, SKILLS, DTYPES, CHARM, gainsAt, hasFeat, scores, CASTER, XP, POINT, STD, mod, sgn, load, get, roll, d20, critExpr, calc, hpMax, monMulti, slotsFor, spellFx, monSize, difficulty, data, use };
});
