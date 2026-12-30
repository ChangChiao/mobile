// 三款原創遊戲：雲上遺跡（平台動作）、鋼雨（雙搖桿射擊）、四鍵節拍（音樂）。畫面邏輯解析度 480 x 270
import * as A from './audio.js';
import { txt, box, poly, vgrad, clamp, clock } from './ps2games.js';
export { txt, box, clamp, clock };
export const GW = 480, GH = 270;
const circ = (g, x, y, r, f) => { g.fillStyle = f; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); };
const ring = (g, x, y, r, c, w = 1.5) => { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.arc(x, y, r, 0, 7); g.stroke(); };

// ---------- 雲上遺跡 ----------
const T = 24;
// [長度, 地面高度（0 為斷崖）, { s: 碎片[位移, 離地高]（斷崖上為絕對高度）, k: 尖刺, e: 守衛, p: 浮台[位移, 寬, 高], c: 存檔點 }]
const PLAN = [[12, 3, { s: [[6, 1], [8, 1]] }], [3, 0, { s: [[1, 6]] }], [10, 3, { k: [5], s: [[5, 4]] }], [7, 5, { s: [[3, 1]] }], [4, 0, { s: [[2, 8]] }], [10, 4, { e: 1, s: [[5, 4]] }], [6, 6, { s: [[2, 1], [4, 1]] }], [9, 0, { p: [[1, 2, 5], [5, 3, 4]], s: [[1, 7], [6, 6]] }], [12, 3, { c: 1, k: [6, 7], s: [[6, 4], [10, 1]] }], [5, 5, { s: [[2, 3]] }], [3, 0, {}], [11, 5, { e: 1, s: [[5, 4], [8, 1]] }], [11, 0, { p: [[1, 2, 5], [4, 2, 6], [8, 2, 5]], s: [[1, 7], [5, 8], [8, 7]] }], [12, 2, { c: 1, e: 1, k: [9], s: [[3, 1], [9, 4]] }], [6, 4, { s: [[3, 1]] }], [6, 6, { k: [3], s: [[3, 4]] }], [4, 0, { s: [[2, 9]] }], [13, 4, { e: 1, k: [9], s: [[4, 1], [9, 4]] }], [10, 0, { p: [[1, 2, 5], [5, 3, 6]], s: [[2, 7], [6, 8]] }], [16, 3, { c: 1, s: [[3, 1], [5, 1]] }]];
export const LEVEL = (() => {
  const H = [], P = [], S = [], K = [], E = [], C = [2];
  for (const [n, h, o] of PLAN) { const x = H.length; for (let i = 0; i < n; i++) H.push(h); (o.s || []).forEach(([a, b]) => S.push([(x + a + .5) * T, GH - (h + b) * T])); (o.k || []).forEach(a => K.push(x + a)); (o.p || []).forEach(([a, w, y]) => P.push([(x + a) * T, GH - y * T, w * T])); if (o.e) E.push([(x + 2) * T, (x + n - (o.k ? 5 : 2)) * T, GH - h * T]); if (o.c) C.push(x + 1); }
  return { H, P, S, K, E, C, W: H.length * T, end: (H.length - 5) * T };
})();
export function ruins(io) {
  const L = LEVEL, me = { x: 2.5 * T, y: 0, vx: 0, vy: 0, air: 2, dash: 0, cool: 0, face: 1, inv: 0 }, got = new Set(), foes = L.E.map(([a, b, y]) => ({ a, b, y, x: b, d: -1 })), bits = [], tail = [];
  let time = 0, hp = 3, cp = 0, hurtN = 0, done = 0, lost = 0, coy = 0, buf = 0, cam = 0, was = false; const top = x => { const h = L.H[clamp(x / T | 0, 0, L.H.length - 1)]; return h ? GH - h * T : 9e3; };
  me.y = top(me.x); const puff = (x, y, c, n = 8) => { for (let i = 0; i < n; i++) bits.push({ x, y, vx: Math.cos(i * 2.4) * (30 + i * 9), vy: Math.sin(i * 2.4) * 60 - 40, t: .6, c }); };
  const hurt = fall => { if (me.inv > 0 && !fall || done) return; hp--; hurtN++; me.inv = 1.3; io.rumble(1); A.tone(140, .25, { type: 'sawtooth', g: .1 }); if (hp <= 0) { lost = .001; return; } if (fall) { me.x = L.C[cp] * T + 12; me.y = top(me.x) - 40; me.vx = me.vy = 0; tail.length = 0; } else { me.vy = -230; me.vx = -me.face * 150; } };
  return {
    id: 'ruins', me, foes, music: 1, get over() { return done > 2.2 || lost > 1.4; }, get hp() { return hp; }, get won() { return !!done; }, get shards() { return got.size; }, light: () => hp > 1 ? [255, 150, 60] : [255, 30, 20],
    step(dt, pad) {
      time += done || lost ? 0 : dt; for (const b of bits) { b.x += b.vx * dt; b.y += b.vy * dt; b.vy += 260 * dt; b.t -= dt; } for (let i = bits.length; i--;) if (bits[i].t < 0) bits.splice(i, 1); if (lost) { lost += dt; return; } if (done) done += dt;
      const x = done ? .6 : pad.x, ice = me.dash > 0; me.inv -= dt; me.cool -= dt; me.dash -= dt; coy -= dt; buf -= dt; if (Math.abs(x) > .2) me.face = Math.sign(x);
      if ((pad.hit('sqr') || pad.hit('r1')) && me.cool < 0 && !done) { me.dash = .2; me.cool = .7; me.vy = 0; A.tone(520, .12, { type: 'sawtooth', g: .04 }); }
      me.vx = me.dash > 0 ? me.face * 360 : me.vx + (x * 150 - me.vx) * Math.min(1, dt * 11); if (me.dash <= 0) me.vy = Math.min(430, me.vy + 900 * dt); const jump = pad.on('crs'); if (pad.hit('crs')) buf = .12; if (was && !jump && me.vy < -120) me.vy *= .5; was = jump;
      if (buf > 0 && !done && (coy > 0 || me.air < 2)) { me.vy = coy > 0 ? -335 : -300; if (coy <= 0) { me.air = 2; puff(me.x, me.y, '#ffffff', 5); } else me.air = 1; coy = buf = 0; A.tone(me.air > 1 ? 560 : 420, .1, { type: 'triangle', g: .07 }); }
      let nx = clamp(me.x + me.vx * dt, 10, L.W - 10); const e = nx + Math.sign(me.vx) * 7; if (top(e) < me.y - 3) { nx = me.x; me.vx = 0; } me.x = nx;
      const py = me.y; me.y += me.vy * dt; let g = Math.min(top(me.x - 6), top(me.x + 6)); if (me.vy >= 0) for (const [a, b, w] of L.P) if (me.x > a - 5 && me.x < a + w + 5 && py <= b + 1 && me.y >= b) g = Math.min(g, b);
      if (me.vy >= 0 && me.y >= g && py <= g + 14) { if (me.vy > 260) A.tone(110, .05, { g: .05 }); me.y = g; me.vy = 0; me.air = 0; coy = .1; }
      if (me.y > GH + 50) return hurt(true);
      for (const k of L.K) if (Math.abs(me.x - (k + .5) * T) < 13 && me.y > top(k * T + 1) - 8) hurt();
      for (const f of foes) { if (f.dead) continue; f.x += f.d * 42 * dt; if (f.x < f.a) f.d = 1; if (f.x > f.b) f.d = -1; if (Math.abs(f.x - me.x) < 17 && me.y > f.y - 26 && me.y - 26 < f.y) { if (ice || me.vy > 40 && me.y < f.y - 6) { f.dead = 1; me.vy = -260; me.air = 1; puff(f.x, f.y - 12, '#7fe0ff', 12); io.rumble(.5); A.tone(300, .12, { type: 'square', g: .06 }); if (foes.every(q => q.dead)) io.trophy('guard'); } else hurt(); } }
      L.S.forEach((s, i) => { if (!got.has(i) && Math.hypot(s[0] - me.x, s[1] - me.y + 13) < 19) { got.add(i); puff(...s, '#ffe08a', 6); A.tone(660 + got.size * 22, .14, { type: 'triangle', g: .08 }); if (got.size === L.S.length) io.trophy('shard'); } });
      L.C.forEach((c, i) => { if (i > cp && me.x > c * T) { cp = i; hp = Math.min(3, hp + 1); io.say('到達石碑，回復一點體力'); A.tone(784, .3, { type: 'triangle', g: .08 }); } });
      if (!done && me.x > L.end) { done = .001; const b = io.load('ruins'), v = { time: +time.toFixed(2), n: got.size }; if (!b || v.n > b.n || v.n === b.n && v.time < b.time) io.save('ruins', v); io.trophy('ruins'); if (!hurtN) io.trophy('clean'); [523, 659, 784, 1046].forEach((f, i) => A.tone(f, .4, { type: 'triangle', g: .08, at: i * .12 })); }
      tail.unshift([me.x - me.face * 5, me.y - 20]); tail.length = Math.min(tail.length, 9);
    },
    draw(g) {
      cam += (clamp(me.x - 190 + me.face * 30, 0, L.W - GW) - cam) * .14; const X = x => x - cam; g.fillStyle = vgrad(g, 0, GH, '#27396e', '#8b5f96', '#f0916c', '#ffd9a0'); g.fillRect(0, 0, GW, GH); circ(g, 350 - cam * .02, 118, 34, '#fff0c4'); circ(g, 350 - cam * .02, 118, 48, 'rgba(255,240,196,.18)');
      for (let l = 0; l < 3; l++) { const s = [.08, .2, .38][l], w = [120, 96, 150][l]; g.fillStyle = ['#8d6a9c', '#5f4b86', '#3d3569'][l]; for (let i = Math.floor(cam * s / w) - 1; i < cam * s / w + 7; i++) { const r = Math.abs(Math.sin(i * 12.9 + l * 4)), x = i * w - cam * s, h = 40 + r * 60 - l * 8; if (l < 2) { g.beginPath(); g.moveTo(x - 60, GH); g.lineTo(x, 210 - h); g.lineTo(x + 22, 218 - h); g.lineTo(x + w * .8, GH); g.fill(); } else { g.fillRect(x, 200 - h, 15, h + 70); g.fillRect(x - 4, 196 - h, 23, 6); if (r > .4) { g.fillRect(x + 48, 200 - h, 15, h + 70); g.fillRect(x - 4, 190 - h, 72, 7); } } } }
      g.fillStyle = 'rgba(255,235,215,.16)'; for (let i = 0; i < 6; i++) { const x = ((i * 137 - cam * .5) % 640 + 640) % 640 - 90; g.beginPath(); g.ellipse(x, 232 + i % 3 * 12, 90, 16, 0, 0, 7); g.fill(); }
      const a = Math.max(0, cam / T | 0); for (let i = a; i < Math.min(L.H.length, a + 22); i++) { const h = L.H[i]; if (!h) continue; const x = X(i * T), y = GH - h * T; box(g, x, y, T + .6, h * T, '#2a2348'); box(g, x, y, T + .6, 5, '#7fc09a'); box(g, x, y + 5, T + .6, 3, '#4f8a7a'); g.fillStyle = 'rgba(255,255,255,.05)'; for (let k = 0; k < h; k++) if ((i * 3 + k * 5) % 4 < 2) g.fillRect(x + 3, y + 13 + k * T, 16, 12); }
      for (const [x, y, w] of L.P) { if (X(x) > GW || X(x + w) < 0) continue; box(g, X(x), y, w, 9, '#4a3f74'); box(g, X(x), y, w, 4, '#ffd9a0'); poly(g, [[X(x) + 6, y + 9], [X(x + w) - 6, y + 9], [X(x + w / 2), y + 24]], '#372e5c'); }
      for (const k of L.K) for (let i = 0; i < 3; i++) poly(g, [[X(k * T) + i * 8, top(k * T + 1)], [X(k * T) + i * 8 + 4, top(k * T + 1) - 11], [X(k * T) + i * 8 + 8, top(k * T + 1)]], '#ffb0a0');
      L.C.forEach((c, i) => { if (!i) return; const x = X(c * T), y = top(c * T); box(g, x - 5, y - 34, 10, 34, '#5d5290'); circ(g, x, y - 40, 5, cp >= i ? '#7fffd0' : '#77709c'); }); { const x = X(L.end + 30), y = top(L.end); ring(g, x, y - 34, 28 + Math.sin(time * 3) * 2, '#bff6ff', 4); circ(g, x, y - 34, 24, 'rgba(160,235,255,.4)'); }
      L.S.forEach((s, i) => { if (got.has(i)) return; const x = X(s[0]), y = s[1] + Math.sin(time * 3 + i) * 2; if (x < -9 || x > GW + 9) return; poly(g, [[x, y - 8], [x + 5, y], [x, y + 8], [x - 5, y]], '#ffe08a'); poly(g, [[x, y - 8], [x + 5, y], [x, y]], '#fffbe0'); });
      for (const f of foes) { if (f.dead) continue; const x = X(f.x), y = f.y - 13 + Math.sin(time * 6) * 1.5; circ(g, x, y, 11, '#33406e'); ring(g, x, y, 11, '#7fe0ff'); circ(g, x + f.d * 4, y - 1, 3.4, '#ff6a5a'); }
      if (!lost && (me.inv <= 0 || me.inv * 12 % 2 < 1)) {
        const x = X(me.x), y = me.y, d = me.face, s = Math.abs(me.vx) > 20 && !me.air ? Math.sin(time * 18) * 5 : me.air ? 4 : 0; g.strokeStyle = '#ff5a4a'; g.lineWidth = 4; g.lineCap = 'round'; g.beginPath(); tail.forEach(([a, b], i) => g.lineTo(X(a) - d * i * 1.2, b + Math.sin(time * 14 + i) * i * .35)); g.stroke();
        box(g, x - 4 + s, y - 7, 3.4, 7, '#1c1836'); box(g, x + 1 - s, y - 7, 3.4, 7, '#1c1836'); poly(g, [[x - 7, y - 5], [x - 4, y - 20], [x + 4, y - 20], [x + 7, y - 5]], '#e9e2f2'); circ(g, x + d, y - 23, 5.6, '#2a2348'); box(g, x + (d > 0 ? 1 : -5), y - 25, 5, 2.4, '#8ff0ff'); if (me.dash > 0) for (let i = 1; i < 4; i++) { g.globalAlpha = .28 - i * .07; box(g, x - d * i * 11 - 6, y - 24, 12, 22, '#fff'); g.globalAlpha = 1; }
      }
      for (const b of bits) { g.globalAlpha = clamp(b.t * 2, 0, 1); circ(g, X(b.x), b.y, 2, b.c); } g.globalAlpha = 1;
      for (let i = 0; i < 3; i++) poly(g, [[18 + i * 17, 10], [24 + i * 17, 17], [18 + i * 17, 25], [12 + i * 17, 17]], i < hp ? '#ff7a6a' : 'rgba(0,0,0,.35)'); txt(g, `碎片 ${got.size} / ${L.S.length}`, 240, 18, { align: 'center', size: 13 }); txt(g, clock(time), 468, 18, { align: 'right', size: 14 }); if (time < 6 && !done) txt(g, '← → 移動　✕ 跳，可跳兩次　□ 衝刺', 240, 48, { align: 'center', size: 13 });
    },
    result: () => done ? ['抵達遺跡深處', `${clock(time)}　碎片 ${got.size} / ${L.S.length}`] : ['體力耗盡', `碎片 ${got.size} / ${L.S.length}`],
  };
}

