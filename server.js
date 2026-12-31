'use strict';
/* Hexhearth server. No dependencies: node server.js */
const http = require('http'), fs = require('fs'), path = require('path'), zlib = require('zlib'), crypto = require('crypto');
const R = require('./public/js/rules.js'), E = require('./public/js/engine.js');
const PUB = path.join(__dirname, 'public'), DIR = process.env.DATA_DIR || path.join(__dirname, 'saves'), PORT = process.env.PORT || 3000;
const data = {}; for (const k of ['monsters', 'spells', 'classes', 'species', 'backgrounds', 'conditions', 'weapons', 'armor', 'items', 'feats', 'subclasses']) data[k] = JSON.parse(fs.readFileSync(path.join(PUB, 'data', k + '.json'), 'utf8'));
R.load(data); fs.mkdirSync(DIR, { recursive: true });

const rooms = new Map();                       // code -> {s, conns:Set, dirty, used}
const key = () => crypto.randomBytes(18).toString('base64url'), rng = () => crypto.randomInt(0, 2 ** 32) / 2 ** 32;
const LET = 'BCDFGHJKLMNPQRSTVWXZ', newCode = () => { for (;;) { let c = ''; for (let i = 0; i < 5; i++) c += LET[crypto.randomInt(LET.length)]; if (!rooms.has(c) && !fs.existsSync(file(c))) return c; } };
const okCode = c => typeof c === 'string' && /^[A-Z]{5}$/.test(c), file = c => path.join(DIR, c + '.json');
const same = (a, b) => { a = Buffer.from(String(a || '')); b = Buffer.from(String(b || '')); return a.length > 0 && a.length === b.length && crypto.timingSafeEqual(a, b); };
function room(c) { if (!okCode(c)) return null; let r = rooms.get(c); if (!r) { try { const s = JSON.parse(fs.readFileSync(file(c), 'utf8')); r = { s, conns: new Set() }; rooms.set(c, r); } catch (e) { return null; } } r.used = Date.now(); return r; }
function save(c, r) { r.dirty = false; const tmp = file(c) + '.tmp'; fs.writeFile(tmp, JSON.stringify(r.s), e => { if (e) return console.error('save failed', e.message); fs.rename(tmp, file(c), () => {}); }); }
function auth(r, k) { if (same(k, r.s.dm.key)) return { dm: true }; const p = r.s.seats.find(q => same(k, q.key)); return p ? { seat: p.id } : null; }

const online = r => { const o = {}; for (const c of r.conns) o[c.who.dm ? 'dm' : c.who.seat] = 1; return o; };
/* seat keys must never leave the server except to their owner or the DM's backup */
/* everyone's screen is compared with what they were last sent; the log and the heroes go out as additions, because they are large and change every roll */
function push(r, ev) {
  const on = online(r), memo = {}, txt = new Map(), js = o => { if (o === null || typeof o !== 'object') return JSON.stringify(o); let j = txt.get(o); if (j === undefined) { j = JSON.stringify(o); txt.set(o, j); } return j; };
  for (const c of [...r.conns]) {
    /* a phone that stopped listening is let go; it catches up when it reconnects */
    if (c.res.writableLength > 6e6) { c.res.destroy(); continue; }
    const v = E.view(r.s, c.who, on, memo), d = []; const put = (k, j) => d.push(JSON.stringify(k) + ':' + j);
    for (const k in v) {
      if (k === 'log') { const now = v.log.map(js), old = c.log; c.log = now; if (old && now.length) { const x = old.indexOf(now[0]), n = old.length - x; if (x >= 0 && n <= now.length && old.every((q, i) => i < x || q === now[i - x])) { if (x || n < now.length) put('log+', '{"x":' + x + ',"a":[' + now.slice(n).join() + ']}'); continue; } } put('log', '[' + now.join() + ']'); continue; }
      if (k === 'chars') { const now = {}, old = c.chars, ids = Object.keys(v.chars); for (const i of ids) now[i] = js(v.chars[i]); c.chars = now; if (old && Object.keys(old).every((q, i) => q === ids[i])) { const ch = ids.filter(i => old[i] !== now[i]); if (ch.length) put('chars+', '{' + ch.map(i => JSON.stringify(i) + ':' + now[i]).join() + '}'); } else put('chars', js(v.chars)); continue; }
      const j = js(v[k]); if (j !== undefined && c.last[k] !== j) { c.last[k] = j; put(k, j); }
    }
    for (const k in c.last) if (/^(img|w|b|k|j):/.test(k) && !(k in v)) delete c.last[k];
    const e = ev && ev.length ? E.filterEv(r.s, c.who, ev, v) : []; if (d.length || e.length) c.res.write('{"d":{' + d.join() + '},"e":' + JSON.stringify(e) + '}\n');
  }
}

