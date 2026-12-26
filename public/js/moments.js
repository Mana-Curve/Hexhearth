'use strict';
/* The parts people remember: arrivals, initiative, natural 20s, a hero going down. Plus the invitation and the Dungeon Master's first steps.
   Moments never take a click, wait for the dice to settle, and can be switched off in the table menu. */
const kin = c => { const l = c.lineage || '', s = c.species || ''; return !l ? s : l === 'Drow' || l.toLowerCase().includes(s.toLowerCase()) ? l : l + ' ' + s; };

const Moments = (() => {
  const calm = matchMedia('(prefers-reduced-motion:reduce)').matches, wait = [], big = { scene: 1, open: 1 }; let busy = false, act = '', held = {};
  const on = () => store.get('wt.fx') !== false;
  /* sparks from the middle of the band */
  function sparks(cv, cols, n) {
    if (calm) return; const x = cv.getContext('2d'), W = cv.width = cv.clientWidth, H = cv.height = cv.clientHeight, P = Array.from({ length: n }, () => { const a = Math.random() * 6.3, v = 80 + Math.random() * 420; return { x: W / 2, y: H / 2, vx: Math.cos(a) * v * 1.6, vy: Math.sin(a) * v * .7 - 60, r: 1 + Math.random() * 2.4, l: .8 + Math.random() * 1.4, c: cols[Math.random() * cols.length | 0] }; }); let t0 = 0, age = 0;
    const f = t => { if (!cv.isConnected) return; const d = Math.min(.05, (t - (t0 || t)) / 1000); t0 = t; age += d; x.clearRect(0, 0, W, H); let live = 0; for (const p of P) { if (age > p.l) continue; live = 1; p.vy += 140 * d; p.x += p.vx * d; p.y += p.vy * d; x.globalAlpha = (1 - age / p.l) * .9; x.fillStyle = p.c; x.beginPath(); x.arc(p.x, p.y, p.r, 0, 7); x.fill(); } if (live) requestAnimationFrame(f); }; requestAnimationFrame(f);
  }
  /* o: k (kind), top, title, sub, face (html), tone, ms */
  function show(o) { if (!on() || wait.length > 3) return; wait.push(o); if (!busy) next(); }
  function next() {
    const o = wait.shift(); busy = !!o; if (!o) return; const el = document.createElement('div'), ms = o.ms || 1900; el.className = `mom m-${o.k} ${o.tone ? 'm-' + o.tone : ''}`; el.setAttribute('aria-hidden', 'true'); el.style.setProperty('--ms', ms + 'ms');
    el.innerHTML = `<canvas></canvas><div class="mb">${o.face ? `<div class="mf">${o.face}</div>` : ''}<div class="mt"><span>${esc(o.top || '')}</span><b>${esc(o.title)}</b>${o.sub ? `<i>${esc(o.sub)}</i>` : ''}</div></div>`; document.body.append(el);
    sparks(el.firstChild, { bad: ['#ef5560', '#ff9a5e'], good: ['#f3c55f', '#fff0c0'] }[o.tone] || ['#f3c55f', '#66d4bf', '#ff9a4e'], big[o.k] ? 110 : 60); setTimeout(() => { el.remove(); next(); }, ms);
  }
  const pic = c => `<img alt="" src="${esc((c.img && App.v['img:' + c.img]) || Avatar.uri(c.look, c.species))}">`;
  /* the name people use: Sister Oda, not Sister */
  const short = c => { const w = c.name.split(' '); return /^(sister|brother|ser|sir|lady|lord|dame|father|mother|captain|old|the|master|doctor|dr\.?)$/i.test(w[0]) && w[1] ? w[0] + ' ' + w[1] : w[0]; };
  const title = v => v.map.name.replace(/^\d+\.\s*/, '');
  /* called with the state before and after every update */
  function watch(was, v, ev, fresh) {
    if (App.mode === 'den') return; const mine = c => c && !App.dm && c.owner === v.table.me;
    if (v.table.active !== act) { const first = !act; act = v.table.active; if (!App.dm || !first) { if (v.map.id === act) { const o = { k: first ? 'open' : 'scene', top: first ? v.table.name : 'The party arrives', title: title(v), ms: 2600 }; first ? setTimeout(() => show(o), 300) : show(o); } } }
    for (const e of ev || []) {
      if (e.e === 'curtain') show({ k: 'open', top: v.table.dm.name + ' presents', title: v.table.name, sub: v.table.seats.length ? 'With ' + Object.values(v.chars).filter(c => c.owner).map(short).join(', ').replace(/, ([^,]*)$/, ' and $1') : '', ms: 4200 });
      if (e.e === 'init') show({ k: 'init', tone: 'bad', title: 'Roll for initiative', ms: 1700 });
    }
    for (const id in v.chars) { const a = held[id], c = v.chars[id]; held[id] = [c.hp, c.lvl]; if (!a || !fresh) continue; if (a[0] > 0 && c.hp <= 0) setTimeout(() => show({ k: 'fall', tone: 'bad', top: c.ds && c.ds[1] >= 3 ? 'The story takes a turn' : 'Death saves begin', title: short(c) + (c.ds && c.ds[1] >= 3 ? ' is dead' : ' falls'), face: pic(c), ms: 2300 }), 1500); if (c.lvl > a[1]) show({ k: 'lvl', tone: 'good', top: c.name, title: 'Level ' + c.lvl, face: pic(c), ms: 2100 }); }
    const cur = v.init.on ? v.init.cur : ''; if (cur && cur !== held.cur) { const t = v.toks.find(q => q.id === cur), c = t && t.ch && v.chars[t.ch]; if (mine(c)) show({ k: 'turn', top: 'Round ' + v.init.round, title: 'Your turn', sub: c.name, face: pic(c), ms: 1500 }); } held.cur = cur;
  }
  /* a natural 20 or 1, once the dice have landed */
  function rolled(list) { for (const e of list) { if (!e.roll || e.gm) continue; const n = (e.roll.dice.find(d => d.d === 20 && !d.x) || {}).v; if (n !== 20 && n !== 1) continue; const c = Object.values(App.v.chars).find(q => q.name === e.who); setTimeout(() => { show({ k: 'nat', tone: n === 20 ? 'good' : 'bad', top: e.who + (e.txt ? ', ' + e.txt : ''), title: n === 20 ? 'Natural 20' : 'Natural 1', face: c ? pic(c) : '', ms: 1600 }); if (n === 20) Sound.play('crit'); }, 1250); } }
  return { show, watch, rolled, on, reset() { act = ''; held = {}; wait.length = 0; } };
})();

