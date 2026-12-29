// 兩張原創遊戲光碟：霧港飛車（競速）與星塵航線（射擊）。畫面邏輯解析度 400 x 300
import * as A from './audio.js';
export const GW = 400, GH = 300, FONT = '"Avenir Next","PingFang TC","Noto Sans TC","Microsoft JhengHei",sans-serif';
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export function txt(g, s, x, y, { size = 14, align = 'left', color = '#fff', bold, max } = {}) { g.font = `${bold ? 700 : 500} ${size}px ${FONT}`; g.textAlign = align; g.textBaseline = 'middle'; g.fillStyle = 'rgba(0,0,0,.45)'; g.fillText(s, x + 1, y + 1, max); g.fillStyle = color; g.fillText(s, x, y, max); }
export const box = (g, x, y, w, h, f) => { g.fillStyle = f; g.fillRect(x, y, w, h); }, poly = (g, p, f) => { g.fillStyle = f; g.beginPath(); for (const q of p) g.lineTo(q[0], q[1]); g.fill(); };
export const vgrad = (g, y0, y1, ...c) => { const q = g.createLinearGradient(0, y0, 0, y1); c.forEach((k, i) => q.addColorStop(i / (c.length - 1), k)); return q; };
export const clock = s => `${s / 60 | 0}:${(s % 60).toFixed(2).padStart(5, '0')}`;

