/* The campaign around the table: linked pages about the world, session plans with fights ready to run, and the journal. */
(function (root, make) { if (typeof module === 'object' && module.exports) module.exports = make(require('./rules.js')); else root.Lore = make(root.Rules); })(this, function (R) {
'use strict';
const KINDS = { who: ['Person', 'People', 'person'], where: ['Place', 'Places', 'compass'], faction: ['Faction', 'Factions', 'shield'], thing: ['Thing', 'Things', 'crown'], lore: ['Legend', 'Legends', 'scroll-unfurled'] };
const MAX = { cards: 200, plans: 60, book: 80 };
/* experience budget for one hero at levels 1 to 20: low, moderate, high (SRD 5.2.1) */
const BUDGET = [[50, 75, 100], [100, 150, 200], [150, 225, 400], [250, 375, 500], [500, 750, 1100], [600, 1000, 1400], [750, 1300, 1700], [1000, 1700, 2100], [1300, 2000, 2600], [1600, 2300, 3100], [1900, 2900, 4100], [2200, 3700, 4700], [2600, 4200, 5400], [2900, 4900, 6200], [3300, 5400, 7800], [3800, 6100, 9800], [4500, 7200, 11700], [5000, 8700, 14200], [5500, 10700, 17200], [6400, 13200, 22000]];
const blank = () => ({ cards: [], map: '', seed: 0, mapOn: false });
const names = c => [c.name].concat((c.aka || '').split(',')).map(n => n.trim()).filter(Boolean);
/* split a text at every @name that belongs to a page; the longest name wins */
function split(text, list) {
  const L = []; for (const c of list) for (const n of names(c)) L.push([n.toLowerCase(), c]); L.sort((a, b) => b[0].length - a[0].length);
  const out = [], low = text.toLowerCase(); let from = 0;
  for (let i = text.indexOf('@'); i >= 0; i = text.indexOf('@', i + 1)) { const m = L.find(q => low.startsWith(q[0], i + 1) && !/[\p{L}\p{N}]/u.test(text.charAt(i + 1 + q[0].length))); if (!m) continue; if (i > from) out.push({ t: text.slice(from, i) }); out.push({ t: text.substr(i + 1, m[0].length), c: m[1] }); from = i + 1 + m[0].length; i = from - 1; }
  if (from < text.length) out.push({ t: text.slice(from) }); return out;
}
const mentions = (text, list) => [...new Set(split(text || '', list).filter(q => q.c).map(q => q.c))];
/* how hard a fight is for these heroes */
function threat(xp, levels) { if (!levels.length || !xp) return { k: 0, t: levels.length ? 'No creatures yet' : 'No heroes to compare with' }; const b = [0, 1, 2].map(i => levels.reduce((n, l) => n + BUDGET[Math.max(1, Math.min(20, l)) - 1][i], 0)); const k = xp > b[2] * 1.25 ? 5 : xp > b[2] ? 4 : xp > b[1] ? 3 : xp > b[0] ? 2 : 1; return { k, b, t: ['', 'Easy', 'Moderate', 'Hard', 'Very hard', 'Deadly'][k] }; }
const xpOf = (s, m) => { const q = m.brew ? (s.brew || {})[m.brew] : R.get('monsters', m.n); return q ? q.xp * m.c : 0; };

/* X carries the engine's own tools. Returns true when the action was one of ours. */
function act(X) {
  const { s, a, dm, seat, ev, no, need, str, int, own, nid, say } = X, W = s.world, me = dm ? 'dm' : seat.id;
  const card = id => W.cards.find(c => c.id === id) || no('That page is gone.'), plan = id => s.plans.find(p => p.id === id) || no('That plan is gone.'), page = id => s.book.find(b => b.id === id) || no('That chapter is gone.');
  const made = (k, id) => ev.push({ e: 'made', to: me, k, id });
  switch (a.type) {
    case 'card': {
      let c = a.id ? card(a.id) : null; if (!dm) { if (!c || !c.shown || !own(a, 'pt')) need(); c.pt = str(a.pt, 4000); return true; }
      const name = own(a, 'name') ? str(a.name, 60).replace(/[@\n,]/g, ' ').replace(/\s+/g, ' ').trim() : c && c.name; if (!name) no('Give this page a name.');
      if (W.cards.some(q => q !== c && q.name.toLowerCase() === name.toLowerCase())) no('There is already a page called ' + name + '.');
      const fresh = !c; if (fresh) { if (W.cards.length >= MAX.cards) no('Two hundred pages is the limit.'); c = { id: nid(s, 'w'), k: 'who', name, aka: '', text: '', dm: '', pt: '', img: '', shown: false, links: [], pin: null }; W.cards.push(c); }
      if (own(a, 'img')) try { X.setImg(c, 'img', a.img, 300000); } catch (e) { if (fresh) W.cards.pop(); throw e; }
      if (c.name !== name) { rename(s, c.name, name); c.name = name; }
      if (own(KINDS, a.k)) c.k = a.k; if (own(a, 'aka')) c.aka = str(a.aka, 120).replace(/[@\n]/g, ' '); if (own(a, 'text')) c.text = str(a.text, 8000); if (own(a, 'dm')) c.dm = str(a.dm, 6000); if (own(a, 'pt')) c.pt = str(a.pt, 4000);
      if (own(a, 'pin')) c.pin = Array.isArray(a.pin) ? [int(a.pin[0], 0, 1000), int(a.pin[1], 0, 1000)] : null;
      if (own(a, 'shown')) { const was = c.shown; c.shown = !!a.shown; if (c.shown && !was) { say(s, { k: 'sys', txt: 'New in the world: ' + c.name + '.' }); ev.push({ e: 'card', id: c.id }); } }
      if (fresh) made('card', c.id); return true; }
    case 'card.del': { need(); const c = card(a.id), i = W.cards.indexOf(c); X.mark({ back: { k: 'card', v: c, i, img: s.imgs[c.img] } }); W.cards.splice(i, 1); X.dropImgs(); return true; }
    case 'card.link': { need(); const c = card(a.id), to = String(a.to || ''); if (to === c.id || !(W.cards.some(q => q.id === to) || own(s.chars, to))) no('Choose a page to connect.'); c.links = c.links.filter(l => l.to !== to); if (c.links.length >= 24) no('Twenty-four connections is the limit.'); c.links.push({ to, t: str(a.t, 40).trim() || 'connected to', h: a.h ? 1 : 0 }); return true; }
    case 'card.unlink': { need(); const c = card(a.id); c.links = c.links.filter(l => l.to !== a.to); return true; }
    case 'world': { need(); if (own(a, 'img')) { X.setImg(W, 'map', a.img, 1150000); W.seed = 0; } if (own(a, 'seed')) { W.map = ''; W.seed = int(a.seed, 0, 1e6, 0); X.dropImgs(); } if (!W.map && !W.seed) W.mapOn = false; if (own(a, 'mapOn')) { const was = W.mapOn; W.mapOn = !!a.mapOn && !!(W.map || W.seed); if (W.mapOn && !was) say(s, { k: 'sys', txt: 'The party has a map of the world.' }); } return true; }
    case 'world.adv': { need(); seed(X, X.A); return true; }

    case 'plan': { need(); let p = a.id ? plan(a.id) : null; if (!p) { if (s.plans.length >= MAX.plans) no('Sixty session plans is the limit.'); p = { id: nid(s, 'q'), title: '', text: '', done: false, enc: [] }; s.plans.push(p); made('plan', p.id); } if (own(a, 'title')) p.title = str(a.title, 80); if (own(a, 'text')) p.text = str(a.text, 12000); if (own(a, 'done')) p.done = !!a.done; return true; }
    case 'plan.del': { need(); const p = plan(a.id), i = s.plans.indexOf(p); X.mark({ back: { k: 'plan', v: p, i } }); s.plans.splice(i, 1); return true; }
    case 'plan.enc': { need(); const p = plan(a.id); if (a.del) { p.enc = p.enc.filter(e => e.id !== a.del); return true; } const mons = cleanMons(s, a.mons, X); if (!mons.length) no('Add at least one creature.'); let e = a.eid && p.enc.find(q => q.id === a.eid); if (!e) { if (p.enc.length >= 12) no('Twelve fights in one plan is the limit.'); e = { id: nid(s, 'e') }; p.enc.push(e); } e.name = str(a.name, 60).trim() || 'Fight'; e.sc = own(s.scenes, a.sc) ? a.sc : ''; e.mons = mons; return true; }
    case 'plan.run': { need(); const e = plan(a.id).enc.find(q => q.id === a.eid) || no('That fight is gone.'); X.mark(); X.quiet(() => {
      const id = e.sc && own(s.scenes, e.sc) ? e.sc : a.go ? s.active : s.dmView, sc = s.scenes[id]; if (a.go && id !== s.active) X.go(id);
      let T = sc.toks.filter(t => t.enc === e.id && t.hp > 0); if (T.length) { if (!a.go) no('They are already waiting in ' + sc.name + '.'); T.forEach(t => t.hid = false); }
      else { const at = X.arrive(sc), old = new Set(sc.toks); for (const m of e.mons) for (let i = 0; i < m.c; i++) X.addMon(sc, m.n, at[0], at[1], { hid: !a.go, brew: m.brew }); T = sc.toks.filter(t => !old.has(t)); T.forEach(t => t.enc = e.id); }
      if (a.go) { if (s.init.on) T.forEach(t => s.init.list.some(q => q.tok === t.id) || X.run({ type: 'init.add', tok: t.id })); else X.run({ type: 'init.start', skipHidden: 1, only: T.map(t => t.id) }); } else { s.dmView = id; }
    }); return true; }

    case 'book': { let b = a.id ? page(a.id) : null; if (b && !dm && b.by !== me) no('Only its writer or the Dungeon Master can change that chapter.'); if (!b) { if (s.book.length >= MAX.book) no('Eighty chapters is the limit.'); b = { id: nid(s, 'b'), title: '', text: '', t: X.clock(), at: Date.now(), by: me, who: X.myName, shown: !dm }; s.book.push(b); made('book', b.id); } if (own(a, 'title')) b.title = str(a.title, 80); if (own(a, 'text')) b.text = str(a.text, 20000); if (own(a, 'day')) b.t = int(a.day, 1, 3650, 1) * 1440 - 1440 + b.t % 1440; if (dm && own(a, 'shown')) { const was = b.shown; b.shown = !!a.shown; if (b.shown && !was) say(s, { k: 'sys', txt: 'New in the journal: ' + (b.title || 'Untitled') + '.' }); } return true; }
    case 'book.del': { const b = page(a.id), i = s.book.indexOf(b); if (!dm && b.by !== me) no('Only its writer or the Dungeon Master can remove that chapter.'); X.mark({ back: { k: 'book', v: b, i } }); s.book.splice(i, 1); return true; }
    case 'book.move': { need(); const b = page(a.id), i = s.book.indexOf(b), j = i + (a.v < 0 ? -1 : 1); if (j < 0 || j >= s.book.length) return true; s.book.splice(i, 1); s.book.splice(j, 0, b); return true; }
    case 'book.read': { need(); const b = page(a.id); b.shown = true; ev.push({ e: 'book', id: b.id }); say(s, { k: 'sys', txt: 'The journal opens at ' + (b.title || 'Untitled') + '.' }); return true; }
  }
  return false;
}
const quote = t => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
/* a renamed page keeps every mention of it alive */
function rename(s, old, name) { const re = new RegExp('@' + quote(old) + '(?![\\p{L}\\p{N}])', 'giu'), f = t => t ? t.replace(re, () => '@' + name) : t; s.world.cards.forEach(c => { c.text = f(c.text); c.dm = f(c.dm); c.pt = f(c.pt); }); s.plans.forEach(p => p.text = f(p.text)); s.book.forEach(b => b.text = f(b.text)); s.handouts.forEach(h => h.text = f(h.text)); s.notes = f(s.notes); }
function cleanMons(s, L, X) { const out = []; for (const m of (Array.isArray(L) ? L : []).slice(0, 12)) { if (!m || typeof m !== 'object') continue; const c = X.int(m.c, 1, 20, 1); if (m.brew && X.own(s.brew, m.brew)) out.push({ n: s.brew[m.brew].n, brew: m.brew, c }); else if (!m.brew && R.get('monsters', m.n)) out.push({ n: m.n, c }); } return out; }
/* undoing a deletion puts the page back and leaves everything written since alone */
function back(s, b) { const L = b.k === 'card' ? s.world.cards : b.k === 'plan' ? s.plans : s.book; if (L.some(q => q.id === b.v.id)) return; if (b.v.img) { if (b.img) s.imgs[b.v.img] = b.img; else b.v.img = ''; } L.splice(Math.min(b.i, L.length), 0, b.v); }

/* what one person may read */
function view(s, dm, out, mm) {
  const W = s.world, k = dm ? 'loreD' : 'loreP';
  const q = mm[k] || (mm[k] = (() => {
    const o = {}, cards = dm ? W.cards : W.cards.filter(c => c.shown), seen = new Set(cards.map(c => c.id)), map = dm || W.mapOn; cards.forEach(c => { o['w:' + c.id] = dm ? c : { id: c.id, k: c.k, name: c.name, aka: c.aka, text: c.text, pt: c.pt, img: c.img, shown: true, links: c.links.filter(l => !l.h && (seen.has(l.to) || Object.prototype.hasOwnProperty.call(s.chars, l.to))).map(l => ({ to: l.to, t: l.t })), pin: map ? c.pin : null }; if (c.img && s.imgs[c.img]) o['img:' + c.img] = s.imgs[c.img]; });
    const book = dm ? s.book : s.book.filter(b => b.shown); book.forEach(b => o['b:' + b.id] = b);
    o.world = { ids: cards.map(c => c.id), book: book.map(b => b.id), map: map ? W.map : '', seed: map ? W.seed : 0, mapOn: W.mapOn }; if (map && W.map && s.imgs[W.map]) o['img:' + W.map] = s.imgs[W.map]; if (dm) o.plans = s.plans; return o;
  })()); Object.assign(out, q);
}

/* read these parts back from a save, trusting nothing in it */
function revive(s, raw, X) {
  const { str, int, own } = X, id = i => typeof i === 'string' && /^\w{1,16}$/.test(i), arr = (v, n) => (Array.isArray(v) ? v : []).filter(q => q && typeof q === 'object').slice(0, n), W = blank(), r = raw.world && typeof raw.world === 'object' ? raw.world : {}; const once = (L, seen) => L.filter(q => id(q.id) && !seen.has(q.id) && seen.add(q.id));
  W.cards = once(arr(r.cards, MAX.cards), new Set()).map(c => ({ id: c.id, k: own(KINDS, c.k) ? c.k : 'who', name: str(c.name, 60).replace(/[@\n]/g, ' ').trim() || 'Unnamed', aka: str(c.aka, 120), text: str(c.text, 8000), dm: str(c.dm, 6000), pt: str(c.pt, 4000), img: own(s.imgs, c.img) ? c.img : '', shown: !!c.shown, links: arr(c.links, 24).filter(l => id(l.to)).map(l => ({ to: l.to, t: str(l.t, 40) || 'connected to', h: l.h ? 1 : 0 })), pin: Array.isArray(c.pin) ? [int(c.pin[0], 0, 1000), int(c.pin[1], 0, 1000)] : null }));
  const ids = new Set(W.cards.map(c => c.id)); W.cards.forEach(c => c.links = c.links.filter(l => ids.has(l.to) || own(s.chars, l.to))); W.map = own(s.imgs, r.map) ? r.map : ''; W.seed = W.map ? 0 : int(r.seed, 0, 1e6, 0); W.mapOn = !!r.mapOn && !!(W.map || W.seed); s.world = W;
  s.plans = once(arr(raw.plans, MAX.plans), new Set()).map(p => ({ id: p.id, title: str(p.title, 80), text: str(p.text, 12000), done: !!p.done, enc: once(arr(p.enc, 12), new Set()).map(e => ({ id: e.id, name: str(e.name, 60) || 'Fight', sc: own(s.scenes, e.sc) ? e.sc : '', mons: cleanMons(s, e.mons, X) })).filter(e => e.mons.length) }));
  s.book = once(arr(raw.book, MAX.book), new Set()).map(b => ({ id: b.id, title: str(b.title, 80), text: str(b.text, 20000), t: int(b.t, 0, 5256000, 480), at: int(b.at, 0, 4e12, 0), by: str(b.by, 20) || 'dm', who: str(b.who, 30), shown: !!b.shown }));
}
/* the pages, plan and first chapter that come with an adventure; anything already there is left alone */
function seed(X, A) {
  const { s, nid } = X, W = s.world, by = {}; for (const c of A.world || []) { const old = W.cards.find(q => q.name === c.name); if (old || W.cards.length >= MAX.cards) { if (old) by[c.name] = old; continue; } const n = by[c.name] = { id: nid(s, 'w'), k: c.k, name: c.name, aka: c.aka || '', text: c.text || '', dm: c.dm || '', pt: '', img: '', shown: !!c.shown, links: [], pin: c.pin || null }; W.cards.push(n); }
  for (const c of A.world || []) for (const l of c.links || []) { const f = by[c.name], t = by[l[0]]; if (f && t && !f.links.some(q => q.to === t.id)) f.links.push({ to: t.id, t: l[1], h: l[2] ? 1 : 0 }); }
  if (!W.map && !W.seed) W.seed = A.map || 0; const P = A.plan; if (P && !s.plans.some(p => p.title === P.title) && s.plans.length < MAX.plans) s.plans.push({ id: nid(s, 'q'), title: P.title, text: P.text, done: false, enc: P.enc.map(e => ({ id: nid(s, 'e'), name: e.name, sc: s.order.slice().reverse().find(i => s.scenes[i].name === e.sc) || '', mons: e.mons })) });
  const B = A.book; if (B && !s.book.some(b => b.title === B.title) && s.book.length < MAX.book) s.book.push({ id: nid(s, 'b'), title: B.title, text: B.text, t: X.clock(), at: Date.now(), by: 'dm', who: s.dm.name, shown: true });
}
return { KINDS, MAX, BUDGET, blank, names, split, mentions, threat, xpOf, act, back, view, revive, seed };
});
