'use strict';
/* Painted likenesses: the ready-made ones ship with the site, everyone else is painted once in the background and kept in this browser. */
const Portrait = (() => {
  const W = 256, H = 384, K = ['sk', 'hs', 'hc', 'bd', 'ey', 'ou', 'hw', 'mk', 'fr', 'li', 'cl'], BY = ['forest', 'hearth', 'harbour', 'hearth', 'arcane', 'hearth'];
  const norm = l => { const o = {}; for (const k of K) o[k] = (l && l[k]) | 0; o.oc = (l && l.oc) || '#6a4a7a'; o.bg = (l && l.bg) || '#3f8fd2'; o.bs = (l && l.bs) || BY[o.ou % 6]; return o; };
  const key = (l, sp) => { const o = norm(l); return sp + '|' + K.map(k => o[k]).join('.') + '|' + o.oc.toLowerCase() + o.bg.toLowerCase() + o.bs; };
  const done = new Map(), svgs = new Map(), wait = [], asked = new Set(); let busy = 0, worker = null, tried = false, seq = 0, slow = false; const jobs = new Map(), plain = Avatar.uri;
  const ship = (k, f) => done.set(k, { full: 'art/' + f + '.jpg', face: 'art/' + f + '-face.jpg' });
  for (const h of Content.HEROES) { ship(key(h.look, h.species), 'h-' + h.id); const o = Object.assign({}, h.look); for (const k of ['fr', 'li', 'cl', 'bs']) delete o[k]; ship(key(o, h.species), 'h-' + h.id); } const slug = n => n.toLowerCase().replace(/[^a-z]+/g, '-'); for (const c of Content.ADVENTURE.world) if (c.art && c.art.look) ship(key(c.art.look, c.art.sp), 'n-' + slug(c.name));
  /* a drawer in this browser for finished pictures */
  let db = null; const open = new Promise(ok => { try { const r = indexedDB.open('hexhearth-art', 1); r.onupgradeneeded = () => r.result.createObjectStore('p'); r.onsuccess = () => ok(db = r.result); r.onerror = () => ok(null); } catch (e) { ok(null); } });
  const load = k => open.then(d => d && new Promise(ok => { try { const r = d.transaction('p').objectStore('p').get(k); r.onsuccess = () => ok(r.result); r.onerror = () => ok(null); } catch (e) { ok(null); } })), keep = (k, v) => { if (db) try { db.transaction('p', 'readwrite').objectStore('p').put(v, k); } catch (e) {} };
  function sculpt(look, sp, w, h, o) {
    if (!tried) { tried = true; try { const v = document.documentElement.dataset.v; worker = new Worker('js/sculpt.js' + (v ? '?v=' + v : '')); worker.onmessage = e => { const j = jobs.get(e.data.id); jobs.delete(e.data.id); if (j) e.data.err ? j[1]() : j[0](e.data.px); }; worker.onerror = () => { worker = null; for (const j of jobs.values()) j[1](); jobs.clear(); }; } catch (e) { worker = null; } }
    if (worker) return new Promise((ok, bad) => { const id = ++seq; jobs.set(id, [ok, bad]); worker.postMessage({ id, look, sp, w, h, o }); setTimeout(() => { if (jobs.has(id)) { jobs.delete(id); bad(); } }, 90000); });
    return new Promise(ok => setTimeout(() => ok(Sculpt.render(look, sp, w, h, o).px), 30));
  }
  const opt = { focus: [.5, .32, .3, .24], keep: [.5, .3, .2, .13, .5], seed: 9 };
  const blob = (c, q) => new Promise(ok => c.toBlob(b => ok(b), 'image/jpeg', q)), small = sp => sp === 'Halfling' || sp === 'Gnome' ? .05 : sp === 'Dwarf' ? .025 : 0;
  function face(cv, sp) { const c = document.createElement('canvas'); c.width = c.height = 200; const w = cv.width * .66; c.getContext('2d').drawImage(cv, cv.width * .17, cv.height * (.075 + small(sp)), w, w, 0, 0, 200, 200); return c; }
  function show(k, u) { done.set(k, u); const s = svgs.get(k); document.querySelectorAll('img').forEach(i => { if (i.dataset.pk === k) { i.src = u.full; i.classList.remove('raw'); } else if (s && i.src === s) i.src = u.face; }); if (typeof Board !== 'undefined' && App.playing) Board.poke(); }
  async function next() {
    if (busy || !wait.length) return; busy = 1; const [k, l, sp] = wait.pop();
    try { const old = await load(k); if (old && old.full) show(k, { full: URL.createObjectURL(old.full), face: URL.createObjectURL(old.face) }); else { const w = worker || !tried ? W : 160, h = w * 1.5, px = await sculpt(norm(l), sp, w, h, {}), cv = Brush.paint(px, w, h, Object.assign({ scale: 400 / w }, opt)), f = face(cv, sp), a = await blob(cv, .84), b = await blob(f, .84); keep(k, { full: a, face: b }); show(k, { full: URL.createObjectURL(a), face: URL.createObjectURL(b) }); } } catch (e) { asked.delete(k); }
    busy = 0; setTimeout(next, 40);
  }
  function want(l, sp, k) { if (!asked.has(k)) { asked.add(k); wait.push([k, l, sp]); setTimeout(next, 60); } }
  const memo = new Map(), raw = (l, sp, k) => { let s = svgs.get(k); if (!s) { s = plain(l, sp); svgs.set(k, s); } return s; }, kOf = (l, sp) => { const m = sp + JSON.stringify(l); let k = memo.get(m); if (!k) { if (memo.size > 600) memo.clear(); k = key(l, sp); memo.set(m, k); } return k; };
  Avatar.uri = (l, sp) => { const k = kOf(l, sp), d = done.get(k); if (d) return d.face; want(l, sp, k); return raw(l, sp, k); };
  /* the tall picture */
  const tag = (l, sp, cls, alt) => { const k = kOf(l, sp), d = done.get(k); if (!d) want(l, sp, k); return `<img class="pt ${d ? '' : 'raw'} ${cls || ''}" data-pk="${esc(k)}" src="${d ? d.full : raw(l, sp, k)}" alt="${esc(alt || '')}">`; };
  const hero = (c, cls) => c.img && App.v['img:' + c.img] ? `<img class="pt own ${cls || ''}" src="${App.v['img:' + c.img]}" alt="${esc(c.name)}">` : tag(c.look, c.species, cls, c.name);
  /* a fast sketch while someone is still choosing */
  let turn = 0; async function sketch(img, l, sp) { const me = ++turn, k = kOf(l, sp), d = done.get(k); if (d) { img.src = d.full; img.classList.remove('raw'); return; } img.classList.add('busy'); try { const px = await sculpt(norm(l), sp, 128, 192, {}); if (me !== turn) return; img.src = Brush.paint(px, 128, 192, { scale: 3, seed: 9, layers: [[8, 1, 0, 7], [4, .8, 14, 6], [1.8, .8, 14, 5]], keep: [.5, .3, .22, .14, .6] }).toDataURL('image/jpeg', .85); img.classList.remove('raw'); } catch (e) {} if (me === turn) img.classList.remove('busy'); }
  const stone = i => `<img class="pt" src="art/stone-${i % 3}.jpg" alt="">`;
  return { tag, hero, sketch, stone, key, norm, slug, face, SMALL: small };
})();
