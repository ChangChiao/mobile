// 跑車回帶機的動作：錄影帶捲繞、自動停止與彈蓋、帶錄影機的小電視。帶長 246 m、輪轂直徑 26 mm、帶厚 19 微米取自 T-120 規格；SP 帶速 33.35 mm/s
// 回帶馬達轉速、錄影機快轉速度為估計值（未查證）：T-120 整捲約 2 分鐘、錄影機約 4 分鐘
import * as A from './audio.js';
import { DISCS, shot, FW, FH } from './dvpfilm.js';
import { scene } from './ipadapps.js';
export const LW = 640, LH = 480, HUB = 13, SP = .03335; const TH = .019e-3, SANS = '"Avenir Next","Helvetica Neue","PingFang TC","Noto Sans TC",sans-serif', MONO = '"Menlo","Consolas",monospace';
export const TAPES = [
  { id: 'fox', name: '小狐送信', en: 'THE LITTLE MAIL FOX', len: 'T-120', L: 246, film: DISCS[0], a: '#e8792c', b: '#2c3c6a', p0: 1 },
  { id: 'sea', name: '海中散步', en: 'A WALK UNDER THE SEA', len: 'T-60', L: 126, film: DISCS[1], a: '#1f8ab8', b: '#0a2050', p0: .8 },
  { id: 'home', name: '1994 家庭旅行', en: 'HOME VIDEO', len: 'T-30', L: 65, a: '#f4efe0', b: '#5a4a3a', p0: .55 },
];
const area = L => L * TH * 1e6 / Math.PI; // 帶長（m）捲在輪轂上增加的半徑平方（mm²）
export const radius = L => Math.sqrt(HUB * HUB + area(Math.max(0, L)));
const turnsAll = (radius(246) - HUB) / (TH * 1e3), CAR = turnsAll / 118, VCR = turnsAll / 240; // 每秒圈數
const pad = n => String(n | 0).padStart(2, '0'), hms = s => `${s / 3600 | 0}:${pad(s / 60 % 60)}:${pad(s % 60)}`;

