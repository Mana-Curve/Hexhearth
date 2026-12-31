'use strict';
/* Likenesses: the ready-made ones ship with the site, everyone else is rendered once in the background and kept in this browser. */
const Portrait = (() => {
  const W = 288, H = 432, K = ['sk', 'hs', 'hc', 'bd', 'ey', 'ou', 'hw', 'mk', 'fr', 'li', 'cl'], BY = ['forest', 'hearth', 'harbour', 'hearth', 'arcane', 'hearth'];
  const norm = l => { const o = {}; for (const k of K) o[k] = (l && l[k]) | 0; o.oc = (l && l.oc) || '#6a4a7a'; o.bg = (l && l.bg) || '#3f8fd2'; o.bs = (l && l.bs) || BY[o.ou % 6]; return o; };
  const key = (l, sp) => { const o = norm(l); return sp + '|' + K.map(k => o[k]).join('.') + '|' + o.oc.toLowerCase() + o.bg.toLowerCase() + o.bs; };
  const done = new Map(), svgs = new Map(), wait = [], asked = new Set(); let busy = 0; const plain = Avatar.uri;
  const ship = (k, f) => done.set(k, { full: 'art/' + f + '.jpg', face: 'art/' + f + '-face.jpg' });
  for (const h of Content.HEROES) { ship(key(h.look, h.species), 'h-' + h.id); const o = Object.assign({}, h.look); for (const k of ['fr', 'li', 'cl', 'bs']) delete o[k]; ship(key(o, h.species), 'h-' + h.id); } const slug = n => n.toLowerCase().replace(/[^a-z]+/g, '-'); for (const c of Content.ADVENTURE.world) if (c.art && c.art.look) ship(key(c.art.look, c.art.sp), 'n-' + slug(c.name));
  /* a drawer in this browser for finished pictures */
  let db = null; const open = new Promise(ok => { try { const r = (indexedDB.deleteDatabase('hexhearth-art'), indexedDB.open('hexhearth-art-3d', 1)); r.onupgradeneeded = () => r.result.createObjectStore('p'); r.onsuccess = () => ok(db = r.result); r.onerror = () => ok(null); } catch (e) { ok(null); } });
  const load = k => open.then(d => d && new Promise(ok => { try { const r = d.transaction('p').objectStore('p').get(k); r.onsuccess = () => ok(r.result); r.onerror = () => ok(null); } catch (e) { ok(null); } })), keep = (k, v) => { if (db) try { db.transaction('p', 'readwrite').objectStore('p').put(v, k); } catch (e) {} };
  /* several workers share one picture, a band of rows each */
  let pool = null; const jobs = new Map(); let seq = 0;
  function hire() { pool = []; try { const v = document.documentElement.dataset.v, n = Math.max(1, Math.min(4, (navigator.hardwareConcurrency || 2) - 1)); for (let i = 0; i < n; i++) { const w = new Worker('js/sculpt.js' + (v ? '?v=' + v : '')); w.onmessage = e => { const j = jobs.get(e.data.id); jobs.delete(e.data.id); if (j) e.data.err ? j[1]() : j[0](e.data.px); }; w.onerror = () => { pool = []; for (const j of jobs.values()) j[1](); jobs.clear(); }; pool.push(w); } } catch (e) { pool = []; } }
  async function sculpt(look, sp, w, h, live) {
    if (!pool) hire(); const out = new Uint8ClampedArray(w * h * 4), B = []; for (let y = 0; y < h; y += 24) B.push([y, Math.min(h, y + 24)]);
    const one = async (wk, [y0, y1]) => { let px; if (wk) px = await new Promise((ok, bad) => { const id = ++seq; jobs.set(id, [ok, bad]); wk.postMessage({ id, look, sp, w, h, o: { y0, y1 } }); setTimeout(() => { if (jobs.delete(id)) bad(); }, 60000); }); else { await new Promise(ok => setTimeout(ok, 12)); px = Sculpt.render(look, sp, w, h, { y0, y1 }).px; } out.set(px, y0 * w * 4); }, run = async wk => { while (B.length) { if (live && !live()) throw 0; const b = B.shift(); try { await one(wk, b); } catch (e) { if (!wk) throw e; await one(null, b); wk = null; } } };
    await Promise.all(pool.length ? pool.map(run) : [run(null)]); return out;
  }
  /* they stand in front of their place, which falls softly out of focus */
  const places = new Map(), place = bs => { if (!places.has(bs)) places.set(bs, new Promise(ok => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = 'art/' + bs + '-s.jpg'; })); return places.get(bs); };
  async function stage(px, w, h, bs, W2, H2) {
    const c = document.createElement('canvas'), x = c.getContext('2d'), a = document.createElement('canvas'), im = await place(bs); c.width = W2; c.height = H2; x.imageSmoothingQuality = 'high'; x.fillStyle = '#1a1420'; x.fillRect(0, 0, W2, H2);
    if (im) { let t = document.createElement('canvas'), q = t.getContext('2d'); t.width = 30; t.height = 45; q.imageSmoothingQuality = 'high'; const sw = im.height / 1.5; q.drawImage(im, (im.width - sw) / 2, 0, sw, im.height, 0, 0, 30, 45); for (const n of [90, 240]) { const u = document.createElement('canvas'); u.width = n; u.height = n * 1.5; const v = u.getContext('2d'); v.imageSmoothingQuality = 'high'; v.drawImage(t, 0, 0, n, n * 1.5); v.globalAlpha = .5; const o = n / 45; for (const [k, l] of [[-o, 0], [o, 0], [0, -o], [0, o]]) v.drawImage(t, k, l, n, n * 1.5); t = u; } x.drawImage(t, -W2 * .04, -H2 * .04, W2 * 1.08, H2 * 1.08); }
    let g = x.createRadialGradient(W2 * .5, H2 * .34, W2 * .1, W2 * .5, H2 * .4, H2 * .7); g.addColorStop(0, 'rgba(255,240,215,.1)'); g.addColorStop(.5, 'rgba(10,8,16,.12)'); g.addColorStop(1, 'rgba(8,6,14,.62)'); x.fillStyle = g; x.fillRect(0, 0, W2, H2);
    a.width = w; a.height = h; a.getContext('2d').putImageData(new ImageData(px, w, h), 0, 0); x.drawImage(a, 0, 0, W2, H2); return c;
  }
  const blob = (c, q) => new Promise(ok => c.toBlob(b => ok(b), 'image/jpeg', q)), small = sp => sp === 'Halfling' || sp === 'Gnome' ? .05 : sp === 'Dwarf' ? .025 : 0;
  function face(cv, sp) { const c = document.createElement('canvas'); c.width = c.height = 200; const w = cv.width * .66; c.getContext('2d').drawImage(cv, cv.width * .17, cv.height * (.075 + small(sp)), w, w, 0, 0, 200, 200); return c; }
  function show(k, u) { done.set(k, u); const s = svgs.get(k); document.querySelectorAll('img').forEach(i => { if (i.dataset.pk === k) { i.src = u.full; i.classList.remove('raw'); } else if (s && i.src === s) i.src = u.face; }); if (typeof Board !== 'undefined' && App.playing) Board.poke(); }
  async function next() {
    if (busy || !wait.length) return; busy = 1; const [k, l, sp] = wait.pop();
    try { const old = await load(k); if (old && old.full) show(k, { full: URL.createObjectURL(old.full), face: URL.createObjectURL(old.face) }); else { if (!pool) hire(); const w = pool.length ? W : 160, h = w * 1.5, o = norm(l), cv = await stage(await sculpt(o, sp, w, h), w, h, o.bs, 432, 648), f = face(cv, sp), a = await blob(cv, .88), b = await blob(f, .88); keep(k, { full: a, face: b }); show(k, { full: URL.createObjectURL(a), face: URL.createObjectURL(b) }); } } catch (e) { asked.delete(k); }
    busy = 0; setTimeout(next, 40);
  }
  function want(l, sp, k) { if (!asked.has(k)) { asked.add(k); wait.push([k, l, sp]); setTimeout(next, 60); } }
  const memo = new Map(), raw = (l, sp, k) => { let s = svgs.get(k); if (!s) { s = plain(l, sp); svgs.set(k, s); } return s; }, kOf = (l, sp) => { const m = sp + JSON.stringify(l); let k = memo.get(m); if (!k) { if (memo.size > 600) memo.clear(); k = key(l, sp); memo.set(m, k); } return k; };
  Avatar.uri = (l, sp) => { const k = kOf(l, sp), d = done.get(k); if (d) return d.face; want(l, sp, k); return raw(l, sp, k); };
  /* the tall picture */
  const tag = (l, sp, cls, alt) => { const k = kOf(l, sp), d = done.get(k); if (!d) want(l, sp, k); return `<img class="pt ${d ? '' : 'raw'} ${cls || ''}" data-pk="${esc(k)}" src="${d ? d.full : raw(l, sp, k)}" alt="${esc(alt || '')}">`; };
  const hero = (c, cls) => c.img && App.v['img:' + c.img] ? `<img class="pt own ${cls || ''}" src="${App.v['img:' + c.img]}" alt="${esc(c.name)}">` : tag(c.look, c.species, cls, c.name);
  /* a quick look while someone is still choosing, then a sharper one once they pause */
  let turn = 0; async function sketch(img, l, sp) { const me = ++turn, live = () => me === turn && img.isConnected, k = kOf(l, sp), d = done.get(k); if (d) { img.src = d.full; img.classList.remove('raw', 'busy'); return; } img.classList.add('busy'); const o = norm(l); try { for (const w of [96, 264]) { const px = await sculpt(o, sp, w, w * 1.5, live); if (!live()) return; const c = await stage(px, w, w * 1.5, o.bs, 432, 648); if (!live()) return; img.src = c.toDataURL('image/jpeg', .9); img.classList.remove('raw'); if (!pool.length) break; } } catch (e) {} if (me === turn) img.classList.remove('busy'); }
  const stone = i => `<img class="pt" src="art/stone-${i % 3}.jpg" alt="">`;
  return { tag, hero, sketch, stone, key, norm, slug, face, stage, SMALL: small };
})();
