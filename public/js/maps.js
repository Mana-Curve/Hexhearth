/* Landscapes: terrain, scenery, ready-made scenes and random generators. */
(function (root, make) { if (typeof module === 'object' && module.exports) module.exports = make(); else root.Maps = make(); })(this, function () {
'use strict';
/* code: [name, group] */
const TILES = {
  '.': 'Flagstone', 'M': 'Marble', 'p': 'Planks', 'c': 'Cobbles', 'r': 'Rubble', ',': 'Dirt', 'g': 'Grass', 'G': 'Forest floor', 's': 'Sand', 'S': 'Snow', 'i': 'Ice', 'a': 'Ash', 'm': 'Marsh', 'w': 'Shallows', 'W': 'Deep water', 'l': 'Lava', 'X': 'Chasm', '#': 'Stone wall', 'H': 'Timber wall', 'R': 'Rock', ' ': 'Nothing'
};
const SOLID = '#HRX ', OPAQUE = '#HR ', HARD = 'rmwWl';
/* scenery: name, group, size in cells, light radius */
const PROPS = {
  tree: ['Tree', 'Nature', 2], pine: ['Pine', 'Nature', 2], dead: ['Dead tree', 'Nature', 2], palm: ['Palm', 'Nature', 2], bush: ['Bush', 'Nature', 1], flower: ['Flowers', 'Nature', 1], reeds: ['Reeds', 'Nature', 1], cactus: ['Cactus', 'Nature', 1], mush: ['Mushrooms', 'Nature', 1, 1.5], rock: ['Rock', 'Nature', 1], boulder: ['Boulder', 'Nature', 2], log: ['Fallen log', 'Nature', 2], stump: ['Stump', 'Nature', 1], crystal: ['Crystals', 'Nature', 1, 2.5], bones: ['Bones', 'Nature', 1], web: ['Web', 'Nature', 1],
  table: ['Long table', 'Furniture', 2], rtable: ['Round table', 'Furniture', 1], stool: ['Stool', 'Furniture', 1], bar: ['Counter', 'Furniture', 1], shelf: ['Bookshelf', 'Furniture', 1], bed: ['Bed', 'Furniture', 1], rug: ['Rug', 'Furniture', 3], throne: ['Throne', 'Furniture', 1], barrel: ['Barrel', 'Furniture', 1], crate: ['Crate', 'Furniture', 1], sack: ['Sacks', 'Furniture', 1], chest: ['Chest', 'Furniture', 1], gold: ['Treasure pile', 'Furniture', 2, 1],
  fire: ['Campfire', 'Light', 1, 6], hearth: ['Hearth', 'Light', 1, 6], torch: ['Torch', 'Light', 1, 5], brazier: ['Brazier', 'Light', 1, 6], candle: ['Candles', 'Light', 1, 3], portal: ['Portal', 'Light', 2, 6],
  door: ['Door', 'Structure', 1], stairs: ['Stairs', 'Structure', 1], pillar: ['Pillar', 'Structure', 1], statue: ['Statue', 'Structure', 1], altar: ['Altar', 'Structure', 1], sarc: ['Sarcophagus', 'Structure', 1], grave: ['Gravestone', 'Structure', 1], fountain: ['Fountain', 'Structure', 2], well: ['Well', 'Structure', 1], tent: ['Tent', 'Structure', 2], cart: ['Cart', 'Structure', 2], boat: ['Boat', 'Structure', 2], banner: ['Banner', 'Structure', 1], trap: ['Trap', 'Structure', 1]
};
function rngOf(seed) { let a = seed >>> 0; return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

class B {
  constructor(w, h, base, seed) { this.w = w; this.h = h; this.t = new Array(w * h).fill(base); this.props = []; this.mons = []; this.r = rngOf(seed || 7); this.start = [2, 2]; }
  in(x, y) { return x >= 0 && y >= 0 && x < this.w && y < this.h; }
  get(x, y) { return this.in(x, y) ? this.t[y * this.w + x] : ' '; }
  set(x, y, c) { if (this.in(x, y)) this.t[y * this.w + x] = c; return this; }
  rect(x, y, w, h, c) { for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) this.set(i, j, c); return this; }
  room(x, y, w, h, f, wl) { this.rect(x, y, w, h, wl); return this.rect(x + 1, y + 1, w - 2, h - 2, f); }
  blob(cx, cy, rx, ry, c, j) { j = j == null ? .25 : j; const p = this.r() * 9, q = this.r() * 9; for (let y = 0; y < this.h; y++) for (let x = 0; x < this.w; x++) { const dx = (x - cx) / rx, dy = (y - cy) / ry, a = Math.atan2(dy, dx); if (Math.hypot(dx, dy) < 1 + j * (Math.sin(a * 3 + p) * .6 + Math.sin(a * 5 + q) * .4)) this.set(x, y, c); } return this; }
  path(pts, wd, c, keep) { for (let k = 0; k < pts.length - 1; k++) { const [x0, y0] = pts[k], [x1, y1] = pts[k + 1], n = Math.ceil(Math.hypot(x1 - x0, y1 - y0) * 3); for (let i = 0; i <= n; i++) { const x = x0 + (x1 - x0) * i / n, y = y0 + (y1 - y0) * i / n; for (let b = Math.ceil(y - wd / 2); b < y + wd / 2; b++) for (let a = Math.ceil(x - wd / 2); a < x + wd / 2; a++) if (!keep || !keep.includes(this.get(a, b))) this.set(a, b, c); } } return this; }
  p(t, x, y, o) { if (t === 'door') { const c = this.get(x, y); if (c === 'H') this.set(x, y, 'p'); else if (c === '#') this.set(x, y, '.'); } this.props.push(Object.assign({ t, x, y }, o || {})); return this; }
  free(x, y, n) { n = n || 1; return !this.props.some(p => { const s = PROPS[p.t][2]; return p.t !== 'rug' && x < p.x + s && x + n > p.x && y < p.y + s && y + n > p.y; }); }
  scatter(t, n, on, avoid) { const s = PROPS[t][2]; for (let i = 0, k = 0; i < n * 40 && k < n; i++) { const x = Math.floor(this.r() * (this.w - s + 1)), y = Math.floor(this.r() * (this.h - s + 1)); let ok = this.free(x, y, s); for (let a = 0; a < s && ok; a++) for (let b = 0; b < s && ok; b++) ok = on.includes(this.get(x + a, y + b)); if (ok && avoid) ok = !avoid.some(v => Math.hypot(v[0] - x, v[1] - y) < (v[2] || 3)); if (ok) { this.p(t, x, y, { r: Math.floor(this.r() * 4) }); k++; } } return this; }
  mix(from, to, ch) { for (let i = 0; i < this.t.length; i++) if (this.t[i] === from && this.r() < ch) this.t[i] = to; return this; }
  m(n, x, y, o) { this.mons.push(Object.assign({ n, x, y }, o || {})); return this; }
  out(o) { return Object.assign({ w: this.w, h: this.h, tiles: this.t.join(''), props: this.props, mons: this.mons, start: this.start, light: 'day', weather: 'none', amb: 'none', vision: false }, o); }
}

const PRESETS = [
{ id: 'tavern', name: 'The Salted Lantern', kind: 'Indoors', desc: 'A harbor tavern with a roaring hearth, a cellar hatch and at least one customer who is watching you.', make() {
  const b = new B(28, 20, 'c', 11);
  b.rect(0, 0, 28, 2, 'g').rect(0, 18, 28, 2, 'g');
  b.room(3, 2, 22, 15, 'p', 'H').rect(4, 3, 5, 5, '.').rect(9, 3, 1, 5, 'H').rect(4, 8, 6, 1, 'H').rect(18, 3, 1, 5, 'H').rect(18, 8, 7, 1, 'H').rect(24, 8, 1, 1, 'H');
  b.p('door', 9, 5, { r: 1 }).p('door', 21, 8, { r: 0 }).p('door', 13, 16, { r: 0 });
  b.p('rug', 12, 9).p('table', 5, 10).p('table', 5, 13).p('rtable', 16, 11).p('rtable', 20, 11).p('rtable', 18, 14).p('rtable', 11, 13);
  [[5, 9], [6, 11], [5, 12], [6, 14], [15, 11], [17, 11], [21, 11], [19, 11], [18, 13], [18, 15], [11, 12], [12, 13]].forEach(s => b.p('stool', s[0], s[1]));
  for (let x = 11; x < 17; x++) b.p('bar', x, 6);
  b.p('barrel', 11, 3).p('barrel', 12, 3).p('barrel', 14, 3).p('shelf', 16, 3).p('hearth', 24, 12, { r: 1 }).p('candle', 16, 14).p('candle', 7, 13);
  b.p('stairs', 4, 3).p('crate', 7, 3).p('crate', 8, 3).p('sack', 4, 6).p('barrel', 8, 7).p('bed', 19, 4).p('bed', 23, 4).p('chest', 19, 7).p('candle', 21, 3);
  b.p('cart', 1, 12).p('tree', 0, 0).p('tree', 25, 0).p('bush', 10, 1).p('flower', 14, 1).p('tree', 25, 18).p('bush', 6, 18).p('tree', 1, 18);
  b.start = [13, 14]; b.m('Commoner', 14, 4).m('Bandit', 20, 12).m('Bandit', 21, 10).m('Scout', 11, 11);
  return b.out({ amb: 'hearth', light: 'dusk', notes: 'The cellar stairs behind the bar lead anywhere you need them to. The two bandits by the hearth owe somebody money.' }); } },
{ id: 'oldroad', name: 'Ambush on Kingsroad', kind: 'Wilderness', desc: 'A rutted forest road, an overturned cart, and too much birdsong.', make() {
  const b = new B(32, 22, 'g', 21);
  b.blob(5, 4, 8, 5, 'G').blob(26, 4, 8, 5, 'G').blob(6, 19, 9, 4, 'G').blob(27, 19, 8, 4, 'G').path([[0, 13], [8, 11], [15, 12], [22, 9], [31, 10]], 3, ',').path([[17, 0], [19, 5], [18, 8]], 2, 'w');
  b.p('cart', 15, 11, { r: 1 }).p('crate', 17, 13).p('sack', 14, 13).p('barrel', 18, 11).p('log', 11, 8).p('boulder', 22, 5).p('boulder', 8, 15).p('stump', 13, 16);
  const av = [[2, 13, 3], [16, 12, 3], [12, 5, 2], [21, 14, 2], [24, 6, 2], [10, 17, 2]];
  b.scatter('tree', 22, 'gG', av).scatter('pine', 12, 'G', av).scatter('bush', 14, 'gG', av).scatter('flower', 9, 'g').scatter('rock', 7, 'gG', av).scatter('mush', 4, 'G');
  b.start = [2, 13]; b.m('Goblin Warrior', 12, 6, { hid: 1 }).m('Goblin Warrior', 21, 14, { hid: 1 }).m('Goblin Warrior', 24, 7, { hid: 1 }).m('Goblin Boss', 20, 10);
  return b.out({ amb: 'forest', notes: 'Three goblins hide in the treeline. They want the cart, not a fight to the death.' }); } },
{ id: 'warren', name: 'Goblin Warren', kind: 'Underground', desc: 'Low tunnels, a stolen feast and a wolf pen. Vision is limited by the rock around you.', make() {
  const b = new B(34, 24, 'R', 5);
  b.blob(5, 19, 4, 3, ',').blob(14, 17, 4, 3.4, ',').blob(9, 7, 5, 4, ',').blob(20, 8, 5, 4.4, ',').blob(28, 16, 4.6, 5, ',').blob(29, 5, 3, 3, ',');
  b.path([[0, 20], [5, 19], [12, 18]], 2, ',').path([[12, 15], [9, 9]], 2, ',').path([[14, 7], [18, 8]], 2, ',').path([[16, 16], [20, 11]], 2, ',').path([[23, 10], [27, 13]], 2, ',').path([[24, 7], [28, 5]], 2, ',').blob(21, 6, 1.8, 1.4, 'w', .1).mix(',', 'r', .06);
  b.p('fire', 14, 17).p('tent', 11, 15).p('sack', 16, 19).p('barrel', 17, 18).p('crate', 13, 20).p('bones', 7, 6).p('bones', 10, 8).p('web', 29, 3).p('chest', 30, 4).p('gold', 28, 5).p('torch', 23, 10).p('torch', 9, 10).p('mush', 5, 17).p('mush', 21, 9).p('throne', 29, 17).p('brazier', 27, 14).p('brazier', 31, 18).p('trap', 12, 13, { hid: 1 }).p('banner', 27, 19);
  b.start = [1, 19]; b.m('Goblin Warrior', 13, 18).m('Goblin Warrior', 16, 16).m('Wolf', 8, 6).m('Wolf', 10, 6).m('Goblin Warrior', 21, 10).m('Goblin Boss', 28, 17).m('Goblin Warrior', 30, 15).m('Giant Spider', 28, 4, { hid: 1 });
  return b.out({ light: 'dark', vision: true, amb: 'cave', notes: 'Trap at the north tunnel: DC 13 Perception to spot, DC 13 Dexterity save or 2d6 piercing. The treasure room belongs to the spider.' }); } },
{ id: 'crypt', name: 'The Drowned Crypt', kind: 'Underground', desc: 'Flooded burial halls behind sealed doors. Something keeps relighting the candles.', make() {
  const b = new B(34, 24, ' ', 8);
  b.room(1, 9, 8, 7, '.', '#').room(8, 6, 13, 13, '.', '#').room(20, 1, 13, 9, '.', '#').room(20, 14, 13, 9, '.', '#').room(9, 1, 9, 6, '.', '#').room(9, 18, 9, 6, '.', '#').room(26, 9, 7, 6, 'M', '#');
  b.blob(14, 12, 3.6, 3.4, 'w', .15).blob(14, 12, 1.6, 1.5, 'W', .1).blob(27, 19, 4, 2.6, 'w', .2).mix('.', 'r', .05);
  b.p('door', 8, 12, { r: 1 }).p('door', 13, 6, { r: 0 }).p('door', 13, 18, { r: 0 }).p('door', 20, 8, { r: 1 }).p('door', 20, 16, { r: 1 }).p('door', 29, 14, { r: 0, lock: 1 });
  [[10, 8], [18, 8], [10, 16], [18, 16]].forEach(q => b.p('pillar', q[0], q[1]));
  [[11, 3], [15, 3], [11, 21], [15, 21]].forEach(q => b.p('sarc', q[0], q[1]));
  [[22, 3], [25, 3], [28, 3], [31, 3]].forEach(q => b.p('sarc', q[0], q[1])); 
  b.p('candle', 10, 10).p('candle', 18, 14).p('torch', 3, 10).p('altar', 29, 11).p('candle', 28, 10).p('candle', 30, 10).p('statue', 27, 12).p('statue', 31, 12).p('bones', 23, 6).p('bones', 12, 15).p('chest', 31, 21).p('web', 21, 21).p('trap', 24, 17, { hid: 1 }).p('stairs', 2, 14).p('candle', 25, 7);
  b.start = [3, 12]; b.m('Skeleton', 17, 9).m('Skeleton', 11, 15).m('Zombie', 12, 4).m('Zombie', 15, 20).m('Skeleton', 24, 6).m('Ghoul', 28, 6).m('Shadow', 26, 18, { hid: 1 }).m('Wight', 29, 12);
  return b.out({ light: 'dark', vision: true, amb: 'crypt', notes: 'The locked marble chapel opens to a silver key in the south-east chest, or DC 15 thieves’ tools.' }); } },
{ id: 'bridge', name: 'Broken Bridge Gorge', kind: 'Wilderness', desc: 'One narrow crossing over a very long drop. Whoever holds the middle holds the fight.', make() {
  const b = new B(32, 20, 'g', 34);
  b.path([[15, -1], [17, 6], [15, 13], [17, 21]], 8, 'r').path([[15, -1], [17, 6], [15, 13], [17, 21]], 6, 'X').path([[0, 10], [11, 9]], 2, ',').path([[20, 9], [31, 9]], 2, ',').rect(11, 9, 10, 2, 'p').set(15, 9, 'X').set(17, 10, 'X');
  b.p('fire', 25, 6).p('tent', 27, 4).p('tent', 23, 3).p('crate', 22, 11).p('crate', 22, 8).p('barrel', 23, 11).p('banner', 21, 7).p('banner', 21, 12).p('statue', 9, 7).p('statue', 9, 12);
  const av = [[2, 10, 3], [24, 8, 4], [27, 11, 2], [10, 9, 2]];
  b.scatter('pine', 18, 'g', av).scatter('boulder', 6, 'g', av).scatter('rock', 9, 'gr', av).scatter('bush', 8, 'g', av).scatter('flower', 6, 'g');
  b.start = [2, 9]; b.m('Bandit', 22, 9).m('Bandit', 22, 10).m('Bandit', 25, 8).m('Bandit Captain', 26, 9).m('Scout', 25, 13);
  return b.out({ amb: 'wind', notes: 'Two planks are missing. A fall is 6d6 bludgeoning, or DC 15 Dexterity to catch the edge.' }); } },
{ id: 'pass', name: 'Frostfang Pass', kind: 'Wilderness', desc: 'Snow to the knee, a frozen tarn, and prints that do not match any boot.', make() {
  const b = new B(32, 22, 'S', 13);
  b.blob(3, 1, 9, 4, 'R').blob(28, 1, 8, 5, 'R').blob(30, 21, 9, 4, 'R').blob(2, 21, 7, 3.5, 'R').blob(16, 12, 6, 3.4, 'i').blob(18, 12, 2, 1.2, 'W', .1).path([[0, 10], [8, 8], [16, 6], [24, 9], [31, 12]], 2, 'r', 'RiW');
  b.p('fire', 6, 12).p('tent', 3, 12).p('bones', 22, 13).p('bones', 25, 6).p('crystal', 20, 3).p('crystal', 27, 16).p('log', 10, 15).p('cart', 12, 4, { r: 1 });
  const av = [[2, 9, 3], [6, 12, 3], [24, 12, 3], [26, 9, 2]];
  b.scatter('pine', 14, 'S', av).scatter('dead', 5, 'S', av).scatter('boulder', 5, 'S', av).scatter('rock', 9, 'Sr', av);
  b.start = [1, 9]; b.m('Winter Wolf', 24, 12).m('Wolf', 22, 14).m('Wolf', 26, 13).m('Ogre', 27, 9, { hid: 1 });
  return b.out({ weather: 'snow', amb: 'wind', notes: 'The ice holds one Medium creature per square. Heavier than that: DC 10 Dexterity or into the tarn.' }); } },
{ id: 'caldera', name: 'Dragon’s Caldera', kind: 'Lair', desc: 'A lava-lit hall of ash and stolen gold. Bring rope, fire resistance and a plan.', make() {
  const b = new B(36, 26, 'R', 41);
  b.blob(18, 13, 16, 11, 'a', .12).blob(8, 7, 4, 2.6, 'l', .3).blob(29, 19, 5, 2.8, 'l', .3).blob(9, 20, 3.6, 2, 'l', .3).path([[12, 8], [18, 5], [24, 4]], 2, 'l').path([[24, 21], [18, 20], [12, 20]], 2, 'l').path([[0, 13], [6, 13]], 3, 'a').path([[18, 3], [18, 9]], 2, 'r').mix('a', 'r', .07);
  b.p('gold', 27, 9).p('gold', 29, 11).p('gold', 28, 13).p('chest', 30, 10).p('chest', 31, 13).p('bones', 21, 11).p('bones', 14, 15).p('bones', 23, 16).p('crystal', 15, 10).p('crystal', 24, 7).p('statue', 8, 11).p('statue', 8, 15).p('pillar', 13, 11).p('pillar', 13, 16).p('pillar', 20, 17);
  b.scatter('rock', 10, 'a', [[3, 13, 4], [27, 11, 5]]);
  b.start = [2, 12]; b.m('Young Red Dragon', 24, 11).m('Kobold Warrior', 15, 12).m('Kobold Warrior', 16, 15).m('Kobold Warrior', 18, 11).m('Kobold Warrior', 19, 15);
  return b.out({ light: 'dark', weather: 'embers', amb: 'lava', notes: 'Lava: 10d10 fire on entry or starting a turn in it. The dragon talks first if they arrive with a gift.' }); } },
{ id: 'dunes', name: 'Temple in the Dunes', kind: 'Ruins', desc: 'Half a temple stands clear of the sand. The other half is still full.', make() {
  const b = new B(34, 24, 's', 55);
  b.room(10, 4, 16, 14, '.', '#').rect(14, 14, 8, 1, '#').rect(17, 14, 2, 1, '.').rect(17, 17, 2, 1, '.').rect(11, 5, 14, 1, 'M').rect(16, 6, 4, 7, 'M').blob(11, 16, 3, 2, 's').blob(25, 6, 2.4, 3, 's').blob(24, 15, 3, 2, 's', .3).rect(8, 20, 3, 1, 'w').blob(6, 20, 3.4, 2, 'w', .2).mix('.', 'r', .08);
  [[12, 7], [12, 10], [14, 7], [14, 10], [21, 7], [21, 10], [23, 10]].forEach(q => b.p('pillar', q[0], q[1]));
  b.p('altar', 17, 5).p('statue', 15, 5).p('statue', 20, 5).p('brazier', 16, 8).p('brazier', 19, 8).p('sarc', 13, 12).p('sarc', 22, 12).p('chest', 24, 12).p('fountain', 17, 19).p('trap', 18, 12, { hid: 1 });
  const av = [[17, 22, 4], [18, 16, 3]];
  b.p('palm', 3, 17).p('palm', 8, 21).p('palm', 4, 21).p('reeds', 9, 19).p('reeds', 3, 20).scatter('cactus', 8, 's', av).scatter('rock', 9, 's', av).scatter('bones', 4, 's', av).scatter('boulder', 4, 's', av);
  b.start = [17, 22]; b.m('Mummy', 18, 6).m('Skeleton', 15, 9).m('Skeleton', 20, 9).m('Giant Scorpion', 28, 14, { hid: 1 }).m('Swarm of Insects', 12, 15);
  return b.out({ weather: 'dust', amb: 'wind', notes: 'Pressure plate before the altar steps: DC 14 Dexterity or 3d6 poison from the statues.' }); } },
{ id: 'docks', name: 'Gullwharf Docks', kind: 'Town', desc: 'Warehouses, wet planks and a boat that must not leave before dawn.', make() {
  const b = new B(34, 24, 'c', 66);
  b.rect(0, 14, 34, 10, 'W').rect(0, 13, 34, 1, 'w').rect(5, 12, 3, 10, 'p').rect(16, 12, 3, 9, 'p').rect(27, 12, 3, 10, 'p').rect(0, 11, 34, 1, 'p');
  b.room(1, 1, 11, 8, 'p', 'H').room(20, 1, 13, 8, 'p', 'H').rect(26, 2, 1, 6, 'H');
  b.p('door', 6, 8, { r: 0 }).p('door', 23, 8, { r: 0 }).p('door', 26, 5, { r: 1 }).p('boat', 9, 17).p('boat', 20, 15).p('boat', 25, 18).p('boat', 2, 16);
  [[2, 2], [3, 2], [2, 3], [9, 2], [10, 2], [10, 3], [9, 6], [21, 2], [22, 2], [21, 3], [27, 2], [31, 2], [31, 3]].forEach(q => b.p('crate', q[0], q[1]));
  b.p('barrel', 13, 10).p('barrel', 14, 10).p('barrel', 6, 13).p('crate', 17, 19).p('barrel', 28, 20).p('sack', 28, 14).p('torch', 4, 10).p('torch', 15, 10).p('torch', 25, 10).p('candle', 6, 4).p('candle', 29, 5).p('chest', 31, 6).p('table', 28, 3).p('cart', 14, 6).p('well', 16, 3).p('crate', 13, 2).p('sack', 18, 8);
  b.start = [15, 0]; b.m('Tough', 7, 17).m('Tough', 17, 16).m('Bandit', 28, 18).m('Spy', 29, 4, { hid: 1 }).m('Tough', 5, 5);
  return b.out({ light: 'dark', weather: 'rain', amb: 'rain', notes: 'The boat at the east pier leaves in ten rounds. The harbor watch arrives in six.' }); } },
{ id: 'mire', name: 'The Witchmire', kind: 'Wilderness', desc: 'Standing water, leaning trees and one hut with the lamp still lit.', make() {
  const b = new B(32, 24, 'm', 77);
  b.blob(8, 18, 8, 4, 'G').blob(24, 6, 6, 4, 'G').blob(6, 5, 5, 3, 'w', .4).blob(17, 15, 5, 3, 'w', .4).blob(27, 19, 5, 3, 'w', .4).blob(17, 14, 2, 1.2, 'W').path([[0, 20], [7, 18], [12, 11], [18, 8], [23, 8]], 2, 'G');
  b.room(22, 3, 7, 6, 'p', 'H').p('door', 22, 7, { r: 1 }).p('hearth', 28, 5, { r: 1 }).p('rtable', 25, 5).p('shelf', 24, 4).p('shelf', 26, 4).p('candle', 25, 7).p('bed', 27, 7);
  b.p('portal', 5, 9).p('grave', 13, 19).p('grave', 15, 19).p('grave', 14, 21).p('boat', 14, 16).p('log', 8, 13);
  const av = [[1, 19, 3], [20, 8, 3], [6, 10, 3], [12, 11, 2]];
  b.scatter('dead', 13, 'mG', av).scatter('reeds', 20, 'mw').scatter('mush', 10, 'mG').scatter('bush', 7, 'G', av).scatter('rock', 6, 'mG', av);
  b.start = [1, 19]; b.m('Green Hag', 25, 6).m('Giant Frog', 14, 13).m('Giant Frog', 19, 17).m('Will-o\'-Wisp', 6, 8, { hid: 1 }).m('Shambling Mound', 24, 17, { hid: 1 });
  return b.out({ light: 'dusk', weather: 'mist', amb: 'swamp', notes: 'The hag offers a true answer to one question. The price is a memory, chosen by her.' }); } },
{ id: 'throne', name: 'Hall of the Hollow King', kind: 'Lair', desc: 'A long marble hall, a carpet worn by kneeling, and a crown with no head in it.', make() {
  const b = new B(34, 20, ' ', 88);
  b.room(1, 1, 32, 18, 'M', '#').room(1, 1, 7, 6, '.', '#').room(1, 13, 7, 6, '.', '#').rect(24, 2, 1, 5, '#').rect(24, 13, 1, 5, '#').rect(25, 7, 7, 6, '.').rect(8, 9, 18, 2, '.');
  b.p('door', 7, 4, { r: 1 }).p('door', 7, 15, { r: 1 }).p('rug', 10, 8).p('rug', 14, 8).p('rug', 18, 8);
  [11, 15, 19, 23].forEach(x => b.p('pillar', x, 5).p('pillar', x, 14).p('brazier', x - 2, 4).p('brazier', x - 2, 15));
  b.p('throne', 29, 9, { r: 1 }).p('banner', 27, 2).p('banner', 30, 2).p('banner', 27, 17).p('banner', 30, 17).p('statue', 26, 7).p('statue', 26, 12).p('candle', 30, 7).p('candle', 30, 12).p('shelf', 3, 2).p('shelf', 5, 2).p('table', 3, 4).p('chest', 3, 17).p('crate', 5, 17).p('sarc', 3, 15).p('fountain', 16, 2);
  b.start = [2, 9]; b.m('Wraith', 28, 9).m('Animated Armor', 13, 6).m('Animated Armor', 13, 13).m('Animated Armor', 21, 6).m('Animated Armor', 21, 13).m('Specter', 27, 5, { hid: 1 });
  return b.out({ light: 'dusk', amb: 'crypt', notes: 'The armor only stirs when someone steps on the carpet.' }); } },
{ id: 'village', name: 'Millbrook Green', kind: 'Town', desc: 'A quiet village with a mill stream, a market and nothing whatever wrong with the well.', make() {
  const b = new B(34, 24, 'g', 99);
  b.path([[22, -1], [24, 6], [22, 13], [26, 25]], 3, 'w').path([[0, 12], [12, 12], [20, 11], [33, 12]], 2, ',').path([[12, 0], [12, 24]], 2, ',').blob(12, 12, 4.5, 3.6, 'c', .1).rect(21, 11, 5, 2, 'p');
  b.room(2, 2, 8, 6, 'p', 'H').p('door', 6, 7, { r: 0 }).room(2, 16, 8, 6, 'p', 'H').p('door', 6, 16, { r: 0 }).room(15, 2, 6, 6, 'p', 'H').p('door', 17, 7, { r: 0 }).room(27, 15, 6, 6, '.', '#').p('door', 29, 15, { r: 0 }).room(15, 17, 6, 5, 'p', 'H').p('door', 17, 17, { r: 0 });
  b.p('hearth', 3, 3).p('bed', 8, 3).p('table', 5, 4).p('hearth', 3, 20).p('bed', 8, 20).p('rtable', 5, 19).p('shelf', 16, 3).p('shelf', 17, 3).p('bar', 18, 5).p('altar', 30, 19).p('candle', 29, 19).p('candle', 31, 19).p('crate', 19, 20).p('barrel', 16, 20).p('sack', 18, 20);
  b.p('well', 12, 12).p('cart', 9, 13).p('barrel', 14, 10).p('crate', 15, 10).p('sack', 10, 10).p('banner', 15, 14);
  const av = [[1, 12, 3], [12, 12, 5]];
  b.scatter('tree', 13, 'g', av).scatter('bush', 10, 'g', av).scatter('flower', 16, 'g').scatter('grave', 0, 'g').p('grave', 29, 22).p('grave', 31, 22).p('grave', 27, 22);
  b.start = [1, 11]; b.m('Commoner', 13, 14).m('Commoner', 16, 12).m('Commoner', 10, 11).m('Guard', 19, 12).m('Priest', 29, 17);
  return b.out({ amb: 'forest', notes: 'Everyone here will tell you the well is fine.' }); } }
];

/* ---- random generators ---- */
function dungeon(w, h, seed, F, Wl) {
  const b = new B(w, h, ' ', seed), R = b.r, rooms = [], ri = (a, z) => a + Math.floor(R() * (z - a + 1));
  for (let i = 0; i < 200 && rooms.length < Math.max(5, w * h / 95); i++) { const rw = ri(5, 9), rh = ri(5, 8), x = ri(1, w - rw - 1), y = ri(1, h - rh - 1); if (rooms.some(o => x < o.x + o.w && x + rw > o.x && y < o.y + o.h && y + rh > o.y)) continue; rooms.push({ x, y, w: rw, h: rh, cx: x + (rw >> 1), cy: y + (rh >> 1) }); }
  rooms.sort((p, q) => p.cx - q.cx);
  rooms.forEach(o => b.rect(o.x + 1, o.y + 1, o.w - 2, o.h - 2, F));
  const inRoom = (x, y) => rooms.some(o => x > o.x && x < o.x + o.w - 1 && y > o.y && y < o.y + o.h - 1);
  const dig = (x, y) => { if (!inRoom(x, y)) b.set(x, y, F); };
  const link = (p, q) => { let x = p.cx, y = p.cy; const hz = R() < .5; const gx = () => { while (x !== q.cx) { x += Math.sign(q.cx - x); dig(x, y); } }, gy = () => { while (y !== q.cy) { y += Math.sign(q.cy - y); dig(x, y); } }; if (hz) { gx(); gy(); } else { gy(); gx(); } };
  for (let i = 1; i < rooms.length; i++) link(rooms[i - 1], rooms[i]);
  if (rooms.length > 4) link(rooms[0], rooms[rooms.length >> 1]);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (b.get(x, y) === ' ') { let n = false; for (let a = -1; a < 2; a++) for (let c = -1; c < 2; c++) if (b.get(x + a, y + c) === F) n = true; if (n) b.set(x, y, Wl); }
  /* doors: corridor cells on a room's wall ring, walled on both sides */
  rooms.forEach(o => { for (let x = o.x; x < o.x + o.w; x++) for (let y = o.y; y < o.y + o.h; y++) if (b.get(x, y) === F && !inRoom(x, y) && R() < .75) { const v = b.get(x - 1, y) === Wl && b.get(x + 1, y) === Wl, z = b.get(x, y - 1) === Wl && b.get(x, y + 1) === Wl; if ((v || z) && b.free(x, y)) b.p('door', x, y, { r: v ? 0 : 1 }); } });
  const kit = [['table', 'stool', 'candle', 'shelf'], ['sarc', 'candle', 'bones', 'statue'], ['crate', 'barrel', 'sack', 'torch'], ['bed', 'chest', 'torch', 'rtable'], ['altar', 'brazier', 'pillar', 'rug'], ['bones', 'web', 'rock', 'torch']];
  rooms.forEach((o, i) => { const k = kit[Math.floor(R() * kit.length)]; k.forEach(t => { for (let n = 0; n < 12; n++) { const s = PROPS[t][2], x = ri(o.x + 1, o.x + o.w - 1 - s), y = ri(o.y + 1, o.y + o.h - 1 - s); if ((x !== o.cx || y !== o.cy) && b.free(x, y, s) && inRoom(x, y) && inRoom(x + s - 1, y + s - 1)) { b.p(t, x, y); break; } } }); if (i === rooms.length - 1) b.p('chest', o.cx, o.y + 1); });
  b.mix(F, 'r', .04); b.start = [rooms[0].cx, rooms[0].cy]; b.rooms = rooms; return b;
}
function cave(w, h, seed) {
  let b; const s0 = seed;
  for (let k = 0; k < 20; k++) {
    b = new B(w, h, ',', s0 + k * 101); const R = b.r;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (x < 1 || y < 1 || x > w - 2 || y > h - 2 || R() < .43) b.set(x, y, 'R');
    for (let n = 0; n < 5; n++) { const o = b.t.slice(); for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) { let c = 0; for (let a = -1; a < 2; a++) for (let d = -1; d < 2; d++) if (o[(y + a) * w + x + d] === 'R') c++; b.set(x, y, c >= 5 ? 'R' : ','); } }
    const seen = new Set(); let best = [];
    for (let i = 0; i < w * h; i++) if (b.t[i] === ',' && !seen.has(i)) { const q = [i], g = []; seen.add(i); while (q.length) { const c = q.pop(); g.push(c); for (const d of [1, -1, w, -w]) if (b.t[c + d] === ',' && !seen.has(c + d)) { seen.add(c + d); q.push(c + d); } } if (g.length > best.length) best = g; }
    if (best.length < w * h * .32) continue;
    const S = new Set(best); for (let i = 0; i < w * h; i++) if (b.t[i] === ',' && !S.has(i)) b.t[i] = 'R';
    best.sort((p, q) => p % w - q % w); const st = best[Math.min(6, best.length - 1)]; b.start = [st % w, Math.floor(st / w)]; break;
  }
  const av = [[b.start[0], b.start[1], 3]];
  b.mix(',', 'r', .06); b.scatter('mush', 6, ',').scatter('rock', 9, ',', av).scatter('bones', 4, ',', av).scatter('crystal', 4, ',', av).scatter('torch', 3, ',', av).scatter('web', 3, ',', av).scatter('chest', 1, ',', [[b.start[0], b.start[1], 12]]);
  return b;
}
const WILD = { forest: ['g', 'G', 'w', ['tree', 26], ['pine', 10], ['bush', 14], ['flower', 12], ['rock', 8], ['mush', 5]], snow: ['S', 'S', 'i', ['pine', 22], ['dead', 6], ['rock', 9], ['boulder', 5], ['crystal', 3]], desert: ['s', 's', 'w', ['cactus', 14], ['palm', 6], ['rock', 10], ['boulder', 7], ['bones', 5]], swamp: ['m', 'G', 'w', ['dead', 18], ['reeds', 22], ['mush', 10], ['bush', 8], ['log', 3]], volcanic: ['a', 'r', 'l', ['rock', 16], ['boulder', 8], ['dead', 7], ['bones', 5], ['crystal', 4]] };
function wild(w, h, seed, k) {
  const c = WILD[k] || WILD.forest, b = new B(w, h, c[0], seed), R = b.r;
  for (let i = 0; i < 4; i++) b.blob(R() * w, R() * h, 4 + R() * 5, 3 + R() * 4, c[1], .4);
  if (R() < .75) { const x = w * (.3 + R() * .4); b.path([[x, -1], [x + R() * 8 - 4, h * .3], [x + R() * 8 - 4, h * .7], [x + R() * 6 - 3, h + 1]], 2 + Math.round(R() * 2), c[2]); } else b.blob(w * (.4 + R() * .3), h * (.3 + R() * .4), 4 + R() * 3, 3 + R() * 2, c[2], .3);
  const y0 = Math.round(h * (.35 + R() * .3)); const road = k === 'snow' ? 'r' : k === 'desert' ? 'r' : ',';
  b.path([[0, y0], [w * .35, y0 + R() * 6 - 3], [w * .7, y0 + R() * 6 - 3], [w, y0]], 2, road, 'zz'.concat(''));
  b.start = [1, y0]; const av = [[1, y0, 4]];
  for (const q of c.slice(3)) b.scatter(q[0], Math.round(q[1] * w * h / 700), [...new Set([c[0], c[1]])].join(''), av);
  return b;
}
const GENS = { dungeon: 'Dungeon', cave: 'Cave', forest: 'Forest', snow: 'Snowfield', desert: 'Desert', swamp: 'Swamp', volcanic: 'Volcanic waste' };
function generate(kind, w, h, seed) {
  w = Math.max(12, Math.min(60, w | 0 || 32)); h = Math.max(12, Math.min(45, h | 0 || 22)); seed = seed >>> 0 || 1;
  const b = kind === 'dungeon' ? dungeon(w, h, seed, '.', '#') : kind === 'cave' ? cave(w, h, seed) : wild(w, h, seed, kind), ug = kind === 'dungeon' || kind === 'cave';
  return b.out({ name: 'Random ' + (GENS[kind] || 'Forest').toLowerCase(), light: ug || kind === 'volcanic' ? 'dark' : 'day', vision: ug, weather: { snow: 'snow', swamp: 'mist', desert: 'dust', volcanic: 'embers' }[kind] || 'none', amb: { dungeon: 'crypt', cave: 'cave', forest: 'forest', snow: 'wind', desert: 'wind', swamp: 'swamp', volcanic: 'lava' }[kind] });
}
function blank(w, h, t) { w = Math.max(8, Math.min(60, w | 0 || 30)); h = Math.max(8, Math.min(45, h | 0 || 20)); const b = new B(w, h, TILES[t] ? t : 'g', 1); b.start = [1, h >> 1]; return b.out({ name: 'New scene' }); }
function preset(id) { const p = PRESETS.find(q => q.id === id); return p ? Object.assign(p.make(), { name: p.name, preset: p.id }) : null; }

/* ---- grid maths ---- */
const closed = s => { const m = new Set(); for (const p of s.props) if (p.t === 'door' && !p.open) m.add(p.y * s.w + p.x); return m; };
function fits(s, x, y, n, shut) { for (let a = 0; a < n; a++) for (let b = 0; b < n; b++) { const i = x + a, j = y + b; if (i < 0 || j < 0 || i >= s.w || j >= s.h) return false; if (SOLID.includes(s.tiles[j * s.w + i]) || shut.has(j * s.w + i)) return false; } return true; }
/* cheapest walking route in feet; returns {ft, path} or null */
function route(s, x0, y0, x1, y1, n) {
  const shut = closed(s); n = n || 1; if (!fits(s, x1, y1, n, shut)) return null;
  const W = s.w, N = W * s.h, cost = new Float64Array(N).fill(1e9), from = new Int32Array(N).fill(-1), buckets = [[y0 * W + x0]]; cost[y0 * W + x0] = 0; const goal = y1 * W + x1;
  for (let c = 0; c < buckets.length; c++) { const q = buckets[c]; if (!q) continue; for (let k = 0; k < q.length; k++) { const i = q[k]; if (cost[i] !== c) continue; if (i === goal) { /* of all equally short ways back, keep to the straight line */
      const path = [[x1, y1]], L = Math.hypot(x1 - x0, y1 - y0) || 1; let z = i; while (from[z] >= 0) { const x = z % W, y = (z - x) / W, st = HARD.includes(s.tiles[z]) ? 2 : 1; let best = from[z], bd = 1e9; for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) { const u = x + a, v = y + b, k = v * W + u; if ((!a && !b) || u < 0 || v < 0 || u >= W || v >= s.h || cost[k] !== cost[z] - st || (a && b && (!fits(s, u, y, n, shut) || !fits(s, x, v, n, shut)))) continue; const e = Math.abs((y1 - y0) * (u - x0) - (x1 - x0) * (v - y0)) / L; if (e < bd) { bd = e; best = k; } } z = best; path.unshift([z % W, Math.floor(z / W)]); } return { ft: c * 5, path }; } const x = i % W, y = (i - x) / W; for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) { if (!a && !b) continue; const u = x + a, v = y + b; if (!fits(s, u, v, n, shut)) continue; if (a && b && (!fits(s, u, y, n, shut) || !fits(s, x, v, n, shut))) continue; const j = v * W + u, d = c + (HARD.includes(s.tiles[j]) ? 2 : 1); if (d < cost[j]) { cost[j] = d; from[j] = i; (buckets[d] = buckets[d] || []).push(j); } } } }
  return null;
}
/* every square within a walking distance */
function reach(s, x0, y0, ft, n) {
  const shut = closed(s), W = s.w, best = new Map([[y0 * W + x0, 0]]), q = [[y0 * W + x0]], max = Math.floor(ft / 5);
  for (let c = 0; c <= max; c++) for (const i of q[c] || []) { if (best.get(i) !== c) continue; const x = i % W, y = (i - x) / W; for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) { if (!a && !b) continue; const u = x + a, v = y + b; if (!fits(s, u, v, n, shut) || (a && b && (!fits(s, u, y, n, shut) || !fits(s, x, v, n, shut)))) continue; const j = v * W + u, d = c + (HARD.includes(s.tiles[j]) ? 2 : 1); if (d <= max && d < (best.has(j) ? best.get(j) : 1e9)) { best.set(j, d); (q[d] = q[d] || []).push(j); } } }
  return [...best.keys()];
}
/* cells seen from a square, blocked by walls and closed doors */
function see(s, x0, y0, rad, out, shut) {
  const W = s.w, H = s.h, op = i => OPAQUE.includes(s.tiles[i]) || shut.has(i); out[y0 * W + x0] = 1;
  const ray = (tx, ty) => { const dx = tx - x0, dy = ty - y0, n = Math.max(Math.abs(dx), Math.abs(dy)) * 2; for (let k = 1; k < n; k++) { const x = Math.round(x0 + dx * k / n), y = Math.round(y0 + dy * k / n); if (x === Math.round(tx) && y === Math.round(ty)) break; if (op(y * W + x)) return false; } return true; };
  for (let y = Math.max(0, y0 - rad); y <= Math.min(H - 1, y0 + rad); y++) for (let x = Math.max(0, x0 - rad); x <= Math.min(W - 1, x0 + rad); x++) { const i = y * W + x; if (out[i] || Math.hypot(x - x0, y - y0) > rad + .4) continue; if (ray(x, y) || ray(x + .3, y + .3) || ray(x - .3, y - .3) || ray(x + .3, y - .3) || ray(x - .3, y + .3)) out[i] = 1; }
  return out;
}
return { TILES, PROPS, SOLID, OPAQUE, PRESETS, GENS, preset, generate, blank, route, reach, see, closed, fits, rngOf };
});