// ---------- 鋼雨 ----------
export function steel(io) {
  const me = { x: 240, y: 140, a: 0, hp: 5, inv: 0 }, foes = [], shots = [], bits = [], items = [], WAVES = 8; let wave = 0, score = 0, cool = 0, bomb = 3, end = 0, win = false, t = 0, rest = 1.2, flash = 0, power = 0, seed = 7; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  const boom = (x, y, c, n = 10) => { for (let i = 0; i < n; i++) { const a = rnd() * 6.3, v = 40 + rnd() * 130; bits.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, t: .3 + rnd() * .4, c }); } };
  const KIND = { run: { hp: 1, v: 62, r: 8, c: '#ff8a5a', s: 10 }, gun: { hp: 2, v: 34, r: 9, c: '#c08aff', s: 25 }, tank: { hp: 7, v: 24, r: 15, c: '#ffd25a', s: 60 } };
  const add = k => { const s = rnd() * 4 | 0, p = rnd(); foes.push({ k, ...KIND[k], x: s < 2 ? s * (GW + 20) - 10 : p * GW, y: s < 2 ? 30 + p * 230 : s === 2 ? 22 : GH + 10, w: 1 + rnd() * 2, a: 0 }); };
  const next = () => { wave++; for (let i = 0; i < 4 + wave * 1.4; i++) add('run'); for (let i = 0; i < wave >> 1; i++) add('gun'); for (let i = 0; i < wave - 1 >> 2; i++) add('tank'); if (wave > 1) me.hp = Math.min(5, me.hp + (wave % 3 === 0)); io.say(`第 ${wave} 波`); A.tone(330, .2, { type: 'square', g: .05 }); };
  const kill = f => { f.dead = 1; score += f.s * (wave || 1); boom(f.x, f.y, f.c, f.r); A.tone(160 + rnd() * 60, .14, { type: 'sawtooth', g: .06 }); if (rnd() < .09) items.push({ x: f.x, y: f.y, k: rnd() < .5 ? 'hp' : 'pw', t: 9 }); };
  const finish = () => { end = .001; const b = io.load('steel'); if (!b || score > b.score) io.save('steel', { score, wave }); if (win) { io.trophy('steel'); if (me.hp === 5) io.trophy('full'); } };
  const hit = () => { if (me.inv > 0 || end) return; me.hp--; me.inv = 1.4; io.rumble(1); flash = .2; A.tone(90, .3, { type: 'sawtooth', g: .12 }); if (me.hp <= 0) { boom(me.x, me.y, '#9fe8ff', 30); finish(); } };
  return {
    id: 'steel', me, foes, music: 3, get over() { return end > 2; }, get won() { return win; }, get score() { return score; }, get wave() { return wave; }, light: () => [[255, 0, 0], [255, 40, 0], [255, 130, 0], [200, 220, 0], [60, 230, 40], [20, 230, 110]][Math.max(0, me.hp)],
    step(dt, pad) {
      t += dt; flash -= dt; me.inv -= dt; cool -= dt; power -= dt; if (end) end += dt; const l = Math.hypot(pad.x, pad.y);
      if (!end) { const m = Math.max(1, l); me.x = clamp(me.x + pad.x / m * 128 * dt, 12, GW - 12); me.y = clamp(me.y + pad.y / m * 128 * dt, 38, GH - 12); }
      const r = pad.rx, aim = Math.hypot(r.x, r.y) > .25, fire = aim || pad.on('r2'); if (aim) me.a = Math.atan2(r.y, r.x); else if (fire) { const f = foes.reduce((b, q) => { const d = Math.hypot(q.x - me.x, q.y - me.y); return d < b[0] ? [d, q] : b; }, [9e9])[1]; if (f) me.a = Math.atan2(f.y - me.y, f.x - me.x); } else if (l > .2) me.a = Math.atan2(pad.y, pad.x);
      if (fire && cool < 0 && !end) { cool = power > 0 ? .07 : .115; for (const d of power > 0 ? [-.12, 0, .12] : [0]) shots.push({ x: me.x + Math.cos(me.a) * 14, y: me.y + Math.sin(me.a) * 14, vx: Math.cos(me.a + d) * 390, vy: Math.sin(me.a + d) * 390, me: 1 }); A.tone(760, .035, { type: 'square', g: .02 }); }
      if ((pad.hit('r1') || pad.hit('crs')) && bomb && !end) { bomb--; flash = .3; io.rumble(1); foes.forEach(f => { f.hp -= 6; if (f.hp <= 0) kill(f); }); for (const s of shots) if (!s.me) s.dead = 1; A.tone(60, .6, { type: 'sawtooth', g: .14 }); }
      if (!foes.length && !end) { rest -= dt; if (rest < 0) { rest = 1.4; if (wave >= WAVES) { win = true; score += me.hp * 200; finish(); } else next(); } }
      for (const f of foes) {
        const a = Math.atan2(me.y - f.y, me.x - f.x), d = Math.hypot(me.x - f.x, me.y - f.y), v = f.k === 'gun' && d < 130 ? -.5 : 1; f.a = a; f.x += Math.cos(a) * f.v * v * (1 + wave * .03) * dt; f.y += Math.sin(a) * f.v * v * (1 + wave * .03) * dt;
        for (const q of foes) if (q !== f) { const e = Math.hypot(q.x - f.x, q.y - f.y); if (e < f.r + q.r && e > .1) { f.x += (f.x - q.x) / e * 20 * dt; f.y += (f.y - q.y) / e * 20 * dt; } }
        if (f.k !== 'run') { f.w -= dt; if (f.w < 0 && !end) { f.w = 2.2; for (const o of f.k === 'tank' ? [-.3, 0, .3] : [0]) shots.push({ x: f.x, y: f.y, vx: Math.cos(a + o) * 115, vy: Math.sin(a + o) * 115 }); } } if (d < f.r + 8 && !f.dead) hit(); f.hurt = (f.hurt || 0) - dt;
      }
      for (const s of shots) { s.x += s.vx * dt; s.y += s.vy * dt; if (s.x < -9 || s.x > GW + 9 || s.y < 20 || s.y > GH + 9) s.dead = 1; else if (s.me) { for (const f of foes) if (!f.dead && !s.dead && Math.hypot(f.x - s.x, f.y - s.y) < f.r + 4) { s.dead = 1; f.hp--; f.hurt = .08; if (f.hp <= 0) kill(f); } } else if (Math.hypot(me.x - s.x, me.y - s.y) < 9) { s.dead = 1; hit(); } }
      for (const i of items) { i.t -= dt; if (Math.hypot(i.x - me.x, i.y - me.y) < 18) { i.t = 0; i.k === 'hp' ? me.hp = Math.min(5, me.hp + 1) : power = 7; A.tone(880, .15, { type: 'triangle', g: .08 }); } } for (const b of bits) { b.x += b.vx * dt; b.y += b.vy * dt; b.t -= dt; }
      for (const [L, f] of [[foes, q => q.dead], [shots, q => q.dead], [bits, q => q.t < 0], [items, q => q.t <= 0]]) for (let i = L.length; i--;) if (f(L[i])) L.splice(i, 1);
    },
    draw(g) {
      box(g, 0, 0, GW, GH, '#10161c'); g.strokeStyle = 'rgba(90,140,160,.16)'; g.lineWidth = 1; g.beginPath(); for (let x = 0; x <= GW; x += 30) { g.moveTo(x + .5, 26); g.lineTo(x + .5, GH); } for (let y = 26; y < GH; y += 30) { g.moveTo(0, y + .5); g.lineTo(GW, y + .5); } g.stroke(); g.strokeStyle = 'rgba(150,200,220,.2)'; g.beginPath(); for (let i = 0; i < 46; i++) { const x = (i * 97 + t * 60) % 520 - 20, y = (i * 53 + t * 430) % 290; g.moveTo(x, y); g.lineTo(x + 1.6, y + 11); } g.stroke();
      for (const i of items) { box(g, i.x - 7, i.y - 7, 14, 14, i.k === 'hp' ? '#38d070' : '#4aa8ff'); txt(g, i.k === 'hp' ? '+' : '彈', i.x, i.y, { align: 'center', size: 10, bold: 1 }); }
      for (const f of foes) { g.save(); g.translate(f.x, f.y); g.rotate(f.a); const c = f.hurt > 0 ? '#fff' : f.c, r = f.r; if (f.k === 'run') poly(g, [[r + 2, 0], [-r, -r * .8], [-r * .5, 0], [-r, r * .8]], c); else if (f.k === 'gun') { poly(g, [[r, 0], [0, -r], [-r, 0], [0, r]], c); box(g, 2, -2, r + 4, 4, '#efe6ff'); } else { box(g, -r, -r, r * 2, 6, '#7a6a3a'); box(g, -r, r - 6, r * 2, 6, '#7a6a3a'); box(g, -r + 3, -r + 6, r * 2 - 6, r * 2 - 12, c); box(g, 0, -3, r + 9, 6, '#fff0b8'); } g.restore(); }
      for (const s of shots) { g.strokeStyle = s.me ? '#aef4ff' : '#ff6a8a'; g.lineWidth = s.me ? 2.4 : 5; g.lineCap = 'round'; const k = s.me ? .022 : .001; g.beginPath(); g.moveTo(s.x, s.y); g.lineTo(s.x - s.vx * k, s.y - s.vy * k); g.stroke(); }
      if (me.hp > 0 && (me.inv <= 0 || me.inv * 12 % 2 < 1)) { g.save(); g.translate(me.x, me.y); circ(g, 0, 0, 17, 'rgba(120,220,255,.12)'); g.rotate(me.a); poly(g, [[12, 0], [-8, -9], [-4, 0], [-8, 9]], '#dff6ff'); box(g, 2, -1.6, 14, 3.2, '#4ac8f0'); g.restore(); }
      for (const b of bits) { g.globalAlpha = clamp(b.t * 3, 0, 1); box(g, b.x - 1.5, b.y - 1.5, 3, 3, b.c); } g.globalAlpha = 1; if (flash > 0) { g.fillStyle = `rgba(255,240,220,${flash})`; g.fillRect(0, 0, GW, GH); }
      box(g, 0, 0, GW, 26, '#0a0e12'); for (let i = 0; i < 5; i++) box(g, 12 + i * 15, 8, 12, 10, i < me.hp ? '#3ae08a' : '#26323a'); txt(g, '炸彈 ' + bomb, 104, 13, { size: 12 }); txt(g, `第 ${Math.max(1, wave)} / ${WAVES} 波`, 240, 13, { size: 12, align: 'center' }); txt(g, String(score), 468, 13, { size: 14, align: 'right', bold: 1 }); if (t < 6) txt(g, '左搖桿移動　右搖桿瞄準射擊　R2 自動瞄準　R1 炸彈', 240, 250, { align: 'center', size: 12 });
    },
    result: () => [win ? '撐過全部攻勢' : '機體損毀', `${score} 分　第 ${wave} 波`],
  };
}

