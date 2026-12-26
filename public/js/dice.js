'use strict';
/* Real polyhedra, projected by hand. Every roll lands on the number the table rolled. */
const Dice = (() => {
  const P = (1 + Math.sqrt(5)) / 2, q = 1 / P, V = (a, b) => a.map((x, i) => x + b[i]), sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], unit = a => { const l = Math.hypot(...a) || 1; return a.map(x => x / l); };
  const pm = f => { const o = []; for (const a of [-1, 1]) for (const b of [-1, 1]) o.push(...f(a, b)); return o; };
  const VERT = {
    4: [[1, 1, 1], [1, -1, -1], [-1, 1, -1], [-1, -1, 1]], 6: pm((a, b) => [[a, b, 1], [a, b, -1]]), 8: [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]],
    10: [[0, 0, 1], [0, 0, -1], ...Array.from({ length: 10 }, (_, i) => [Math.cos(i * Math.PI / 5), Math.sin(i * Math.PI / 5), i % 2 ? .105 : -.105])],
    12: [...pm((a, b) => [[a, b, 1], [a, b, -1], [0, a * q, b * P], [a * q, b * P, 0], [a * P, 0, b * q]])], 20: pm((a, b) => [[0, a, b * P], [a, b * P, 0], [a * P, 0, b]])
  };
  const SHAPE = {}; for (const n in VERT) {
    const v = VERT[n].map(p => p.slice()), m = Math.max(...v.map(p => Math.hypot(...p))); v.forEach(p => { for (let i = 0; i < 3; i++) p[i] /= m; }); const faces = [], seen = new Set();
    for (let i = 0; i < v.length; i++) for (let j = i + 1; j < v.length; j++) for (let k = j + 1; k < v.length; k++) { let N = unit(cross(sub(v[j], v[i]), sub(v[k], v[i]))); let d = dot(N, v[i]); if (d < 0) { N = N.map(x => -x); d = -d; } if (d < .05 || v.some(p => dot(N, p) > d + .02)) continue; const on = v.map((p, z) => z).filter(z => Math.abs(dot(N, v[z]) - d) < .02), key = on.join(); if (seen.has(key)) continue; seen.add(key); const C = on.reduce((a, z) => V(a, v[z]), [0, 0, 0]).map(x => x / on.length), u = unit(sub(v[on[0]], C)), w = cross(N, u); on.sort((a, b) => Math.atan2(dot(sub(v[a], C), w), dot(sub(v[a], C), u)) - Math.atan2(dot(sub(v[b], C), w), dot(sub(v[b], C), u))); let up = sub(v[on.reduce((a, z) => n === '10' ? (Math.abs(v[z][2]) > Math.abs(v[a][2]) ? z : a) : a, on[0])], C); if (n === '6') up = V(sub(v[on[0]], C), sub(v[on[1]], C)); faces.push({ on, N, C, up: unit(up) }); }
    SHAPE[n] = { v, faces };
  }
  /* rotation matrix that brings a face to the camera with its number upright */
  const settle = F => { const x = cross(F.up, F.N); return [x, F.up.map(a => -a), F.N]; };
  const rot = (ax, t) => { const [x, y, z] = ax, c = Math.cos(t), s = Math.sin(t), k = 1 - c; return [[c + x * x * k, x * y * k - z * s, x * z * k + y * s], [y * x * k + z * s, c + y * y * k, y * z * k - x * s], [z * x * k - y * s, z * y * k + x * s, c + z * z * k]]; };
  const app = (M, p) => [dot(M[0], p), dot(M[1], p), dot(M[2], p)], mul = (A, B) => A.map(r => [0, 1, 2].map(j => r[0] * B[0][j] + r[1] * B[1][j] + r[2] * B[2][j]));
  const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), L = unit([-.45, -.65, .75]);
  function die(c, d, x, y, R, M, col, val, alpha, lit) {
    const S = SHAPE[d === 100 ? 10 : d] || SHAPE[6], n = S.faces.length, base = rgb(col), pts = S.v.map(p => app(M, p)); c.save(); c.globalAlpha = alpha; c.translate(x, y); c.lineJoin = 'round';
    S.faces.forEach((F, i) => { const N = app(M, F.N); if (N[2] <= .01) return; const k = .55 + .6 * Math.max(0, dot(N, L)); c.beginPath(); F.on.forEach((z, j) => c[j ? 'lineTo' : 'moveTo'](pts[z][0] * R, pts[z][1] * R)); c.closePath(); c.fillStyle = 'rgb(' + base.map(b => Math.min(255, b * k + 22 * k | 0)).join() + ')'; c.fill(); c.strokeStyle = 'rgba(255,255,255,.28)'; c.lineWidth = R * .035; c.stroke();
      if (N[2] > .35) { const C = app(M, F.C), u = app(M, F.up), w = app(M, cross(F.up, F.N)); let t = i === 0 ? val : 1 + (val - 1 + i) % (d === 100 ? 100 : n); if (d === 100 && i) t = i * 10; c.save(); c.transform(w[0], w[1], -u[0], -u[1], C[0] * R, C[1] * R); c.fillStyle = i === 0 && lit ? lit : '#fff'; c.font = '700 ' + R * ({ 4: .55, 6: .85, 8: .56, 10: .46, 12: .5, 20: .4, 100: .4 }[d] || .5) + 'px "Alegreya Sans",sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(t, 0, R * .03); if ((t === 6 || t === 9) && d > 6) c.fillRect(-R * .1, R * .19, R * .2, R * .035); c.restore(); } });
    c.restore();
  }
  const live = []; let still = false;
  function throwDice(list, col, W, H, quick) {
    const a = list.filter(z => SHAPE[z.d] || z.d === 100).slice(0, 14); if (!a.length) return; const R = Math.max(24, Math.min(46, W / 16)) * (a.length > 6 ? .75 : 1), cx = W / 2, cy = H * .46, per = Math.min(a.length, Math.max(3, Math.floor(W * .7 / (R * 2.5)))); live.forEach(z => z.end = Math.min(z.end, performance.now() + 120));
    a.forEach((z, i) => { const row = Math.floor(i / per), inRow = Math.min(per, a.length - row * per), x = cx + (i % per - (inRow - 1) / 2) * R * 2.45, y = cy + row * R * 2.3, ang = Math.random() * 6.3, side = Math.random() < .5 ? -1 : 1; live.push({ d: z.d, v: z.v, drop: z.x, x, y, R, x0: cx + side * W * .6, y0: H * (.3 + Math.random() * .6), ax: unit([Math.cos(ang), Math.sin(ang), .4]), sp: (9 + Math.random() * 5) * side, F: mul(mul(rot([1, 0, 0], .3), rot([0, 1, 0], (Math.random() - .5) * .7)), settle(SHAPE[z.d === 100 ? 10 : z.d].faces[0])), t: performance.now() + i * 45, dur: still || quick ? 1 : 900 + Math.random() * 250, end: performance.now() + 2700 + i * 45, col: z.d === 20 && z.v === 20 && !z.x ? '#b98a1f' : z.d === 20 && z.v === 1 && !z.x ? '#8c1f2d' : col }); });
  }
  function draw(c) { const now = performance.now(); for (let i = live.length - 1; i >= 0; i--) if (now > live[i].end + 350) live.splice(i, 1);
    for (const z of live) { const p = Math.max(0, Math.min(1, (now - z.t) / z.dur)); if (now < z.t) continue; const e = 1 - Math.pow(1 - p, 3), hop = Math.abs(Math.sin(p * Math.PI * 2.5)) * (1 - p) * z.R * 2.4, x = z.x0 + (z.x - z.x0) * e, y = z.y0 + (z.y - z.y0) * e, al = now > z.end ? Math.max(0, 1 - (now - z.end) / 350) : 1; c.save(); c.globalAlpha = .35 * al; c.fillStyle = '#0c0510'; c.beginPath(); c.ellipse(x + z.R * .12, y + z.R * .72, z.R * (.95 - hop / z.R * .1), z.R * .42, 0, 0, 7); c.fill(); c.restore(); die(c, z.d, x, y - hop, z.R, mul(rot(z.ax, (1 - e) * z.sp), z.F), z.col, z.v, al * (z.drop && p === 1 ? .4 : 1), p === 1 ? '#fff6d8' : null); }
    return live.length > 0; }
  return { throwDice, draw, die, SHAPE, settle, mul, rot, calm: v => still = v, busy: () => live.length > 0 };
})();