/* ---- invitations ---- */
const Invite = (() => {
  const q = new URLSearchParams(location.search), code = (q.get('join') || '').toUpperCase(), cut = (s, n) => String(s || '').slice(0, n);
  const link = { code: /^[A-Z]{5}$/.test(code) ? code : (/^#([A-Za-z]{5})$/.exec(location.hash) || [, ''])[1].toUpperCase(), name: cut(q.get('t'), 60), dm: cut(q.get('d'), 30), at: (+q.get('w') || 0) * 1000 };
  const nice = (ms, tz) => new Date(ms).toLocaleString([], Object.assign({ weekday: 'long', month: 'long', day: 'numeric', hour: 'numeric', minute: '2-digit' }, tz ? { timeZoneName: 'short' } : {}));
  const until = ms => { const d = ms - Date.now(); if (d < -144e5) return ''; if (d < 0) return 'Happening now'; const h = Math.floor(d / 36e5), n = Math.floor(h / 24); return n > 1 ? 'In ' + n + ' days' : h > 23 ? 'In one day' : h > 1 ? 'In ' + h + ' hours' : h ? 'In one hour' : 'In ' + Math.max(1, Math.round(d / 6e4)) + ' min'; };
  const url = () => { const t = App.v.table, p = new URLSearchParams({ join: t.code, t: t.name, d: t.dm.name }); if (t.set.next) p.set('w', Math.round(t.set.next / 1000)); return location.origin + location.pathname + '?' + p; };
  const text = () => { const t = App.v.table; return `${t.dm.name} invites you to ${t.name}, a Dungeons and Dragons table on Hexhearth.${t.set.next ? '\nWhen: ' + nice(t.set.next, 1) : ''}\nOpen the link, pick a name and choose your hero. Nothing to install.\n${url()}`; };
  function ics(at, name, u) { const z = d => new Date(d).toISOString().replace(/[-:]|\.\d+/g, ''), e = s => String(s).replace(/[\\;,]/g, m => '\\' + m).replace(/\n/g, '\\n'); const b = new Blob([['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Hexhearth//EN', 'BEGIN:VEVENT', 'UID:' + link.code + at + '@hexhearth', 'DTSTAMP:' + z(Date.now()), 'DTSTART:' + z(at), 'DTEND:' + z(at + 144e5), 'SUMMARY:' + e(name || 'Hexhearth session'), 'DESCRIPTION:' + e(u), 'URL:' + u, 'END:VEVENT', 'END:VCALENDAR'].join('\r\n')], { type: 'text/calendar' }), a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = 'hexhearth-session.ics'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); }
  let live = null, timer = 0;
  async function peek() { clearTimeout(timer); if (!link.code || App.playing || !App.hosted) return; const was = JSON.stringify(live); try { const r = await Live.post('peek', { code: link.code }); live = r.err ? { asleep: 1 } : r; } catch (e) { live = { asleep: 1 }; } if (JSON.stringify(live) !== was) Home.gate(true); timer = setTimeout(peek, live.asleep ? 9000 : 20000); }
  const info = () => { const l = live && !live.asleep ? live : null; return { code: link.code, name: (l && l.name) || link.name, dm: (l && l.dm) || link.dm, at: (l && l.next) || link.at, live: l, asleep: !!(live && live.asleep) }; };
  const P = { incal() { const i = info(); ics(i.at, i.name, location.href); } };
  return { link, nice, until, url, text, peek, info, P, clear() { link.code = ''; live = null; clearTimeout(timer); } };
})();

/* ---- the Dungeon Master's first steps ---- */
const Kick = (() => {
  const key = () => 'wt.kick.' + App.v.table.code, { B } = Panels;
  const open = () => App.dm && App.mode === 'live' && !store.get(key());
  function html() {
    if (!open()) return ''; const v = App.v, t = v.table, n = t.seats.length, h = Object.values(v.chars).length, story = !!t.adv || v.scenes.length > 1, live = App.mode === 'live', step = (ok, h3, p, b) => `<li class="${ok ? 'ok' : ''}"><i>${ok ? ln('check') : ''}</i><div><h4>${h3}</h4><p>${p}</p>${b ? `<div class="row">${b}</div>` : ''}</div></li>`;
    return `<section class="kick"><div class="hd"><h3>Set the table</h3>${B('kickoff', 'Hide', { c: 's ghost' })}</div><ol>${live ? step(n > 0, 'Invite your players', n ? `${n} of 6 seated: ${esc(t.seats.map(q => q.name).join(', '))}.` : 'Send the link early. Players can pick the date up from it and prepare a hero.', B('invite', n ? 'Invite more' : 'Invite players', { c: n ? 's' : 's go' })) : ''}
      ${step(story, 'Choose tonight’s story', story ? `${v.scenes.length} scenes are ready in Scenes.` : 'The Lantern Under Millbrook is a complete evening for level 3. Or bring your own notes as Word, PDF or text.', story ? '' : B('adventure', 'Load the first adventure', { c: 's' + (n || !live ? ' go' : '') }) + B('imopen', 'Import a story', { c: 's' }))}
      ${step(h > 0 && h >= n, 'Fill the party', h ? `${h} ${h === 1 ? 'hero' : 'heroes'} at the table.` : `Players choose their own. New heroes arrive at level ${t.set.level}.`, B('menu', 'Change the level', { c: 's' }))}
      </ol>${B('curtain', 'Begin the session', { c: 'go' + (story && h ? '' : ' ghosty') })}<p class="sm dim">Shows the title to everyone at once.</p></section>`;
  }
  const P = { kickoff() { store.set(key(), 1); Panels.draw(); }, curtain() { store.set(key(), 1); App.act({ type: 'curtain' }); } };
  return { html, P };
})();

/* ---- a player's own copy ---- */
/* The free server forgets tables while it sleeps, and only the Dungeon Master's browser holds a full backup. So each player's browser keeps their own heroes too,
   in case someone joined or levelled up after that backup was made. */
const Keepsake = (() => {
  const key = () => 'wt.mine.' + App.v.table.code, list = () => (App.mode === 'live' && !App.dm && store.get(key())) || [];
  const save = debounce(() => { if (App.mode !== 'live' || App.dm || !App.playing) return; const m = App.mine(); if (!m.length) return; const L = m.map(c => Den.pack(c, k => App.v['img:' + k])); if (!store.set(key(), L)) store.set(key(), L.map(o => Object.assign(o, { pic: '' }))); }, 2500);
  const html = () => list().map((o, i) => `<button class="li" data-a="mineback" data-i="${i}"><span class="face"><img alt="" src="${esc(o.pic || Avatar.uri(o.look, o.species))}"></span><span class="grow"><b>Bring back ${esc(o.name)}</b><small>Level ${+o.lvl || 1} ${esc(o.species)}, kept from last time</small></span></button>`).join('');
  const P = { async mineback(d) { const o = list()[+d.i]; if (!o) return; const r = await App.act({ type: 'char.save', c: o, place: 1 }); if (r && !r.err && o.pic) setTimeout(() => App.myChar && App.act({ type: 'char.up', id: App.myChar, p: { img: o.pic } }), 400); } };
  return { save, html, P };
})();