// ---------- 霧港飛車 ----------
const SEG = 200, ROAD = 1900, TOP = 12600, CAM = 950, DEPTH = .92, FAR = 130;
const ease = t => (1 - Math.cos(t * Math.PI)) / 2;
const TRACK = (() => {
  const s = []; let y = 0; const add = (n, c, h) => { const y0 = y; for (let i = 0; i < n; i++) { const t = i / n, k = t < .25 ? ease(t * 4) : t > .75 ? ease((1 - t) * 4) : 1; s.push({ c: c * k, y: y0 + h * ease(t) }); } y = y0 + h; };
  for (const q of [[80, 0, 0], [120, 3, 900], [90, -2, 0], [110, -4.6, -900], [70, 0, 1300], [90, 5, 0], [80, 0, -1300], [130, -3, 700], [100, 4, 600], [60, 0, 0], [150, -5, -1300], [110, 2.4, 0], [90, 0, 800], [100, -3.4, -800], [70, 0, 0]]) add(...q);
  s.forEach((q, i) => { q.i = i; q.k = (i / 4 | 0) % 2; q.s = i % 9 === 0 ? 'lamp' : i % 31 === 5 ? 'sign' : i % 17 === 8 ? 'box' : i % 23 === 3 ? 'pine' : ''; }); return s;
})(), LEN = TRACK.length * SEG;
const at = z => TRACK[(z / SEG | 0) % TRACK.length];
function car(g, x, y, w, col, lean = 0, brake) {
  const h = w * .52, r = (a, b, c, d, f) => box(g, x + a * w, y - b * h, c * w, d * h, f); g.fillStyle = 'rgba(0,0,0,.45)'; g.beginPath(); g.ellipse(x, y, w * .56, h * .13, 0, 0, 7); g.fill();
  r(-.47, .3, .17, .3, '#0b0b0f'); r(.3, .3, .17, .3, '#0b0b0f'); const L = lean * w * .05;
  poly(g, [[x - w * .5, y - h * .16], [x - w * .5, y - h * .5], [x - w * .42 + L, y - h * .62], [x + w * .42 + L, y - h * .62], [x + w * .5, y - h * .5], [x + w * .5, y - h * .16]], col); poly(g, [[x - w * .36 + L, y - h * .6], [x - w * .25 + L * 2, y - h], [x + w * .25 + L * 2, y - h], [x + w * .36 + L, y - h * .6]], col); poly(g, [[x - w * .29 + L, y - h * .63], [x - w * .21 + L * 2, y - h * .92], [x + w * .21 + L * 2, y - h * .92], [x + w * .29 + L, y - h * .63]], '#1b2a3c');
  const b = brake ? '#ff5a4a' : '#b3221c'; r(-.45, .48, .16, .13, b); r(.29, .48, .16, .13, b); r(-.13, .4, .26, .15, '#e8e4d2'); r(-.5, .2, 1, .07, 'rgba(0,0,0,.35)');
}
export function race(io) {
  const LAPS = 3, me = { z: 0, x: 0, v: 0, lap: 0 }, COL = ['#e0a020', '#3f8fd0', '#58b070', '#c05a9a', '#d8d8dc'];
  const foes = COL.map((c, i) => ({ c, z: (i + 1) * 900, x: i % 2 ? .45 : -.45, v: TOP * (.80 + i * .026), lap: 0, name: ['阿澤', '小滿', '白鷺', '電氣', '老船長'][i] })); let T = -3.2, best = io.load('race'), done = 0, beep = 4, eng = 0, sky = 0, bump = 0, lapT = 0, fast = null, note = '', noteT = 0;
  const total = c => c.lap * LEN + c.z, rank = () => 1 + foes.filter(f => (f.fin || 0) || total(f) > total(me)).length;
  const say = s => { note = s; noteT = 1.8; };
  return {
    id: 'race', get over() { return done > 2.5; }, music: 3,
    step(dt, pad) {
      T += dt; if (T < 0) { const n = Math.ceil(-T); if (n < beep && n <= 3) { beep = n; A.tone(440, .16, { type: 'square', g: .05 }); } return; } if (beep) { beep = 0; A.tone(880, .5, { type: 'square', g: .06 }); io.rumble(.6); }
      const s = at(me.z), gas = done ? 0 : Math.max(pad.on('crs') || pad.on('r2') ? 1 : 0, -pad.rx.y > .2 ? -pad.rx.y : 0), brk = done ? .5 : pad.on('sqr') || pad.on('l2') ? 1 : 0, drift = pad.on('cir') && Math.abs(pad.x) > .2, off = Math.abs(me.x) > 1.02;
      me.brk = brk; me.steer = done ? 0 : pad.x; me.v += (gas * (1 - me.v / TOP) * 1.9 * 5200 - brk * 11000 - (gas ? 0 : 2300) - (off && me.v > 4200 ? 11000 : 0) - (drift ? 1900 : 0)) * dt; me.v = clamp(me.v, 0, TOP);
      const q = me.v / TOP; me.x = clamp(me.x + me.steer * dt * 2.15 * q * (drift ? 1.5 : 1) - s.c * q * q * dt * (drift ? .28 : .41), -2.3, 2.3); sky += s.c * q * dt * 9; if (off && q > .1) { io.rumble(.35); bump = Math.random() * 3 * q; } else bump *= .8;
      me.z += me.v * dt; if (me.z >= LEN) { me.z -= LEN; me.lap++; const l = T - lapT; lapT = T; if (!fast || l < fast) fast = l; if (me.lap >= LAPS && !done) { done = .001; me.place = rank(); me.time = T; const nb = !best || T < best.time; if (nb) io.save('race', { time: +T.toFixed(2), place: me.place }); say(nb ? '新紀錄！' : '抵達終點'); A.tone(660, .2, { type: 'square', g: .06 }); A.tone(990, .5, { type: 'square', g: .06, at: .2 }); } else if (!done) say(me.lap === LAPS - 1 ? '最後一圈' : `第 ${me.lap + 1} 圈`); }
      if (done) done += dt; noteT -= dt;
      for (const f of foes) { const c = at(f.z + 3000).c, ahead = total(f) - total(me); f.v += ((TOP * (.925 + COL.indexOf(f.c) * .016) - Math.abs(c) * 190 - clamp(ahead / 22000, -.6, 1) * 1500) - f.v) * dt * .8; if (f.v < 0) f.v = 0; f.z += f.v * dt; if (f.z >= LEN) { f.z -= LEN; f.lap++; if (f.lap >= LAPS && !done) f.fin = 1; } f.x += (Math.sin(f.z / 21000 + COL.indexOf(f.c) * 2) * .6 - f.x) * dt * .7; const d = total(f) - total(me); if (d > 0 && d < 420 && Math.abs(f.x - me.x) < .36 && me.v > f.v) { me.v = f.v * .82; io.rumble(1); A.tone(90, .15, { type: 'sawtooth', g: .12 }); } }
      eng -= dt; if (eng < 0 && !done) { eng = .085; const g = q * 4.99 % 1; A.tone(52 + g * 70 + q * 40, .1, { type: 'sawtooth', g: .022 }); }
    },
    draw(g) {
      box(g, 0, 0, GW, 170, vgrad(g, 0, 160, '#1c1f4a', '#6a3a78', '#ef7a5a', '#ffc27a')); g.fillStyle = '#ffe9b0'; g.beginPath(); g.arc(200 - sky * 2 % 700, 122, 26, 0, 7); g.fill();
      for (let L = 0; L < 2; L++) { g.fillStyle = L ? '#2b2350' : '#5b3a70'; for (let i = -1; i < 16; i++) { const w = 34, x = ((i * w - sky * (3 + L * 3)) % 544 + 544) % 544 - 40, h = 16 + (i * 7 + 20 + L * 5) % 11 * (L ? 4 : 5); g.fillRect(x, 150 - h, w - 6, h + 10); if (L) for (let k = 0; k < 4; k++) if ((i + k * 3) % 4) { g.fillStyle = 'rgba(255,214,140,.75)'; g.fillRect(x + 5 + k % 2 * 12, 150 - h + 6 + (k >> 1) * 9, 4, 3); g.fillStyle = '#2b2350'; } } }
      const base = me.z / SEG | 0, fr = me.z % SEG / SEG, s0 = TRACK[base % TRACK.length], s1 = TRACK[(base + 1) % TRACK.length], cy = CAM + s0.y + (s1.y - s0.y) * fr, V = []; let x = 0, dx = -s0.c * fr, clip = GH;
      const proj = (wx, wy, z) => { const k = DEPTH / Math.max(1, z); return [GW / 2 + k * wx * GW / 2, 138 - k * wy * GH / 2, k * GW / 2]; };
      for (let n = 0; n < FAR; n++) {
        const a = TRACK[(base + n) % TRACK.length], b = TRACK[(base + n + 1) % TRACK.length], z1 = (n - fr) * SEG + 700, z2 = z1 + SEG, off = me.x * ROAD, p = proj(x * 1 - off, a.y - cy, z1), q = proj(x + dx - off, b.y - cy, z2); V.push([p, a, clip, n]); x += dx; dx += a.c; if (q[1] >= clip) continue;
        const f = n / FAR, y1 = Math.min(clip, p[1]), y2 = q[1], mixd = f * f; box(g, 0, y2, GW, y1 - y2 + 1, a.k ? '#2c2745' : '#332c4e');
        const strip = (l1, l2, c) => poly(g, [[p[0] + p[2] * ROAD * l1, p[1]], [p[0] + p[2] * ROAD * l2, p[1]], [q[0] + q[2] * ROAD * l2, y2], [q[0] + q[2] * ROAD * l1, y2]], c); strip(-1.1, 1.1, a.k ? '#e8e2ea' : '#d8483e'); strip(-1, 1, a.i < 4 ? (a.i % 2 ? '#fff' : '#111') : a.k ? '#4a4660' : '#46425b'); if (a.k && a.i > 3) { strip(-.35, -.32, '#d9d3e0'); strip(.32, .35, '#d9d3e0'); }
        if (mixd > .04) { g.fillStyle = `rgba(226,140,120,${mixd * .8})`; g.fillRect(0, y2, GW, y1 - y2 + 1); } clip = y2;
      }
      for (let n = FAR - 1; n > 1; n--) {
        const [p, a, cl] = V[n], k = p[2] * 1900, sp = (sx, draw) => { g.save(); g.beginPath(); g.rect(0, 0, GW, cl + 1); g.clip(); draw(p[0] + p[2] * ROAD * sx, p[1]); g.restore(); };
        if (a.s && p[1] > 90) for (const d of a.s === 'lamp' ? [-1, 1] : [a.i % 2 ? 1 : -1]) sp(d * (a.s === 'lamp' ? 1.25 : 1.65), (X, Y) => {
          if (X < -200 || X > 600) return; if (a.s === 'lamp') { box(g, X - k * .012, Y - k * 1.5, k * .024, k * 1.5, '#17142b'); box(g, X - (d > 0 ? k * .3 : 0), Y - k * 1.52, k * .3, k * .03, '#17142b'); g.fillStyle = 'rgba(255,230,160,.95)'; g.fillRect(X - d * k * .3 - k * .05, Y - k * 1.5, k * .1, k * .03); }
          else if (a.s === 'sign') { box(g, X - k * .4, Y - k * 1.05, k * .8, k * .5, '#141128'); box(g, X - k * .37, Y - k * 1.02, k * .74, k * .44, ['#ff4f8b', '#33d6c8', '#ffb52e'][a.i % 3]); box(g, X - k * .02, Y - k * .55, k * .04, k * .55, '#141128'); if (k > 26) txt(g, ['港灣', '拉麵', '夜釣'][a.i % 3], X, Y - k * .8, { size: k * .28, align: 'center', bold: 1, color: '#141128' }); }
          else if (a.s === 'box') { box(g, X - k * .4, Y - k * .4, k * .8, k * .4, ['#a8452f', '#2f6f8a', '#7a7a3a'][a.i % 3]); for (let i = 1; i < 6; i++) box(g, X - k * .4 + i * k * .133, Y - k * .4, k * .012, k * .4, 'rgba(0,0,0,.35)'); }
          else { poly(g, [[X - k * .28, Y - k * .1], [X, Y - k * .95], [X + k * .28, Y - k * .1]], '#1d3340'); box(g, X - k * .03, Y - k * .12, k * .06, k * .12, '#17142b'); }
        });
        for (const f of foes) { const d = ((f.z / SEG | 0) - base + TRACK.length) % TRACK.length; if (d === n) sp(f.x, (X, Y) => car(g, X, Y, k * .5, f.c, 0)); }
      }
      const y = 268 + (Math.random() - .5) * bump * 2; car(g, 200 + me.steer * 7 || 200, y, 74, '#e23b34', me.steer || 0, me.brk); if (Math.abs(me.x) > 1.02 && me.v > 1500) for (let i = 0; i < 6; i++) { g.fillStyle = 'rgba(190,170,190,.4)'; g.beginPath(); g.arc(165 + i % 2 * 70 + Math.random() * 10, 268 + Math.random() * 8, 4 + Math.random() * 6, 0, 7); g.fill(); }
      txt(g, `${me.place || rank()}`, 20, 30, { size: 34, bold: 1, color: '#ffd76a' }); txt(g, '/ 6 名', 44, 38, { size: 13 }); txt(g, `第 ${Math.min(LAPS, me.lap + 1)} / ${LAPS} 圈`, 384, 24, { align: 'right', bold: 1 }); txt(g, clock(Math.max(0, me.time || T)), 384, 43, { align: 'right', size: 16 }); if (fast) txt(g, '單圈 ' + clock(fast), 384, 61, { align: 'right', size: 11, color: '#ffd76a' });
      const kmh = me.v / TOP * 248 | 0; box(g, 286, 252, 108, 44, 'rgba(12,10,28,.62)'); txt(g, kmh, 356, 272, { size: 30, align: 'right', bold: 1 }); txt(g, 'km/h', 388, 278, { size: 11, align: 'right' }); for (let i = 0; i < 20; i++) box(g, 296 + i * 4.6, 289, 3.4, 4, i / 20 < me.v / TOP ? i > 15 ? '#ff5a4a' : '#ffd76a' : 'rgba(255,255,255,.2)');
      if (T < 0) txt(g, Math.ceil(-T) > 3 ? '預備' : Math.ceil(-T), 200, 105, { size: 58, align: 'center', bold: 1 }); else if (T < .8) txt(g, '出發！', 200, 105, { size: 46, align: 'center', bold: 1, color: '#ffd76a' }); if (T < 0) box(g, 0, 176, GW, 24, 'rgba(12,10,28,.62)'); if (T < 0) txt(g, '✕ 油門　□ 煞車　○ 甩尾　十字鍵或左搖桿轉向', 200, 188, { size: 13, align: 'center', color: '#ffe9c0' }); if (noteT > 0 && !done) txt(g, note, 200, 80, { size: 24, align: 'center', bold: 1 });
    },
    result() { return [`第 ${me.place} 名　${clock(me.time)}`, note === '新紀錄！' ? '新紀錄！' + (io.card() ? '' : '（沒有記憶卡，無法儲存）') : best ? '最佳 ' + clock(best.time) : '']; },
    debug: { me, foes, get T() { return T; } },
  };
}