// ---------- 四鍵節拍 ----------
export const LANES = [['sqr', '#f08ad0', 'left'], ['crs', '#7aa8ff', 'down'], ['cir', '#ff6a5a', 'right'], ['tri', '#3ae0a8', 'up']];
export const sym = (g, id, x, y, r, c, w = 1.6) => { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); if (id === 'sqr') g.rect(x - r * .82, y - r * .82, r * 1.64, r * 1.64); else if (id === 'cir') g.arc(x, y, r * .92, 0, 7); else if (id === 'tri') { g.moveTo(x, y - r); g.lineTo(x + r, y + r * .72); g.lineTo(x - r, y + r * .72); g.closePath(); } else { g.moveTo(x - r * .8, y - r * .8); g.lineTo(x + r * .8, y + r * .8); g.moveTo(x + r * .8, y - r * .8); g.lineTo(x - r * .8, y + r * .8); } g.stroke(); };
export function beat(io) {
  const tune = A.TUNES[0], ms = tune.ms / 1000 * 1.25, notes = [], glow = [0, 0, 0, 0], n = [0, 0, 0]; let prev = -9, ln = 0, last = 0, t = -2.4, st = 0, combo = 0, best = 0, score = 0, judge = '', jt = 0, jc = '#fff', end = 0;
  for (let i = 0; i < 192; i++) { const p = tune.notes[i % tune.notes.length], gap = i < 64 ? 3 : 2; if (p == null || i - prev < gap && !(i > 128 && i % 8 === 7)) continue; ln = (ln + (p > last ? 1 : p < last ? 3 : 2)) % 4; last = p; prev = i; notes.push({ t: i * ms, l: ln, s: 0 }); }
  const len = notes[notes.length - 1].t + 1.6, say = (s, c) => { judge = s; jc = c; jt = .6; };
  const press = l => { glow[l] = 1; const q = notes.find(k => !k.s && k.l === l && Math.abs(k.t - t) < .15); if (!q) return; const ok = Math.abs(q.t - t) < .065; q.s = 1; n[ok ? 0 : 1]++; combo++; best = Math.max(best, combo); score += (ok ? 100 : 60) + Math.min(50, combo); say(ok ? '完美' : '不錯', ok ? '#ffe27a' : '#9fe8b8'); io.rumble(.15); };
  return {
    id: 'beat', notes, music: -1, get time() { return t; }, get over() { return end > 1; }, get won() { return end > 0; }, get score() { return score; }, press,
    light: () => { const l = glow.indexOf(Math.max(...glow)); return glow[l] > .1 ? [[255, 60, 190], [50, 110, 255], [255, 50, 30], [20, 230, 140]][l] : [90, 40, 160]; },
    step(dt, pad) {
      t += dt; jt -= dt; for (let i = 0; i < 4; i++) { glow[i] = Math.max(0, glow[i] - dt * 4); if (pad.hit(LANES[i][0]) || pad.hit(LANES[i][2])) press(i); } if (end) { end += dt; return; }
      while (st * ms <= t && st < 192) { const p = tune.notes[st % tune.notes.length], f = s => tune.root * 2 ** (s / 12); if (p != null) A.tone(f(p), ms * 1.6, { type: 'triangle', g: .09 }); if (st % 8 === 0) A.tone(f([0, -5, -3, -7][(st >> 3) % 4] - 12), ms * 6, { type: 'triangle', g: .08 }); if (st % 4 === 0) A.tone(70, .09, { g: .16 }); if (st % 4 === 2) A.tone(3200, .03, { type: 'square', g: .012 }); st++; }
      for (const q of notes) if (!q.s && t - q.t > .15) { q.s = 2; n[2]++; combo = 0; say('漏掉', '#ff8a8a'); }
      if (t > len) { end = .001; const b = io.load('beat'); if (!b || score > b.score) io.save('beat', { score, combo: best }); io.trophy('beat'); if (!n[2]) io.trophy('combo'); }
    },
    draw(g) {
      g.fillStyle = vgrad(g, 0, GH, '#140a2a', '#3a1658', '#8a2a6a'); g.fillRect(0, 0, GW, GH); const p = 1 - Math.max(0, t) / ms / 4 % 1; for (let i = 0; i < 6; i++) ring(g, 240, 70, 30 + i * 46 + p * 16, `rgba(255,180,255,${.13 - i * .015 + p * .05})`, 2);
      const X = (l, y) => 240 + (l - 1.5) * (24 + (y - 40) * .22), Y = 222; poly(g, [[X(-.5, 30), 30], [X(3.5, 30), 30], [X(3.5, GH), GH], [X(-.5, GH), GH]], 'rgba(8,4,20,.55)');
      for (let i = 0; i < 4; i++) { if (glow[i]) { g.globalAlpha = glow[i] * .35; poly(g, [[X(i - .5, 30), 30], [X(i + .5, 30), 30], [X(i + .5, Y), Y], [X(i - .5, Y), Y]], LANES[i][1]); g.globalAlpha = 1; } g.strokeStyle = 'rgba(255,255,255,.13)'; g.lineWidth = 1; g.beginPath(); g.moveTo(X(i - .5, 30), 30); g.lineTo(X(i - .5, GH), GH); g.stroke(); circ(g, X(i, Y), Y, 17, 'rgba(0,0,0,.45)'); ring(g, X(i, Y), Y, 17 + glow[i] * 4, LANES[i][1], 2); sym(g, LANES[i][0], X(i, Y), Y, 7.5, 'rgba(255,255,255,.6)'); }
      for (const q of notes) { if (q.s === 1 || q.t - t > 1.7 || q.t - t < -.3) continue; const k = 1 - (q.t - t) / 1.7, y = 30 + (Y - 30) * k ** 1.5, r = 6 + 10 * Math.min(1.1, k); circ(g, X(q.l, y), y, r, q.s ? '#555' : LANES[q.l][1]); sym(g, LANES[q.l][0], X(q.l, y), y, r * .5, '#fff', 1.8); }
      txt(g, String(score), 468, 18, { size: 18, align: 'right', bold: 1 }); txt(g, tune.name, 14, 18, { size: 13 }); box(g, 14, 32, 90, 3, 'rgba(255,255,255,.2)'); box(g, 14, 32, 90 * clamp(t / len, 0, 1), 3, '#ff9ae0'); if (combo > 2) { txt(g, String(combo), 400, 120, { size: 30, align: 'center', bold: 1 }); txt(g, '連擊', 400, 145, { size: 12, align: 'center' }); } if (jt > 0) txt(g, judge, 80, 130, { size: 24, align: 'center', bold: 1, color: jc }); if (t < 0) txt(g, '音符落到圓圈時，按對應的鍵', 240, 120, { size: 14, align: 'center' });
    },
    result: () => [n[2] ? '演奏結束' : '全連擊！', `${score} 分　最高 ${best} 連擊　完美 ${n[0]}、不錯 ${n[1]}、漏掉 ${n[2]}`],
  };
}

