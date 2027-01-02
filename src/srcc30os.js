// 氣壓式保溫瓶的行為：裝水、按壓出水、上鎖、降溫。降溫曲線由原廠標示的保溫效力（95°C 起，10 小時 74°C、24 小時 59°C，室溫 20°C）反推，其他水量與冰水為推算
import * as A from './audio.js';
import { R, T, box } from './aceros.js';
export const LW = 220, LH = 150, CAP = 3000, CUP = 240, ROOM = 20;
const STROKE = 110, REST = 40, { min, max, exp, log, round, floor } = Math, B = log(log(75 / 39) / log(75 / 54)) / log(2.4), K = log(75 / 54) / 10 ** B; // 每次按壓量、管子吸不到的水量為推定
export function createPot(spec, hw = { cover() {} }) {
  const st = { vol: 2600, t0: 95, age: 0, lid: false, lock: false, down: 0, phase: 0, flow: 0, cup: 0, cupT: ROOM, held: false, fill: 0, handle: false, clock: 0, msg: '', msgAt: -9e9 };
  let now = 0, prev = 0, src = 95; const say = s => { st.msg = s; st.msgAt = now; }, rate = () => (CAP / max(200, st.vol)) ** .5 * (st.lid ? 6 : 1);
  const temp = () => ROOM + (st.t0 - ROOM) * exp(-K * st.age ** B), pass = h => { st.age += h * rate(); st.clock += h; st.cupT = ROOM + (st.cupT - ROOM) * exp(-h * 1.6); }, add = (ml, t) => { const a = temp(); st.t0 = (a * st.vol + t * ml) / (st.vol + ml); st.age = 0; st.vol += ml; };
  const lid = v => { st.lid = v; hw.cover(v); }, fill = t => { if (st.vol >= CAP) return say('已經滿了，按 X 倒掉'); if (!st.lid) lid(true); src = t; st.fill = 1; say(t > 50 ? '裝入 95°C 熱水' : '裝入冰水'); };
  const os = {
    st, temp, pass, get caption() { return now - st.msgAt < 2600 ? st.msg : ''; }, get hot() { return temp() > 45 && st.vol > 0; }, busy: () => st.phase || st.fill, lit: () => true, charge(v) { st.handle = v; A.click(); }, longKey() {}, release() {},
    coverOpened() { st.lid = true; if (st.phase === 1) st.phase = 2; }, coverClosed() { st.lid = false; st.fill = 0; },
    incoming() { pass(1); say(`過了 1 小時，${round(temp())}°C`); },
    key(id) {
      if (id === 'pump') { if (st.lock) { A.click(); return say('按壓鎖住了，按 K 解鎖'); } st.held = true; if (!st.phase) { st.phase = 1; A.click(); if (st.lid) say('上蓋開著，壓不出水'); else if (st.vol <= REST) say('沒水了，按 F 裝熱水'); } }
      else if (id === 'lock') { st.lock = !st.lock; st.held = false; A.click(); say(st.lock ? '鎖住，不會誤壓出水' : '已解鎖'); }
      else if (id === 'hot') fill(95); else if (id === 'ice') fill(2);
      else if (id === 'empty') { st.fill = 0; st.vol = 0; st.t0 = ROOM; st.age = 0; A.slide(); say('倒掉了'); }
      else if (id === 'cup') { say(st.cup > 5 ? `喝掉 ${round(st.cup)} ml` : '杯子是空的'); st.cup = 0; A.click(); }
      else if (id === 'hour') os.incoming();
    },
    up(id) { if (id === 'pump') st.held = false; },
    tick(t) {
      now = t; const dt = min(.1, max(0, (t - prev) / 1000)); prev = t; pass(dt / 3600); st.flow = 0;
      if (st.fill) { const ml = min(900 * dt, CAP - st.vol); add(ml, src); if (st.vol >= CAP - .01) { st.vol = CAP; st.fill = 0; say('裝滿 3.0 L，記得蓋上'); } }
      if (st.phase === 1) { const d = min(1 - st.down, dt / .6); st.down += d; if (!st.lid) { const ml = min(d * STROKE, max(0, st.vol - REST), CUP - st.cup); if (ml > 0) { st.cupT = (st.cupT * st.cup + temp() * ml) / (st.cup + ml); st.cup += ml; st.vol -= ml; st.flow = ml / dt; } else if (st.cup >= CUP - .01) { say('杯子滿了，按 C 喝掉'); st.held = false; } } if (st.down >= 1) st.phase = 2; }
      else if (st.phase === 2) { st.down = max(0, st.down - dt / .4); if (!st.down) st.phase = st.held && !st.lock ? 1 : 0; }
    },
    frame(g, t) {
      os.tick(t); const a = temp(), c = a > 60 ? '#c8401e' : a > 30 ? '#b8741a' : '#1c6fb0', h = floor(st.clock), m = floor(st.clock * 60 % 60); R(g, 0, 0, LW, LH, '#dfe5df'); T(g, '瓶內水溫', 12, 17, { z: 13 }); T(g, st.lock ? '已上鎖' : st.lid ? '上蓋開啟' : '可出水', LW - 12, 17, { z: 13, a: 'right', c: st.lock ? '#c8401e' : '#1c2430' });
      T(g, st.vol > 1 ? `${round(a)}` : '--', 108, 62, { z: 62, b: 1, a: 'right', c }); T(g, '°C', 114, 45, { z: 20, b: 1, c }); T(g, `${h}:${String(m).padStart(2, '0')}`, LW - 12, 52, { z: 24, b: 1, a: 'right' }); T(g, '經過時間', LW - 12, 75, { z: 12, a: 'right' });
      R(g, 12, 97, LW - 24, 16, '#c3ccc5', 4); if (st.vol > 1) R(g, 12, 97, max(8, (LW - 24) * st.vol / CAP), 16, c, 4); box(g, 12, 97, LW - 24, 16, '#5c6a62', 4); T(g, `水量 ${(st.vol / 1000).toFixed(2)} / 3.0 L`, 12, 132, { z: 13 }); T(g, `杯 ${round(st.cup)} ml`, LW - 12, 132, { z: 13, a: 'right' });
    },
  }; return os;
}