export function createRw(host) {
  const KEY = 'rwcar.data', st = { plug: true, lid: false, car: -1, wind: false, vcr: -1, tv: true, mode: 'stop', fast: false, sel: 0 }, tapes = TAPES.map(t => ({ ...t, p: t.L * t.p0, ang: 0 })), os = { st, tapes, spin: 0, done: -1e9, vol: 5 };
  try { const d = JSON.parse(localStorage.getItem(KEY)); if (d) tapes.forEach((t, i) => { if (d[i] >= 0) t.p = Math.min(t.L, d[i]); }); } catch { /* 忽略 */ }
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(tapes.map(t => +t.p.toFixed(2)))); } catch { /* 忽略 */ } };
  let now = performance.now(), last = now, w = 0, note = '', noteAt = -1e9, osd = -1e9, vw = 0, saveAt = 0, refocus = () => {}, waiting = null;
  const say = s => { note = s; noteAt = now; }, sec = t => t.p / SP;
  // ---------- 馬達聲：帶盤越轉越快，負載音跟著升高 ----------
  let mo; function motor(v, k, g) {
    if (!mo && (v < .01 || !(navigator.userActivation && navigator.userActivation.hasBeenActive))) return;
    const a = A.ctx(); if (!mo) { const o = a.createOscillator(), h = a.createOscillator(), f = a.createBiquadFilter(), e = a.createGain(), n = a.createBufferSource(), nb = a.createBuffer(1, a.sampleRate, a.sampleRate), nf = a.createBiquadFilter(), ng = a.createGain(), x = nb.getChannelData(0); for (let i = 0; i < x.length; i++) x[i] = Math.random() * 2 - 1; o.type = 'sawtooth'; h.type = 'triangle'; f.type = 'lowpass'; f.frequency.value = 900; n.buffer = nb; n.loop = true; nf.type = 'bandpass'; nf.frequency.value = 2200; nf.Q.value = .6; ng.gain.value = .5; e.gain.value = 0; o.connect(f); h.connect(f); f.connect(e); n.connect(nf).connect(ng).connect(e); e.connect(a.destination); o.start(); h.start(); n.start(); mo = { o, h, e, nf }; }
    const t = a.currentTime; mo.o.frequency.setTargetAtTime(50 + 95 * v * k, t, .05); mo.h.frequency.setTargetAtTime(100 + 330 * v * k, t, .05); mo.nf.frequency.setTargetAtTime(900 + 1900 * v * k, t, .1); mo.e.gain.setTargetAtTime(v * g * (os.vol / 8), t, .04);
  }
  const clunk = () => { A.tone(92, .09, { type: 'square', g: .1 }); A.click(); setTimeout(A.slide, 60); };

  // ---------- 回帶機 ----------
  function setLid(v, byHost) { if (st.lid === v) return; st.lid = v; if (!byHost) host.cover(v); if (v) { if (st.wind) { st.wind = false; save(); } } else begin(); }
  function begin() { // 合上蓋子就開始；帶子已經在開頭的話，張力桿馬上就跳
    if (st.lid || st.car < 0 || st.wind) return; if (!st.plug) return say('沒插電，按「電源線」插上'); st.wind = true; os.done = -1e9; osd = now;
  }
  const finish = () => { st.wind = false; os.done = now; w = 0; clunk(); save(); setLid(true); };
  function insert(i) { // 放進回帶機；有別捲就換下來
    st.sel = i; if (st.vcr === i) { ejectV(); } if (!st.lid) { setLid(true); waiting = { i, t: now + 420 }; return; } st.car = i; A.slide(); }
  const take = () => { if (st.car >= 0) { if (!st.lid) setLid(true); st.car = -1; A.slide(); } };
  // ---------- 錄影機 ----------
  const ejectV = () => { if (st.vcr < 0) return; st.vcr = -1; st.mode = 'stop'; clunk(); save(); };
  function load() { if (st.vcr >= 0) return ejectV(); if (!st.tv) st.tv = true; let i = st.sel; if (st.car === i) { if (st.wind) { say('回帶中，等它彈蓋'); return; } take(); } st.vcr = i; st.mode = 'stop'; osd = now; clunk(); }
  function mode(m) { if (!st.tv) return; if (st.vcr < 0) { osd = now; return; } const t = tapes[st.vcr]; if (m === 'rew' && t.p <= 0 || m !== 'rew' && m !== 'stop' && t.p >= t.L) m = 'stop'; if (m === st.mode && m === 'play') m = 'pause'; st.mode = m; osd = now; A.click(); if (m === 'stop') save(); }

  Object.assign(os, {
    key(k) {
      if (/^t\d$/.test(k)) { const i = +k[1]; if (os.focus === 'tapes') { st.sel = i; A.click(); return; } return st.car === i ? take() : insert(i); }
      if (/^n[123]$/.test(k)) return insert(+k[1] - 1);
      if (k === 'plate') { A.click(); return st.lid ? setLid(false) : setLid(true); } if (k === 'lid') return setLid(!st.lid); if (k === 'take') return take();
      if (k === 'plug') return os.charge(); if (k === 'fast') { st.fast = !st.fast; say(st.fast ? '捲帶快轉 8 倍' : '捲帶真實速度'); return A.click(); }
      if (k === 'return') { tapes.forEach((t, i) => { if (i !== st.car && i !== st.vcr) t.p = t.L * (.35 + Math.random() * .65); }); save(); say('剛還回來，都沒回帶'); return A.slide(); }
      if (k === 'slot' || k === 'vcr') return load(); if (k === 'tvp') { st.tv = !st.tv; st.mode = 'stop'; osd = now; return A.click(); }
      if (k === 'play' || k === 'stop' || k === 'rew' || k === 'ff') return mode(k); if (k === 'v+' || k === 'v-') { os.vol = Math.max(0, Math.min(8, os.vol + (k === 'v+' ? 1 : -1))); A.vol.v = os.vol; os.volAt = now; return A.click(); }
      if (k === 'focus') return refocus();
    }, up() {}, longKey() {}, stick() {}, touch(k) { if (k === 'down') os.key(st.vcr < 0 ? 'slot' : 'play'); }, lit: () => 1, busy: () => st.wind || st.mode !== 'stop',
    onFocus: f => { refocus = f; }, coverOpened: () => setLid(true, true), coverClosed: () => setLid(false, true),
    incoming() { if (st.wind) return setLid(true); if (!st.plug) st.plug = true; if (st.car < 0) { insert(st.sel); waiting = { i: st.sel, t: now + 420, go: 1 }; } else if (st.lid) setLid(false); else begin(); },
    charge() { st.plug = !st.plug; A.click(); if (!st.plug && st.wind) { st.wind = false; save(); } else if (st.plug) begin(); }, // 拔電就停，帶子留在半路
    lamp: () => st.wind && st.plug ? 1 : 0, // 頭燈只在回帶時亮
    frame(g, t) { step(t); draw(g); },
  });
  function wind(t, rps, dt) { // 正值：往回捲到後面那盤
    const back = rps > 0, r = radius(back ? t.L - t.p : t.p); t.p = Math.max(0, Math.min(t.L, t.p - 2 * Math.PI * r * rps * dt / 1000)); return rps * dt * Math.PI * 2;
  }
  function step(t) {
    now = t; const dt = Math.min(1, (t - last) / 1000), q = st.fast ? 8 : 1; last = t;
    if (waiting && now > waiting.t) { const x = waiting; waiting = null; if (st.lid) { st.car = x.i; A.slide(); if (x.go) setTimeout(() => setLid(false), 700); } }
    w += ((st.wind ? 1 : 0) - w) * (1 - Math.exp(-dt * (st.wind ? 2.2 : 14))); if (w < .002) w = 0;
    if (st.wind) { const c = tapes[st.car], n = Math.max(1, Math.ceil(q * dt / .02)); for (let i = 0; i < n; i++) wind(c, CAR * w * q, dt / n); os.spin += CAR * w * dt * Math.PI * 2; if (c.p <= 0) finish(); }
    os.w = w; const V = st.vcr >= 0 ? tapes[st.vcr] : null, m = st.mode; vw += ((m === 'rew' || m === 'ff' ? 1 : 0) - vw) * (1 - Math.exp(-dt * 3));
    if (V && m === 'play') { V.p = Math.min(V.L, V.p + SP * dt); if (V.p >= V.L) { st.mode = 'stop'; osd = now; save(); } } else if (V && vw > .05 && (m === 'rew' || m === 'ff')) { const n = Math.max(1, Math.ceil(q * dt / .02)); for (let i = 0; i < n; i++) wind(V, VCR * vw * q * (m === 'rew' ? 1 : -1), dt / n); if (V.p <= 0 || V.p >= V.L) { st.mode = 'stop'; osd = now; clunk(); save(); } }
    const c = st.car >= 0 ? tapes[st.car] : null; if (w > 0 && c) motor(w, .75 + .45 * (1 - c.p / c.L), .05); else motor(vw, .5, .022);
    if (now - saveAt > 2000 && (st.wind || m !== 'stop')) { saveAt = now; save(); }
  }

  // ---------- 電視畫面 ----------
  const lo = document.createElement('canvas'); lo.width = 320; lo.height = 240; const lg = lo.getContext('2d'); const X = (g, s, x, y, z, c = '#fff', a = 'left', f = SANS, b = 600) => { g.font = `${b} ${z}px ${f}`; g.textAlign = a; g.textBaseline = 'middle'; g.fillStyle = 'rgba(0,0,0,.65)'; g.fillText(s, x + 2, y + 2); g.fillStyle = c; g.fillText(s, x, y); };
  function picture(g, t, hold) { // 低解析度畫一次再放大，配上掃描線與磁頭切換雜訊
    const s = hold ?? sec(t); lg.setTransform(1, 0, 0, 1, 0, 0); lg.fillStyle = '#000'; lg.fillRect(0, 0, 320, 240);
    if (t.film) { const n = t.film.ch.length, ch = Math.min(n - 1, t.p / t.L * n | 0); lg.save(); lg.scale(240 / FH, 240 / FH); lg.translate(-(FW - 480) / 2, 0); shot(lg, t.film, ch, s % t.film.ch[ch].len); lg.restore(); }
    else { const k = Math.min(2, t.p / t.L * 3 | 0); lg.save(); lg.translate(160 + Math.sin(s * .7) * 5, 120 + Math.sin(s * 1.1) * 4); lg.scale(1.1, 1.1); lg.translate(-160, -120); scene(lg, 320, 240, k, s); lg.restore(); X(lg, `1994. 7.${15 + k}`, 300, 214, 13, '#ffb040', 'right', MONO); }
    g.imageSmoothingEnabled = true; g.drawImage(lo, 0, 0, LW, LH); g.globalAlpha = .28; g.globalCompositeOperation = 'lighten'; g.drawImage(lo, 5, 0, LW, LH); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
    g.fillStyle = 'rgba(120,90,60,.10)'; g.fillRect(0, 0, LW, LH); const N = now / 40 | 0; for (let i = 0; i < 9; i++) { g.fillStyle = `rgba(255,255,255,${.12 + (N * 7 + i * 13) % 5 * .05})`; g.fillRect((N * 97 + i * 211) % 700 - 60, LH - 14 + i % 4 * 4, 90, 2); } if (N % 23 < 2) { g.fillStyle = 'rgba(255,255,255,.7)'; g.fillRect(N * 53 % 500, N * 31 % 400, 60 + N % 50, 2); }
    const v = st.mode; if (v === 'rew' || v === 'ff' || v === 'pause') for (let i = 0; i < (v === 'pause' ? 1 : 4); i++) { const y = v === 'pause' ? 420 : (now * .22 * (v === 'ff' ? 1 : -1) + i * 130) % 520, yy = y < 0 ? y + 520 : y; for (let j = 0; j < 26; j++) { g.fillStyle = `rgba(235,238,245,${.25 + (j * 7 + N) % 5 * .1})`; g.fillRect((j * 173 + N * 61) % 700 - 60, yy + j % 7 * 4, 60 + j * 23 % 90, 3); } }
  }
  const scan = g => { g.fillStyle = 'rgba(0,0,0,.13)'; for (let y = 0; y < LH; y += 4) g.fillRect(0, y, LW, 1.6); const q = g.createRadialGradient(320, 240, 220, 320, 240, 430); q.addColorStop(0, 'rgba(0,0,0,0)'); q.addColorStop(1, 'rgba(0,0,0,.45)'); g.fillStyle = q; g.fillRect(0, 0, LW, LH); };
  function draw(g) {
    if (!st.tv) { g.fillStyle = '#0b0d0c'; g.fillRect(0, 0, LW, LH); return; } const V = st.vcr >= 0 ? tapes[st.vcr] : null, m = st.mode, C = '#7dff9a';
    if (V && m !== 'stop') { if (m === 'pause') picture(g, V, os.hold); else { os.hold = sec(V); picture(g, V); } } else {
      g.fillStyle = '#1631b8'; g.fillRect(0, 0, LW, LH); const e = V && V.p >= V.L - .01, s = V && V.p <= .01;
      if (!V) { X(g, '沒有錄影帶', 320, 200, 44, '#fff', 'center'); X(g, '點卡匣口，放入選好的那捲', 320, 262, 24, '#cfd9ff', 'center'); X(g, `已選：${tapes[st.sel].name}`, 320, 304, 22, '#cfd9ff', 'center'); }
      else if (e) { X(g, '播完了', 320, 176, 52, '#fff', 'center'); X(g, '歸還前請先回帶', 320, 244, 32, '#ffe27a', 'center'); X(g, '退出帶子，放進旁邊的跑車', 320, 296, 22, '#cfd9ff', 'center'); }
      else { X(g, V.name, 320, 180, 44, '#fff', 'center'); X(g, `${V.len}　全長 ${hms(V.L / SP)}`, 320, 236, 24, '#cfd9ff', 'center'); X(g, s ? '已回到開頭，按播放' : `停在 ${hms(sec(V))}`, 320, 284, 26, s ? C : '#ffe27a', 'center'); }
    }
    if (V && (m !== 'stop' || now - osd < 3000)) { X(g, { play: '播放 ▶', pause: '暫停 ❚❚', rew: '倒帶 ◀◀', ff: '快轉 ▶▶', stop: '停止 ■' }[m], 40, 44, 26, C); X(g, 'SP  ' + hms(sec(V)), 600, 44, 26, C, 'right', MONO); }
    if (st.car >= 0 && (st.wind || now - os.done < 6000)) { const c = tapes[st.car]; g.fillStyle = 'rgba(6,10,30,.72)'; g.beginPath(); g.roundRect(120, 392, 400, 58, 10); g.fill(); X(g, st.wind ? `跑車回帶中　${c.name}` : `${c.name}　回帶完成`, 320, 411, 20, '#fff', 'center'); g.fillStyle = 'rgba(255,255,255,.22)'; g.fillRect(150, 430, 340, 7); g.fillStyle = '#ff4a3a'; g.fillRect(150, 430, 340 * (1 - c.p / c.L), 7); }
    if (now - noteAt < 2200) { g.fillStyle = 'rgba(6,10,30,.8)'; g.beginPath(); g.roundRect(150, 336, 340, 44, 10); g.fill(); X(g, note, 320, 359, 21, '#fff', 'center'); }
    if (now - (os.volAt ?? -1e9) < 1500) for (let i = 0; i < 8; i++) { g.fillStyle = i < os.vol ? C : 'rgba(125,255,154,.25)'; g.fillRect(40 + i * 22, 78, 14, 16); } scan(g);
  }
  return os;
}