export const art = (g, id, x, y, s) => { // 選單方塊圖，以 100 x 100 為單位
  g.save(); g.beginPath(); g.rect(x, y, s, s); g.clip(); g.translate(x, y); g.scale(s / 100, s / 100);
  if (id === 'ruins') { g.fillStyle = vgrad(g, 0, 100, '#2c4078', '#c06f86', '#ffd9a0'); g.fillRect(0, 0, 100, 100); circ(g, 66, 40, 15, '#fff0c4'); g.fillStyle = '#4a3f74'; g.fillRect(12, 34, 11, 66); g.fillRect(36, 34, 11, 66); g.fillRect(8, 27, 43, 8); g.fillStyle = '#2a2348'; g.fillRect(0, 82, 100, 18); g.strokeStyle = '#ff5a4a'; g.lineWidth = 4; g.beginPath(); g.moveTo(74, 64); g.quadraticCurveTo(62, 58, 52, 66); g.stroke(); poly(g, [[70, 82], [74, 62], [82, 62], [87, 82]], '#f3edf8'); circ(g, 79, 57, 6, '#2a2348'); }
  else if (id === 'steel') { box(g, 0, 0, 100, 100, '#13202a'); g.strokeStyle = 'rgba(160,220,240,.4)'; g.lineWidth = 1.4; g.beginPath(); for (let i = 0; i < 16; i++) { g.moveTo(i * 29 % 100, i * 41 % 90); g.lineTo(i * 29 % 100 + 2, i * 41 % 90 + 14); } g.stroke(); poly(g, [[64, 30], [22, 40], [38, 52], [34, 76]], '#dff6ff'); g.strokeStyle = '#6fe8ff'; g.lineWidth = 4; g.beginPath(); g.moveTo(66, 28); g.lineTo(96, 2); g.stroke(); poly(g, [[78, 78], [92, 64], [90, 84]], '#ff8a5a'); poly(g, [[58, 92], [72, 80], [70, 98]], '#ff8a5a'); }
  else if (id === 'beat') { g.fillStyle = vgrad(g, 0, 100, '#2a1050', '#b0307a'); g.fillRect(0, 0, 100, 100); LANES.forEach(([k, c], i) => { const y = 34 + [18, 34, 6, 22][i]; circ(g, 20 + i * 20, y, 9, c); sym(g, k, 20 + i * 20, y, 4.6, '#fff', 1.8); }); }
  else {
    box(g, 0, 0, 100, 100, { caps: '#3a7ac0', trophy: '#b08a2a', test: '#5a5f78', help: '#2f8a78' }[id] || '#444'); g.strokeStyle = '#fff'; g.lineWidth = 4; g.lineJoin = 'round'; g.beginPath();
    if (id === 'caps') { g.rect(24, 30, 52, 38); g.moveTo(24, 62); g.lineTo(42, 46); g.lineTo(54, 58); g.lineTo(62, 50); g.lineTo(76, 62); } else if (id === 'trophy') { g.moveTo(34, 26); g.lineTo(66, 26); g.lineTo(62, 50); g.lineTo(50, 58); g.lineTo(38, 50); g.closePath(); g.moveTo(50, 58); g.lineTo(50, 70); g.moveTo(36, 72); g.lineTo(64, 72); } else if (id === 'test') { g.roundRect(22, 34, 56, 28, 14); g.moveTo(36, 42); g.lineTo(36, 54); g.moveTo(30, 48); g.lineTo(42, 48); g.moveTo(66, 48); g.arc(63, 48, 3, 0, 7); } else { g.arc(50, 48, 22, 0, 7); g.moveTo(50, 46); g.lineTo(50, 60); g.moveTo(50, 36); g.lineTo(50, 38); } g.stroke();
  }
  g.restore();
};
export const GAMES = [
  { id: 'ruins', name: '雲上遺跡', kind: '光碟', make: ruins, a: '#2c4078', b: '#f0916c', tr: [['ruins', '深處的風', '抵達終點'], ['shard', '一片不漏', '收集全部碎片'], ['guard', '守衛退場', '擊倒全部守衛'], ['clean', '毫髮無傷', '不受傷抵達終點']] },
  { id: 'steel', name: '鋼雨', kind: '光碟', make: steel, a: '#13202a', b: '#4a90a8', tr: [['steel', '雨停了', '撐過 8 波'], ['full', '滴水不沾', '滿體力過關']] },
  { id: 'beat', name: '四鍵節拍', kind: '下載版', make: beat, a: '#2a1050', b: '#b0307a', tr: [['beat', '第一首歌', '完成演奏'], ['combo', '全連擊', '一個音都沒漏']] },
];