// ---------- 星塵航線 ----------
export function star(io) {
  const ship = { x: 0, y: 0, roll: 0, hp: 5, cool: 0, hurt: 0 }, foes = [], shots = [], bits = [], dust = Array.from({ length: 90 }, (_, i) => ({ x: (i * 97 % 200 - 100) * 5, y: (i * 61 % 160 - 80) * 5, z: i * 13 % 1100 + 40 })); let T = 0, score = 0, next = 1.2, chain = 0, end = 0, best = io.load('star'), nb = false, rec = false; const LIMIT = 90;
  const P = (x, y, z) => { const k = 300 / Math.max(20, z); return [200 + (x - ship.x * .55) * k, 150 + (y - ship.y * .55) * k, k]; };
  const boom = (o, n, c) => { for (let i = 0; i < n; i++) bits.push({ x: o.x, y: o.y, z: o.z, vx: (Math.random() - .5) * 160, vy: (Math.random() - .5) * 160, vz: (Math.random() - .5) * 160, t: .5 + Math.random() * .5, c }); A.tone(70 + Math.random() * 40, .22, { type: 'sawtooth', g: .09 }); };
  return {
    id: 'star', get over() { return end > 2.5; }, music: 1,
    step(dt, pad) {
      T += dt; if (end) { end += dt; } const alive = !end; if (alive && (T >= LIMIT || ship.hp <= 0)) { end = .001; nb = !best || score > best.score; if (nb && score) rec = true, io.save('star', { score }); }
      if (alive) { const tx = pad.aim ? pad.aim[0] : null; ship.x = clamp(ship.x + (tx == null ? pad.x * 190 : clamp((tx - ship.x) * 5, -190, 190)) * dt, -118, 118); ship.y = clamp(ship.y + (tx == null ? pad.y * 160 : clamp((pad.aim[1] - ship.y) * 5, -160, 160)) * dt, -78, 70); ship.roll += ((tx == null ? pad.x : clamp((tx - ship.x) / 40, -1, 1)) * .7 - ship.roll) * Math.min(1, dt * 7); }
      ship.cool -= dt; ship.hurt -= dt; if (alive && (pad.on('crs') || pad.on('r1') || pad.aim) && ship.cool <= 0) { ship.cool = .13; for (const d of [-9, 9]) shots.push({ x: ship.x + d, y: ship.y + 2, z: 130 }); A.tone(980, .05, { type: 'square', g: .025 }); }
      next -= dt; if (alive && next < 0) { next = Math.max(.32, 1.05 - T * .009); const k = Math.random() < Math.min(.6, .2 + T / 120) ? 'drone' : 'rock'; foes.push({ k, x: (Math.random() - .5) * 250, y: (Math.random() - .5) * 170, z: 1150, r: k === 'rock' ? 13 + Math.random() * 13 : 13, hp: k === 'rock' ? 3 : 2, a: Math.random() * 6, s: Math.random() * 6, v: 210 + T * 2 + Math.random() * 80 }); }
      for (const d of dust) { d.z -= 420 * dt; if (d.z < 30) d.z += 1100; } for (const s of shots) s.z += 1500 * dt;
      for (const f of foes) { f.z -= f.v * dt; f.a += dt * 1.4; if (f.k === 'drone') { f.x += Math.sin(T * 2 + f.s) * 60 * dt; f.y += Math.cos(T * 1.7 + f.s) * 45 * dt; } for (const s of shots) if (!s.dead && Math.abs(s.z - f.z) < 40 && Math.hypot(s.x - f.x, s.y - f.y) < f.r + 9) { s.dead = 1; f.hp--; f.hit = .1; if (f.hp <= 0 && !f.dead) { f.dead = 1; chain++; if (alive) score += (f.k === 'drone' ? 200 : 100) * Math.min(5, 1 + (chain / 5 | 0)); boom(f, 14, f.k === 'drone' ? '#7af0ff' : '#ffb46a'); } } if (alive && !f.dead && f.z < 140 && f.z > 70 && Math.hypot(ship.x - f.x, ship.y - f.y) < f.r + 13) { f.dead = 1; ship.hp--; ship.hurt = .5; chain = 0; io.rumble(1); boom(f, 18, '#ff6a5a'); } if (f.z < 40 && !f.dead) { f.dead = 1; chain = 0; } f.hit -= dt; }
      for (const b of bits) { b.t -= dt; b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt - 120 * dt; } const live = a => { let n = 0; for (const o of a) if (!o.dead && (o.t === undefined || o.t > 0) && o.z < 1300) a[n++] = o; a.length = n; }; live(foes); live(shots); live(bits);
    },
    draw(g) {
      box(g, 0, 0, GW, GH, vgrad(g, 0, GH, '#070a1e', '#1a1440', '#40204e')); const [nx, ny] = P(260, -170, 1500); let q = g.createRadialGradient(nx, ny, 4, nx, ny, 120); q.addColorStop(0, 'rgba(255,170,120,.5)'); q.addColorStop(1, 'rgba(255,120,160,0)'); box(g, 0, 0, GW, GH, q);
      { const [x, y] = P(-420, 230, 1500); g.fillStyle = vgrad(g, y - 60, y + 60, '#7ad0c8', '#1b4a68'); g.beginPath(); g.arc(x, y, 54, 0, 7); g.fill(); g.strokeStyle = 'rgba(240,220,170,.7)'; g.lineWidth = 4; g.beginPath(); g.ellipse(x, y, 88, 16, -.3, -.3, 3.45); g.stroke(); }
      for (const d of dust) { const [x, y, k] = P(d.x, d.y, d.z), [x2, y2] = P(d.x, d.y, d.z + 26); g.strokeStyle = `rgba(220,230,255,${Math.min(.8, k * .5)})`; g.lineWidth = Math.min(2, .5 + k * .3); g.beginPath(); g.moveTo(x, y); g.lineTo(x2, y2); g.stroke(); }
      foes.sort((a, b) => b.z - a.z); for (const f of foes) { const [x, y, k] = P(f.x, f.y, f.z), r = f.r * k, hit = f.hit > 0; if (f.k === 'rock') { const p = []; for (let i = 0; i < 9; i++) { const a = f.a + i * .698, m = r * (.8 + (i * 7 + f.s * 10 | 0) % 5 * .07); p.push([x + Math.cos(a) * m, y + Math.sin(a) * m]); } poly(g, p, hit ? '#fff' : vgrad(g, y - r, y + r, '#b08a78', '#4a3040')); g.fillStyle = 'rgba(40,20,40,.45)'; for (const [a, m, s] of [[1, .4, .2], [3, .5, .15], [5, .3, .24]]) { g.beginPath(); g.arc(x + Math.cos(f.a + a) * r * m, y + Math.sin(f.a + a) * r * m, r * s, 0, 7); g.fill(); } } else { poly(g, [[x - r * 1.5, y + r * .4], [x - r * .4, y - r * .4], [x, y - r * .7], [x + r * .4, y - r * .4], [x + r * 1.5, y + r * .4], [x, y + r * .5]], hit ? '#fff' : '#2f6f8a'); g.fillStyle = '#7af0ff'; g.beginPath(); g.arc(x, y, r * .3, 0, 7); g.fill(); } }
      for (const s of shots) { const [x, y, k] = P(s.x, s.y, s.z), [x2, y2, k2] = P(s.x, s.y, s.z + 60); g.strokeStyle = '#9dffb0'; g.lineWidth = Math.max(1, k * 1.6); g.lineCap = 'round'; g.beginPath(); g.moveTo(x, y); g.lineTo(x2, y2); g.stroke(); }
      for (const b of bits) if (b.z > 25) { const [x, y, k] = P(b.x, b.y, b.z); g.globalAlpha = clamp(b.t * 2, 0, 1); box(g, x - k, y - k, k * 2, k * 2, b.c); g.globalAlpha = 1; }
      if (ship.hp > 0) { const [x, y] = P(ship.x, ship.y, 130); for (const z of [380, 620]) { const [a, b, k] = P(ship.x, ship.y, z), s = 22 * k; g.strokeStyle = 'rgba(157,255,176,.75)'; g.lineWidth = 1.2; g.strokeRect(a - s, b - s, s * 2, s * 2); } g.save(); g.translate(x, y); g.rotate(ship.roll * .8); g.scale(1.15, 1.15); const w = ship.hurt > 0 && ship.hurt * 20 % 2 > 1; poly(g, [[-34, 10], [-8, -4], [0, -13], [8, -4], [34, 10], [8, 9], [0, 12], [-8, 9]], w ? '#ff8a7a' : '#d9dde8'); poly(g, [[-34, 10], [-20, 3], [-14, 9]], '#e2513f'); poly(g, [[34, 10], [20, 3], [14, 9]], '#e2513f'); poly(g, [[-4, -3], [0, -10], [4, -3], [0, 1]], '#2a4a78'); const f = 6 + Math.random() * 4; for (const d of [-7, 7]) { g.fillStyle = '#7ad8ff'; g.beginPath(); g.ellipse(d, 9, 3, f * .5, 0, 0, 7); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(d, 9, 1.6, 0, 7); g.fill(); } g.restore(); }
      txt(g, String(score).padStart(6, '0'), 384, 24, { size: 20, align: 'right', bold: 1 }); txt(g, `剩 ${Math.max(0, Math.ceil(LIMIT - T))} 秒`, 384, 44, { align: 'right', size: 13 }); txt(g, '護盾', 16, 24, { size: 13 }); for (let i = 0; i < 5; i++) box(g, 48 + i * 15, 18, 12, 11, i < ship.hp ? '#7af0ff' : 'rgba(255,255,255,.18)'); if (chain > 4) txt(g, `連擊 ${chain}　x${Math.min(5, 1 + (chain / 5 | 0))}`, 16, 44, { size: 13, color: '#ffd76a', bold: 1 }); if (T < 4) txt(g, '左搖桿或十字鍵移動　按住 ✕ 射擊', 200, 230, { size: 14, align: 'center' });
    },
    result() { return [`${ship.hp > 0 ? '抵達目的地' : '太空船損毀'}　${score} 分`, rec ? '新紀錄！' + (io.card() ? '' : '（沒有記憶卡，無法儲存）') : best ? `最佳 ${best.score} 分` : '']; },
    debug: { ship, foes, get T() { return T; }, get score() { return score; } },
  };
}