const hits = new Map(); setInterval(() => hits.clear(), 60000).unref();
const limit = (req, k, n) => { const ip = (req.headers['x-forwarded-for'] || '').split(',')[0].trim() || req.socket.remoteAddress, q = k + ip, v = (hits.get(q) || 0) + 1; hits.set(q, v); return v > n; };
const reply = (res, code, o) => { const b = JSON.stringify(o); res.writeHead(code, { 'content-type': 'application/json', 'cache-control': 'no-store' }); res.end(b); };
const body = (req, max) => new Promise((ok, bad) => { let n = 0; const a = []; req.on('data', c => { n += c.length; if (n > max) { bad(new Error('That is too large to send.')); req.destroy(); } else a.push(c); }); req.on('end', () => { try { const o = JSON.parse(Buffer.concat(a).toString('utf8') || '{}'); ok(o && typeof o === 'object' ? o : {}); } catch (e) { bad(new Error('Unreadable request.')); } }); req.on('error', bad); });

const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.woff2': 'font/woff2', '.webmanifest': 'application/manifest+json', '.txt': 'text/plain; charset=utf-8' }, cache = new Map();
/* every script, style and data file carries this version in its address, so browsers keep them for good and still see an update at once */
const VER = (() => { const h = crypto.createHash('sha1'); for (const d of ['', 'js', 'data']) for (const f of fs.readdirSync(path.join(PUB, d)).sort()) if (/\.(js|css|json|html)$/.test(f)) h.update(fs.readFileSync(path.join(PUB, d, f))); return h.digest('hex').slice(0, 10); })();
const PAGE = fs.readFileSync(path.join(PUB, 'index.html'), 'utf8').replace('<html lang="en">', `<html lang="en" data-v="${VER}">`).replace(/(src|href)="((?:js\/|style)[^"]+)"/g, `$1="$2?v=${VER}"`);
const CSP = "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; font-src 'self'; worker-src 'self' blob:; img-src 'self' data: blob:; connect-src 'self'; frame-ancestors 'self'; base-uri 'none'; form-action 'none'";
const esc = q => String(q).replace(/[&<>"']/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]));
/* what a chat app shows under a pasted link: an invitation, if the link is one */
function page(req, q) {
  const host = /^[\w.:-]{1,120}$/.test(req.headers.host || '') ? req.headers.host : 'localhost', base = (/https/.test(req.headers['x-forwarded-proto'] || '') ? 'https' : 'http') + '://' + host, cut = (k, n) => (q.get(k) || '').replace(/\s+/g, ' ').trim().slice(0, n);
  const t = /^[A-Za-z]{5}$/.test(q.get('join') || '') && cut('t', 60), d = cut('d', 30), title = t ? `${d || 'Your Dungeon Master'} invites you to ${t}` : 'Hexhearth', text = t ? 'Take a seat, choose a hero and play in your browser. Nothing to install.' : 'Gather the party, roll the dice, keep the story. A Dungeons and Dragons table in your browser.', m = (k, v) => `<meta property="og:${k}" content="${esc(v)}">`;
  return PAGE.replace(/<!--share-->[\s\S]*<!--\/share-->/, () => m('type', 'website') + m('site_name', 'Hexhearth') + m('title', title) + m('description', text) + m('image', base + '/og.jpg') + m('image:width', '1200') + m('image:height', '630') + '<meta name="twitter:card" content="summary_large_image">');
}
function send(req, res, h, b, z) {
  const ae = req.headers['accept-encoding'] || ''; h.vary = 'accept-encoding';
  if (z.br && /\bbr\b/.test(ae)) { h['content-encoding'] = 'br'; res.writeHead(200, h); return res.end(z.br); } if (z.gz && /gzip/.test(ae)) { h['content-encoding'] = 'gzip'; res.writeHead(200, h); return res.end(z.gz); } res.writeHead(200, h); res.end(b);
}
function load(f) { let c = cache.get(f); if (c) return c; let b; try { b = fs.readFileSync(f); } catch (e) { return null; } const ext = path.extname(f), z = {}; if (/\.(js|css|json|svg|txt|webmanifest)$/.test(ext)) { z.gz = zlib.gzipSync(b); z.br = zlib.brotliCompressSync(b, { params: { [zlib.constants.BROTLI_PARAM_QUALITY]: b.length > 5e5 ? 5 : 9 } }); } c = { b, z, tag: '"' + crypto.createHash('sha1').update(b).digest('base64url').slice(0, 16) + '"', type: MIME[ext] || 'application/octet-stream' }; cache.set(f, c); return c; }
function serve(req, res, u, q) {
  const safe = { 'x-content-type-options': 'nosniff', 'referrer-policy': 'same-origin' };
  if (u === '/' || u === '/index.html') { const b = Buffer.from(page(req, q)); return send(req, res, Object.assign({ 'content-type': MIME['.html'], 'cache-control': 'no-cache', 'content-security-policy': CSP }, safe), b, { gz: zlib.gzipSync(b) }); }
  const f = path.normalize(path.join(PUB, u)); if (!f.startsWith(PUB + path.sep)) return reply(res, 404, { err: 'Not found' }); const c = load(f); if (!c) return reply(res, 404, { err: 'Not found' });
  const h = Object.assign({ 'content-type': c.type, etag: c.tag, 'cache-control': q.get('v') === VER || /\.woff2$/.test(f) ? 'public, max-age=31536000, immutable' : /\.(png|jpg|svg)$/.test(f) ? 'public, max-age=86400' : 'no-cache' }, safe);
  if (req.headers['if-none-match'] === c.tag) { res.writeHead(304, h); return res.end(); } send(req, res, h, c.b, c.z);
}

const server = http.createServer(async (req, res) => {
  const u = decodeURIComponentSafe(req.url.split('?')[0]);
  try {
    if (req.method === 'GET') { if (u === '/api/health') return reply(res, 200, { ok: 1, app: 'hexhearth' }); return serve(req, res, u, new URLSearchParams(req.url.split('?')[1] || '')); }
    if (req.method !== 'POST') return reply(res, 405, { err: 'Method not allowed' });
    const b = await body(req, u === '/api/restore' ? 2e7 : 1.4e6);
    if (u === '/api/create') {
      if (limit(req, 'c', 12)) return reply(res, 429, { err: 'Too many new tables. Wait a minute and try again.' });
      const c = newCode(), k = key(), s = E.create(c, b.name, b.dm, { key: k, preset: b.preset }); const r = { s, conns: new Set(), used: Date.now() }; rooms.set(c, r); save(c, r); return reply(res, 200, { code: c, key: k, role: 'dm' });
    }
    const code = String(b.code || '').toUpperCase();
    if (u === '/api/restore') {
      if (limit(req, 'r', 10)) return reply(res, 429, { err: 'Too many restores. Wait a minute and try again.' });
      const live = room(code); if (live) { if (auth(live, b.key)?.dm !== true) return reply(res, 403, { err: 'That table is already running.' }); return reply(res, 200, { code, key: b.key, role: 'dm' }); }
      const s = E.revive(b.save); if (!s) return reply(res, 400, { err: 'That save file could not be read.' });
      const c = okCode(code) ? code : newCode(), k = typeof b.key === 'string' && b.key.length > 15 ? b.key.slice(0, 60) : key(); s.code = c; s.dm.key = k; if (!okCode(code)) { s.seats = []; Object.values(s.chars).forEach(q => q.owner = null); }
      const r = { s, conns: new Set(), used: Date.now() }; rooms.set(c, r); save(c, r); return reply(res, 200, { code: c, key: k, role: 'dm' });
    }
    if (u === '/api/peek') { if (limit(req, 'p', 90)) return reply(res, 429, { err: 'Slow down for a moment.' }); const r = room(code); if (!r) return reply(res, 200, { asleep: 1 }); const on = online(r); return reply(res, 200, { name: r.s.name, dm: r.s.dm.name, next: r.s.set.next || 0, letter: r.s.set.letter || '', th: r.s.camp && r.s.camp.th, blurb: r.s.camp && r.s.camp.blurb || '', lvl: r.s.set.level, party: Object.values(r.s.chars).filter(c => c.owner).map(c => ({ n: c.name, pre: c.pre, look: c.look, sp: c.species, what: 'Level ' + c.lvl + ' ' + c.species + ' ' + c.cls, by: (r.s.seats.find(p => p.id === c.owner) || {}).name })), locked: !!r.s.set.locked, seats: r.s.seats.map(p => ({ name: p.name, col: p.col, on: !!on[p.id] })) }); }
    if (limit(req, 'a', 900)) return reply(res, 429, { err: 'Slow down for a moment.' });
    const r = room(code); if (!r) { if (limit(req, 'g', 60)) return reply(res, 429, { err: 'Too many wrong codes. Wait a minute.' }); return reply(res, 404, { err: 'No open table with that code. Check it, or ask your Dungeon Master to open the table.' }); }
    if (u === '/api/join') { if (limit(req, 'j', 20)) return reply(res, 429, { err: 'Too many attempts. Wait a minute.' }); const k = key(), o = E.sit(r.s, b.name, 'u' + crypto.randomBytes(5).toString('hex'), k); if (o.err) return reply(res, 403, { err: o.err }); r.dirty = true; push(r); return reply(res, 200, { code, key: k, role: 'player' }); }
    const who = auth(r, b.key); if (!who) return reply(res, 403, { err: 'Your seat at this table has been cleared. Join again.' });
    if (u === '/api/stream') {
      res.writeHead(200, { 'content-type': 'application/x-ndjson', 'cache-control': 'no-store, no-transform', 'x-accel-buffering': 'no' });
      const c = { res, who, last: {} }; r.conns.add(c); push(r); const beat = setInterval(() => res.write('\n'), 15000); const bye = () => { if (!r.conns.has(c)) return; clearInterval(beat); r.conns.delete(c); push(r); }; res.on('close', bye); res.on('error', bye); return;
    }
    if (u === '/api/ping') return reply(res, 200, { ok: 1 });
    if (u === '/api/save') return who.dm ? reply(res, 200, r.s) : reply(res, 403, { err: 'Only the Dungeon Master can do that.' });
    if (u === '/api/act') { const o = E.apply(r.s, who, b.a, rng); if (o.err) return reply(res, 200, { err: o.err }); r.dirty = true; push(r, o.ev); for (const e of o.ev) if (e.e === 'kicked') for (const c of [...r.conns]) if (c.who.seat === e.seat) c.res.end(JSON.stringify({ kicked: 1 }) + '\n'); return reply(res, 200, { ok: 1 }); }
    reply(res, 404, { err: 'Not found' });
  } catch (e) { if (!res.headersSent) reply(res, 400, { err: e.message && e.message.length < 80 ? e.message : 'Something went wrong.' }); if (!/too large|Unreadable/.test(e.message)) console.error(e); }
});
function decodeURIComponentSafe(s) { try { return decodeURIComponent(s); } catch (e) { return '/404'; } }
setInterval(() => { for (const [c, r] of rooms) { if (r.dirty) save(c, r); else if (!r.conns.size && Date.now() - r.used > 36e5) rooms.delete(c); } }, 4000).unref();
function stop() { for (const [c, r] of rooms) if (r.dirty) try { fs.writeFileSync(file(c), JSON.stringify(r.s)); } catch (e) {} process.exit(0); }
process.on('SIGTERM', stop); process.on('SIGINT', stop);
server.listen(PORT, '0.0.0.0', () => console.log('Hexhearth is open on port ' + PORT));
