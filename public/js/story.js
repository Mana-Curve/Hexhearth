/* Reads a written campaign (Word, PDF, Markdown or plain text) and sorts it into scenes, handouts and notes. No page access here, so it can be tested on its own. */
(function (root, make) { if (typeof module === 'object' && module.exports) module.exports = make(); else root.Story = make(); })(this, function () {
'use strict';
class Trouble extends Error {}
const fail = m => { throw new Trouble(m); };
const MAX = 25e6, tidy = s => s.replace(/\u00a0/g, ' ').replace(/[\u200b\u200e\u200f\ufeff\u00ad]/g, '').replace(/[ \t]+/g, ' ').trim();

/* ---------- plain text and Markdown ---------- */
function decode(u8) {
  if (u8[0] === 0xff && u8[1] === 0xfe) return new TextDecoder('utf-16le').decode(u8); if (u8[0] === 0xfe && u8[1] === 0xff) return new TextDecoder('utf-16be').decode(u8);
  try { return new TextDecoder('utf-8', { fatal: true }).decode(u8); } catch (e) { return new TextDecoder('windows-1252').decode(u8); }
}
const RANK = { part: 1, act: 1, book: 1, prologue: 2, epilogue: 2, introduction: 2, chapter: 2, session: 2, episode: 2, appendix: 2, scene: 3, encounter: 3, location: 3, area: 3, room: 3 };
const LABEL = /^(part|act|book|prologue|epilogue|introduction|chapter|session|episode|appendix|scene|encounter|location|area|room)\b(?:\s*[:.\-–—]\s*\S.*|\s+(?:\d+|[ivxlc]+|one|two|three|four|five|six|seven|eight|nine|ten|[a-z])\b(?:\s*[:.\-–—)]?\s*.*)?)?$/i;
const HAND = /^\[?\s*(?:player\s+)?handout\s*(?:#?\s*\d+)?\s*(?:[:.\-–—]\s*(.*?))?\s*\]?$/i, HAND_END = /^\[?\s*(?:\/|end(?:\s+of)?\s+)handout\s*\]?$/i;
const caps = t => t.length < 70 && (t.match(/[A-Z]/g) || []).length > 2 && !/[a-z]/.test(t) && !/[.!?,;]$/.test(t) && !/^[\d\W]+$/.test(t);
/* a line that reads like a title although nothing marks it as one */
function looks(t) { if (t.length > 90 || /[.!?;,]$/.test(t) && !/\b[A-Z]\.$/.test(t)) return 0; const m = LABEL.exec(t); if (m) return RANK[m[1].toLowerCase()]; return caps(t) ? 2 : 0; }
/* a short line on its own, with no full stop: maybe a title, so it closes a handout even when it opens nothing */
const weak = t => t.length < 60 && !/\n/.test(t) && /^[“"'‘(]?[A-Z\u00c0-\u00de0-9]/.test(t) && !/[.!?,;:|]$/.test(t) && !/^(•|\d+[.)]?\s)/.test(t) && !/\s\|\s/.test(t) && t.split(' ').length < 9;
const raise = B => { if (!B.some(b => b.h)) B.forEach(b => { if (b.w) b.h = 4; }); return B; };
function plain(t) { return tidy(t.replace(/!\[[^\[\]]{0,300}\]\([^()]{0,2000}\)/g, '').replace(/\[([^\[\]]{1,300})\]\([^()]{0,2000}\)/g, '$1').replace(/(\*\*|__)(.{1,400}?)\1/g, '$2').replace(/(^|[^\w*])[*_]([^*_\n]+)[*_](?![\w*])/g, '$1$2').replace(/`([^`]*)`/g, '$1').replace(/\\([\\`*_{}[\]()#+.!>-])/g, '$1')); }
const bolds = t => [...t.matchAll(/(\*\*|__)(.{1,400}?)\1/g)].map(m => m[2].trim());
function fromText(src) {
  const L = src.replace(/\r\n?/g, '\n').replace(/\u0000/g, '').split('\n'), md = L.filter(l => /^ {0,3}#{1,6}\s+\S/.test(l)).length > 0 || L.some((l, i) => i && /^(=|-){3,}\s*$/.test(l) && L[i - 1].trim() && L[i - 1].length < 80 && !(L[i - 2] || '').trim()), out = []; let p = null;
  const end = () => { if (p) { const t = p.join('\n').trim(); if (t) out.push({ h: 0, t: plain2(t), b: bolds(t) }); p = null; } }, plain2 = t => t.split('\n').map(plain).join('\n');
  for (let i = 0; i < L.length; i++) {
    const raw = L[i].replace(/\t/g, ' '), t = raw.trim(); if (!t) { end(); continue; } if (/^(\*\s*){3,}$|^(-\s*){3,}$|^(_\s*){3,}$|^={3,}$|^~{3,}$/.test(t)) { end(); continue; } let m;
    if ((m = /^ {0,3}(#{1,6})\s+(.*?)\s*#*$/.exec(raw)) && m[2]) { end(); out.push({ h: m[1].length, t: plain(m[2]) }); continue; }
    const nx = (L[i + 1] || '').trim(); if (!p && md && t.length < 80 && /^(={3,}|-{3,})$/.test(nx)) { end(); out.push({ h: nx[0] === '=' ? 1 : 2, t: plain(t) }); i++; continue; }
    if (HAND.test(t) || HAND_END.test(t)) { end(); out.push({ h: 0, t: plain(t) }); continue; }
    if (!p) { const alone = !nx || i + 1 >= L.length, b = /^(\*\*|__)([^*_]+)\1:?$/.exec(t); if (b && t.length < 90) { out.push({ h: 5, t: plain(b[2]).replace(/:$/, '') }); continue; } const k = !md && looks(plain(t)); if (k && (alone || LABEL.test(t) && t.length < 60 && !/^[a-z]/.test(nx))) { out.push({ h: k, t: plain(t) }); continue; } if (alone && weak(plain(t))) { out.push({ h: 0, t: plain(t), w: 1, b: bolds(t) }); continue; } }
    const item = /^([-*+•]|\d{1,3}[.)])\s+/.test(t), q = t.replace(/^>\s?/, '').replace(/^[-*+]\s+/, '• '); if (!p) { p = [q]; continue; }
    const last = p[p.length - 1]; if (!item && last.length >= 48 && !/^>/.test(t)) p[p.length - 1] = /[a-z]-$/.test(last) && /^[a-z]/.test(q) ? last.slice(0, -1) + q : last + ' ' + q; else p.push(q);
  }
  end(); return raise(out);
}

/* ---------- Word ---------- */
async function inflate(u8, cap) { let rd; try { rd = new Response(new Blob([u8]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).body.getReader(); } catch (e) { fail('This browser is too old to open Word files. Paste the text instead.'); } const a = []; let n = 0; for (;;) { const { value, done } = await rd.read(); if (done) break; n += value.length; if (n > cap) { rd.cancel(); fail('That Word file is too large to read. Paste the text instead.'); } a.push(value); } const o = new Uint8Array(n); let k = 0; for (const c of a) { o.set(c, k); k += c.length; } return o; }
async function unzip(u8, want) {
  const v = new DataView(u8.buffer, u8.byteOffset, u8.byteLength), out = {}; let e = -1; for (let i = u8.length - 22; i >= 0 && i > u8.length - 66000; i--) if (v.getUint32(i, true) === 0x06054b50) { e = i; break; } if (e < 0) fail('That Word file is damaged or incomplete.');
  let p = v.getUint32(e + 16, true); const n = v.getUint16(e + 10, true); for (let i = 0; i < n && p + 46 <= u8.length && v.getUint32(p, true) === 0x02014b50; i++) { const m = v.getUint16(p + 10, true), cs = v.getUint32(p + 20, true), nl = v.getUint16(p + 28, true), xl = v.getUint16(p + 30, true), cl = v.getUint16(p + 32, true), at = v.getUint32(p + 42, true), name = new TextDecoder().decode(u8.subarray(p + 46, p + 46 + nl)); if (want.includes(name)) { const s = at + 30 + v.getUint16(at + 26, true) + v.getUint16(at + 28, true), d = u8.subarray(s, s + cs); out[name] = new TextDecoder().decode(m === 8 ? await inflate(d, 6e7) : d); } p += 46 + nl + xl + cl; } return out;
}
const ent = s => s.replace(/&(?:#x([0-9a-f]+)|#(\d+)|(\w+));/gi, (m, h, d, n) => { const c = h ? parseInt(h, 16) : d ? +d : 0; if (c) return c < 0x110000 ? String.fromCodePoint(c) : ''; return { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'" }[n] || m; });
const attr = (s, n) => { const m = new RegExp('(?:^|\\s)w:' + n + '=["\']([^"\']*)').exec(s); return m ? m[1] : null; }, isOn = a => !/^(0|false|off|none)$/.test(attr(a, 'val') || '1');
function styles(x) { const S = {}; for (const m of (x || '').matchAll(/<w:style\b([^>]*)>([\s\S]*?)<\/w:style>/g)) { const id = attr(m[1], 'styleId'); if (!id) continue; const g = n => { const q = new RegExp('<w:' + n + '\\b([^>]*)/?>').exec(m[2]); return q && attr(q[1], 'val'); }, b = /<w:b(?:\s[^>]*)?\/>/.exec(m[2]); S[id] = { n: (g('name') || id).toLowerCase(), o: g('outlineLvl'), base: g('basedOn'), b: !!b && isOn(b[0].slice(4)), sz: +g('sz') || 0 }; } return S; }
function level(S, id) { for (let k = 0; id && S[id] && k < 12; k++, id = S[id].base) { const s = S[id], m = /^(?:heading|überschrift|titre|título|titolo)\s*(\d)/.exec(s.n); if (/^toc\b|table of contents/.test(s.n)) return -1; if (m) return +m[1]; if (s.n === 'title') return .5; if (s.o != null && +s.o < 9) return +s.o + 1; } return 0; }
async function fromDocx(u8) {
  const z = await unzip(u8, ['word/document.xml', 'word/styles.xml']), x = z['word/document.xml']; if (!x) fail('That does not look like a Word document. Save it as .docx and try again.');
  const S = styles(z['word/styles.xml']), out = [], stack = []; let p = null, r = null, skip = 0, row = null, depth = 0;
  for (const m of x.matchAll(/<(\/?)([\w:]+)((?:\s+[\w:.-]+\s*=\s*(?:"[^"]*"|'[^']*'))*)\s*(\/?)>|([^<]+)/g)) {
    const [, close, tag, at, self, txt] = m; if (tag === 'mc:Fallback' || tag === 'w:del' || tag === 'w:moveFrom') { if (!self) skip += close ? -1 : 1; continue; } if (skip) continue;
    if (txt !== undefined) { if (r && r.on) { p.t += ent(txt); if (r.b) p.bb += ent(txt); } continue; }
    switch (tag) {
      case 'w:p': if (!close) { if (self) break; if (p) stack.push([p, r]); p = { t: '', bb: '', b: [], st: '', o: null, li: false, sz: 0 }; r = null; } else if (p) { done(p); [p, r] = stack.pop() || [null, null]; } break;
      case 'w:pStyle': if (p) p.st = attr(at, 'val') || ''; break; case 'w:outlineLvl': if (p) p.o = attr(at, 'val'); break; case 'w:numPr': if (p && !close) p.li = true; break;
      case 'w:r': if (!p) break; if (!close) r = { b: false, on: false }; else { if (r && r.b && p.bb.trim()) p.b.push(p.bb.trim()); p.bb = ''; r = null; } break;
      case 'w:b': if (r) r.b = isOn(at); break; case 'w:sz': if (r) p.sz = Math.max(p.sz, +attr(at, 'val') || 0); break; case 'w:t': if (r) r.on = !close && !self; break; case 'w:tab': if (r) p.t += ' '; break; case 'w:br': case 'w:cr': if (r && attr(at, 'type') !== 'page') p.t += '\n'; break; case 'w:noBreakHyphen': if (r) p.t += '-'; break;
      case 'w:tbl': depth += close ? -1 : 1; break; case 'w:tr': if (depth === 1) { if (!close) row = []; else { const t = row && row.map(c => c.join(' ').trim()).filter(Boolean).join(' | '); if (t) out.push({ h: 0, t, b: [] }); row = null; } } break; case 'w:tc': if (depth === 1 && !close && row) row.push([]); break;
    }
  }
  function done(q) { const t = q.t.split('\n').map(tidy).join('\n').trim(); if (!t) return; if (row && row.length) { row[row.length - 1].push(t.replace(/\n/g, ' ')); return; } let h = level(S, q.st); if (h < 0) return; if (!h && q.o != null && +q.o < 9) h = +q.o + 1; if (h && t.length > 200) h = 0; const bold = q.b.join(' ').replace(/\s+/g, ' '); out.push({ h, t: h ? t.replace(/\n/g, ' ') : (q.li ? '• ' : '') + t, b: q.b, bold: bold.length >= t.replace(/\s+/g, ' ').length - 1, sz: q.sz }); }
  if (out.filter(q => q.h).length < 2) { const n = {}; out.forEach(q => { n[q.sz] = (n[q.sz] || 0) + q.t.length; }); const body = +Object.keys(n).sort((a, b) => n[b] - n[a])[0] || 0; out.forEach(q => { if (q.h || q.t.length > 90 || /\n/.test(q.t)) return; q.h = looks(q.t) || (/[.!?,;:]$/.test(q.t) || /^•/.test(q.t) ? 0 : q.sz > body * 1.12 && body ? 3 : q.bold ? 4 : 0); }); }
  return raise(out.map(q => ({ h: q.h, t: q.t, b: q.b, w: !q.h && q.bold && weak(q.t) ? 1 : 0 })));
}

/* ---------- PDF: positioned scraps of text back into paragraphs ---------- */
function fromPdf(pages) {
  const lines = [], count = {}, sizes = {}; pages.forEach((pg, n) => { let c = null; const push = () => { if (c && c.t.trim()) { c.t = tidy(c.t); if (c.t) lines.push(c); } c = null; }; for (const i of pg.items) { if (i.str === undefined) continue; const s = Math.abs(i.transform[3]) || Math.abs(i.transform[1]) || i.height || 10, x = i.transform[4], y = i.transform[5]; if (c && i.str.trim() && (Math.abs(y - c.y) > Math.max(c.s, s) * .55 || x < c.end - s * 3)) push(); if (!i.str) { if (i.hasEOL) push(); continue; } if (!c) c = { t: '', f: i.fontName, s: 0, y, x, end: x, n, top: y / pg.h }; else if (i.str.trim() && x - c.end > s * .18 && !/\s$/.test(c.t) && !/^\s/.test(i.str)) c.t += ' '; c.t += i.str; if (i.str.trim()) { c.s = Math.max(c.s, s); if (c.f !== i.fontName) c.f = c.f && c.t.trim() === i.str.trim() ? i.fontName : ''; } c.end = x + (i.width || 0); if (i.hasEOL) push(); } push(); });
  const key = l => l.t.replace(/\d+/g, '#').toLowerCase(), edge = l => l.top > .92 || l.top < .08; lines.forEach(l => { if (edge(l)) { const k = key(l); (count[k] = count[k] || new Set()).add(l.n); } }); const need = Math.max(2, Math.ceil(pages.length * .4));
  const L = lines.filter(l => !(edge(l) && (/^(page\s*)?[\divxlc]+(\s*(of|\/)\s*\d+)?$/i.test(l.t) || pages.length > 2 && count[key(l)].size >= need)) && !/\.{4,}\s*\d+$/.test(l.t) && !/(\s\.){4,}\s*\d+$/.test(l.t)); L.forEach(l => { const k = Math.round(l.s * 2) / 2; sizes[k] = (sizes[k] || 0) + l.t.length; });
  const body = +Object.keys(sizes).sort((a, b) => sizes[b] - sizes[a])[0] || 10, big = [...new Set(L.filter(l => l.s >= body * 1.13 && l.t.length < 120).map(l => Math.round(l.s * 2) / 2))].sort((a, b) => b - a), gaps = {}; for (let i = 1; i < L.length; i++) if (L[i].n === L[i - 1].n && L[i].s < body * 1.13) { const g = Math.round(L[i - 1].y - L[i].y); if (g > 0 && g < body * 3) gaps[g] = (gaps[g] || 0) + 1; } const lead = +Object.keys(gaps).sort((a, b) => gaps[b] - gaps[a])[0] || body * 1.3;
  const fonts = {}; L.forEach(l => { if (l.f) fonts[l.f] = (fonts[l.f] || 0) + l.t.length; }); const main = Object.keys(fonts).sort((a, b) => fonts[b] - fonts[a])[0];
  const out = []; let last = null, para = null; for (const l of L) {
    const h = l.s >= body * 1.13 && l.t.length < 120 ? Math.min(6, big.indexOf(Math.round(l.s * 2) / 2) + 1) : 0;
    if (h) { para = null; const q = out[out.length - 1]; if (q && q.h === h && last && last.n === l.n && last.y - l.y > 0 && last.y - l.y < l.s * 1.6) q.t += ' ' + l.t; else out.push({ h, t: l.t, b: [] }); last = l; continue; }
    const t = l.t.replace(/^[\u25cf\u25aa\u2022\uf0b7\u00b7\u2023]\s*/, '• '), bullet = /^(•|\d{1,2}[.)]\s)/.test(t), title = HAND.test(t) || HAND_END.test(t) || !big.length && looks(t);
    if (title) { para = null; out.push({ h: big.length || HAND.test(t) || HAND_END.test(t) ? 0 : title, t, b: [] }); last = l; continue; }
    if (l.f && l.f !== main && weak(t) && (!para || /[.!?:”"’)]$/.test(para.t) || last && (last.n !== l.n || last.y - l.y > lead * 1.25))) { para = null; out.push({ h: 0, t, w: 1, b: [t] }); last = l; continue; }
    const same = last && last.n === l.n, dy = same ? last.y - l.y : 0, open = para && !/[.!?:”"’)]$/.test(para.t), near = same && dy > 0 && dy <= lead * 1.25;
    if (para && !bullet && (near || (!same || dy < 0) && open)) para.t = /[a-z]-$/.test(para.t) && /^[a-z]/.test(t) ? para.t.slice(0, -1) + t : para.t + ' ' + t; else { para = { h: 0, t, b: [] }; out.push(para); } last = l;
  } return raise(out);
}

/* ---------- headings into sections ---------- */
function outline(B) {
  const H = B.filter(b => b.h), n = {}; H.forEach(b => n[b.h] = (n[b.h] || 0) + 1); let lv = Object.keys(n).map(Number).sort((a, b) => a - b), title = ''; const total = B.reduce((a, b) => a + b.t.length, 0);
  if (lv.length && n[lv[0]] === 1 && B.find(b => b.h) === H[0] && H[0].h === lv[0] && (lv.length > 1 || H.length === 1 && B.indexOf(H[0]) === 0 && B.length > 1 && lv[0] < 1)) { title = H[0].t; lv = lv.slice(1); }
  let sum = 0; const levels = lv.map(l => ({ l, n: sum += n[l] })); let pick = levels.find(q => q.n >= 2) || levels[levels.length - 1]; for (const q of levels) if (pick && q.l > pick.l && total / pick.n > 9000 && q.n <= 30) pick = q; return { title, levels, pick: pick ? pick.l : 0 };
}
const NOTES = /^(introduction|intro|overview|background|synopsis|summary|adventure (hook|background|summary)s?|hooks?|plot|the story so far|dm notes?|dungeon master.*|npcs?|non-player.*|(dramatis )?personae?|characters?|cast( of characters)?|factions?|timeline|appendix.*|credits|about.*|running (the|this).*|treasure|rewards?|rules?|house rules?|setting|lore|history|session zero|how to .*)\b[\s\W\d]*$/i, SKIP = /^(table of )?contents$|^index$|^licen[sc]e|^legal|^copyright/i;
function sections(B, L) {
  const o = outline(B); if (L === undefined) L = o.pick; const out = []; let cur = null, main = null, first = true; const start = (t, k) => { const s = { title: t.slice(0, 80), kind: k, text: t.length > 80 ? t : '', bold: [] }; out.push(s); return s; }, add = (s, t, b) => { s.text += (s.text ? '\n\n' : '') + t; if (b) s.bold.push(...b); };
  for (const b of B) {
    const hm = b.t.length < 100 && HAND.exec(b.t.trim()); if (HAND_END.test(b.t.trim())) { cur = main; continue; }
    if (hm) { cur = start((hm[1] || '').replace(/^["“]|["”]$/g, '').trim() || 'Handout', 'handout'); cur.auto = !(hm[1] || '').trim(); continue; }
    if (b.h) { if (first && o.title && b.t === o.title) { first = false; continue; } first = false; if (b.h <= L) { main = cur = start(b.t, SKIP.test(b.t.trim()) ? 'skip' : NOTES.test(b.t.trim()) ? 'notes' : 'scene'); cur.h = b.h; continue; } if (cur && cur.kind === 'handout') cur = main; if (!cur) main = cur = start('Before the first chapter', 'notes'); add(cur, b.t.toUpperCase() === b.t ? b.t : b.t.toUpperCase()); continue; }
    if (b.w && cur && cur.kind === 'handout') cur = main; if (!cur) main = cur = main || start(L ? 'Before the first chapter' : o.title || 'The story', L ? 'notes' : 'scene'); add(cur, b.t, b.b);
  }
  out.forEach(s => { if (s.auto) { const l = s.text.split('\n').find(x => x.trim()) || ''; if (l && l.length < 60) s.title = l.replace(/[:.,]$/, ''); } delete s.auto; });
  /* a heading with nothing under it still counts; one that only groups others is carried into the next part */
  const list = []; let held = []; for (const s of out) { if (!s.text.trim() && s.kind !== 'handout' && s.h && s.h < L) { held.push(s.title); continue; } if (!s.text.trim() && s.title === 'Handout') continue; if (held.length && s.kind !== 'handout') { s.text = held.join('\n') + (s.text ? '\n\n' + s.text : ''); held = []; } delete s.h; list.push(s); } if (held.length && list.length) { const e = list.slice().reverse().find(s => s.kind !== 'handout'); if (e) e.text += '\n\n' + held.join('\n'); }
  return { title: o.title, levels: o.levels, at: L, list };
}

/* ---------- who and where ---------- */
const COMMON = new Set('ape,assassin,baboon,badger,bandit,bat,berserker,boar,camel,cat,cloaker,commoner,crab,cultist,deer,druid,eagle,elephant,elk,frog,ghost,gladiator,goat,guard,guard captain,hawk,imp,jackal,knight,lion,lizard,mage,mule,nightmare,noble,octopus,owl,panther,pirate,pirate captain,pony,priest,rat,raven,riding horse,draft horse,roper,scorpion,scout,shadow,solar,spider,sprite,spy,tiger,tough,vulture,warhorse,weasel'.split(',')), NUMS = { a: 1, an: 1, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12, dozen: 12, pair: 2, couple: 2 };
const plural = w => /(elk|deer|sheep|undead|merrow|sahuagin|djinni|efreeti|erinyes|incubus|succubus|homunculus)$/i.test(w) ? w + '(?:es)?' : /[^f]f$/i.test(w) ? '(?:' + w + '|' + w.slice(0, -1) + 'ves)' : /[^aeiou]y$/i.test(w) ? '(?:' + w + '|' + w.slice(0, -1) + 'ies)' : /(s|x|ch|sh)$/i.test(w) ? w + '(?:es)?' : w + 's?';
const lit = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/['’]/g, "['’]").replace(/[- ]/g, '[-\\s]');
function finder(names) { /* names: [[name, id]] */
  const by = {}, add = (k, v) => { k = k.toLowerCase().replace(/’/g, "'").replace(/-/g, ' '); if (!by[k]) by[k] = v; }; names.forEach(q => add(q[0], q)); for (const q of names) { const m = /^(\w+) Warrior$/.exec(q[0]); if (m && !q[1]) add(m[1], q); } const alias = { thug: 'Tough', veteran: 'Warrior Veteran', acolyte: 'Priest Acolyte', centaur: 'Centaur Trooper', bugbear: 'Bugbear Warrior', sahuagin: 'Sahuagin Warrior', merfolk: 'Merfolk Skirmisher', azer: 'Azer Sentinel', minotaur: 'Minotaur of Baphomet', 'giant snake': 'Giant Constrictor Snake', specters: 'Specter', spectre: 'Specter', 'red dragon': 'Young Red Dragon', 'black dragon': 'Young Black Dragon', 'blue dragon': 'Young Blue Dragon', 'green dragon': 'Young Green Dragon', 'white dragon': 'Young White Dragon' }; for (const k in alias) { const q = names.find(x => x[0] === alias[k] && !x[1]); if (q) add(k, q); }
  const keys = Object.keys(by).sort((a, b) => b.length - a.length), body = keys.map(k => { const s = /^swarm of /.test(k); return s ? 'swarms?\\s' + lit(k.slice(6)) : plural(lit(k)); }).join('|'), re = new RegExp('(?:\\b(\\d+d\\d+|\\d{1,3}|an?|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|dozen|pair|couple)\\s+(?:of\\s+)?(?:(?!and\\b|or\\b|the\\b|feet\\b|ft\\b|gp\\b|gold\\b|miles?\\b|days?\\b|hours?\\b)[a-z][a-z’\'-]*,?\\s+){0,2}?)?\\b(' + body + ')\\b', 'gi');
  const base = w => { const k = w.toLowerCase().replace(/’/g, "'").replace(/[-\s]+/g, ' '); if (by[k]) return k; for (const [a, b] of [[/ves$/, 'f'], [/ies$/, 'y'], [/es$/, ''], [/s$/, ''], [/^swarms /, 'swarm ']]) { const q = k.replace(a, b); if (by[q]) return q; } return ''; };
  return (text, bold) => { const got = new Map(), B = new Set((bold || []).map(b => base(b.replace(/^[\d\s]+/, '').replace(/[.,:;]$/, '')))); for (const m of text.matchAll(re)) { const k = base(m[2]); if (!k) continue; const w = (m[1] || '').toLowerCase(), pre = text.slice(Math.max(0, m.index - 4), m.index), d = /^(\d+)d(\d+)$/.exec(w); let n = /\bDC\s$|\$$|\bCR\s$|\bno\s$/i.test(pre) ? 0 : d ? Math.round(d[1] * (+d[2] + 1) / 2) : +w || NUMS[w] || 0; const many = /s$/i.test(m[2]) && m[2].toLowerCase() !== k; if (COMMON.has(k) && !by[k][1] && !(n > 1 && many) && !B.has(k) && !/^\s*\((?:CR|see|MM|AC|\d+ HP)/i.test(text.slice(m.index + m[0].length, m.index + m[0].length + 9))) continue; if (many && n < 2) n = 2; n = Math.max(1, Math.min(12, n)); const q = by[k], id = q[1] || q[0], e = got.get(id); if (e) e.q = Math.max(e.q, n); else got.set(id, { n: q[0], brew: q[1] || '', q: n }); } return [...got.values()].slice(0, 12); };
}
const PLACES = [['preset:tavern', 'tavern|inn|taproom|alehouse|pub|bar'], ['preset:oldroad', 'road|ambush|caravan|highway|wagon|crossroads?|trail'], ['preset:warren', 'warren|goblin cave|lair|den|hideout'], ['gen:cave', 'caves?|caverns?|grotto|mine|mines|tunnels?|underdark'], ['preset:crypt', 'crypt|tomb|graveyard|cemetery|mausoleum|catacombs?|grave|burial'], ['preset:bridge', 'bridge|gorge|ravine|chasm|canyon'], ['preset:pass', 'mountains?|pass|peak|cliffs?|summit'], ['gen:snow', 'snow|ice|frozen|glacier|tundra|blizzard'], ['preset:caldera', 'volcano|lava|caldera|magma|dragon.?s? lair'], ['preset:dunes', 'desert|dunes?|oasis|pyramid|sands?'], ['preset:docks', 'docks?|harbou?r|ships?|port|wharf|pier|sea|beach|coast'], ['preset:mire', 'swamp|marsh|bog|mire|fen|bayou'], ['preset:throne', 'throne|castle|palace|keep|fortress|great hall|manor|citadel|court'], ['preset:village', 'village|town|hamlet|market|square|city|streets?|farm|chapel|church'], ['gen:forest', 'forest|woods?|grove|trees?|jungle|glade|clearing'], ['gen:dungeon', 'dungeon|temple|ruins?|vault|cellar|prison|sewers?|tower|laboratory|library|chamber|corridor']].map(q => [q[0], new RegExp('\\b(?:' + q[1] + ')\\b', 'gi')]);
function place(title, text) { let best = 'gen:forest', top = 0; for (const [k, re] of PLACES) { const s = (title.match(re) || []).length * 8 + Math.min(6, (text.slice(0, 6000).match(re) || []).length); if (s > top) { top = s; best = k; } } return best; }

/* ---------- one door in ---------- */
async function read(name, u8, pdf) {
  if (!u8.length) fail('That file is empty.'); if (u8.length > MAX) fail('That file is over 25 MB. Save it without pictures, or paste the text.'); const x = (/\.([a-z0-9]+)$/i.exec(name || '') || [])[1], e = (x || '').toLowerCase(), is = s => [...s].every((c, i) => u8[i] === c.charCodeAt(0));
  if (is('%PDF')) return fromPdf(await pdf(u8)); if (is('PK')) { if (['odt', 'epub', 'pages', 'xlsx', 'pptx', 'zip'].includes(e)) fail('Hexhearth cannot open .' + e + ' files. Save it as Word (.docx) or PDF first.'); return fromDocx(u8); }
  if (u8[0] === 0xd0 && u8[1] === 0xcf || e === 'doc') fail('That is an older Word file, or one with a password. Save it as .docx without a password and try again.'); if (is('{\\rtf')) fail('Save that as Word (.docx) or plain text first.'); if (/^(png|jpe?g|gif|webp)$/.test(e) || is('\x89PNG') || (u8[0] === 0xff && u8[1] === 0xd8)) fail('That is a picture. Upload the written story as Word, PDF or text.');
  const t = decode(u8); if (e === 'json' || /^\s*\{\s*"v"\s*:/.test(t)) fail('That looks like a saved table. Use Open a save file on the home page.'); if ((t.slice(0, 4000).match(/[\u0000-\u0008\u000e-\u001f\ufffd]/g) || []).length > 20) fail('Hexhearth cannot read that kind of file. Use Word, PDF, Markdown or plain text.'); return fromText(/^\s*<(!doctype|html)/i.test(t) ? t.replace(/<(script|style)[\s\S]*?<\/\1>/gi, '').replace(/<h([1-6])[^>]*>([\s\S]*?)<\/h\1>/gi, (m, l, q) => '\n\n' + '#'.repeat(l) + ' ' + q.replace(/<[^>]+>/g, '').replace(/\s+/g, ' ') + '\n\n').replace(/<\/(p|div|li|tr)>|<br[^>]*>/gi, '\n\n').replace(/<[^>]+>/g, '').replace(/&nbsp;/g, ' ').replace(/&(\w+|#\d+);/g, m => ent(m)) : t);
}
return { Trouble, read, fromText, fromDocx, fromPdf, outline, sections, finder, place, MAX };
});
