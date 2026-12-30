// 原創平板系統「閱覽室」：App 是書架上的書，可直放、橫放、分割畫面、子母畫面。介面、圖示、插畫與故事皆為自行設計，未沿用任何既有平板介面。
import * as A from './audio.js';
import { APPS, scene } from './ipadapps.js';

export const PW = 768, PH = 1024; // 螢幕邏輯尺寸（直放）
const FONT = '"Avenir Next","PingFang TC","Noto Sans TC","Microsoft JhengHei",sans-serif', WEEK = '日一二三四五六', BAR = 32;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), pad = n => String(n).padStart(2, '0');

export function createPad(spec) {
  let c, now = 0, power = 'boot', bootAt = 0, lastTouch = 0, land = false, landAt = -1e4, covered = false, want = false, off = 0, seen = [];
  let zones = [], drags = [], ox = 0, oy = 0, band = null, P = null;
  let cur = null, split = null, ratio = .5, openAt = -1e4, from = null, recent = [], over = null, overAt = 0, fp = -1e5, homeAt = -1e5, toast = null, banner = null, call = null, timer = null, pip = null, pipOff = false;
  const store = (k, d) => { try { return JSON.parse(localStorage.getItem(`${spec.id}.${k}`)) ?? d; } catch { return d; } }, save = (k, v) => { try { localStorage.setItem(`${spec.id}.${k}`, JSON.stringify(v)); } catch { /* 私密模式 */ } };
  const st = { lock: false, bright: 1, light: 'auto', ...store('set', {}) }, keep = () => save('set', st), inst = {}, photos = [];
  const W = () => land ? PH : PW, H = () => land ? PW : PH;

  // ---------- 繪圖與觸控區。App 用自己窗格的座標，zone 會換算成整個螢幕的座標 ----------
  const txt = (s, x, y, { size = 22, color = '#1d2b2a', align = 'left', bold, max } = {}) => {
    c.font = `${bold ? 600 : 400} ${size}px ${FONT}`; c.fillStyle = color; c.textAlign = align; c.textBaseline = 'middle'; s = String(s);
    if (max && c.measureText(s).width > max) { while (s && c.measureText(s + '…').width > max) s = s.slice(0, -1); s += '…'; } c.fillText(s, x, y);
  };
  const wrap = (s, w, size) => { c.font = `400 ${size}px ${FONT}`; const o = []; let l = ''; for (const ch of s) { if (ch === '\n') { o.push(l); l = ''; } else if (c.measureText(l + ch).width > w && !'，。、！？」'.includes(ch)) { const q = l.endsWith('「') ? '「' : ''; o.push(q ? l.slice(0, -1) : l); l = q + ch; } else l += ch; } o.push(l); return o; };
  const rect = (x, y, w, h, f, r = 0) => { c.fillStyle = f; c.beginPath(); c.roundRect(x, y, Math.max(0, w), Math.max(0, h), r); c.fill(); };
  const line = (x0, y0, x1, y1, s, w = 2) => { c.strokeStyle = s; c.lineWidth = w; c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.stroke(); };
  const circle = (x, y, r, f) => { c.fillStyle = f; c.beginPath(); c.arc(x, y, Math.max(0, r), 0, 7); c.fill(); };
  const box = (x, y, w, h) => { x += ox; y += oy; if (!band) return { x, y, w, h }; const y0 = Math.max(y, band[0]), y1 = Math.min(y + h, band[1]); return y1 > y0 ? { x, y: y0, w, h: y1 - y0 } : null; };
  const inside = (z, x, y) => x >= z.x && x < z.x + z.w && y >= z.y && y < z.y + z.h;
  const zone = (x, y, w, h, fn) => { const z = box(x, y, w, h); if (!z) return false; zones.push({ ...z, fn }); return !!P && !P.moved && inside(z, P.x, P.y); };
  const slider = (x, y, w, v, fn, color = '#c8553d') => { const o = ox; drags.push({ x: x + ox - 14, y: y + oy - 24, w: w + 28, h: 48, fn: px => fn(clamp((px - x - o) / w, 0, 1)) }); rect(x, y - 4, w, 8, 'rgba(120,120,120,.35)', 4); rect(x, y - 4, w * v, 8, color, 4); circle(x + w * v, y, 14, '#fff'); circle(x + w * v, y, 9, color); };
  const button = (s, x, y, w, h, fn, { bg = '#1f4a45', color = '#fff', size = 21, r = 10 } = {}) => { const on = zone(x, y, w, h, fn); rect(x, y, w, h, bg, r); if (on) rect(x, y, w, h, 'rgba(0,0,0,.18)', r); txt(s, x + w / 2, y + h / 2 + 1, { size, color, align: 'center', bold: 1, max: w - 8 }); };
  const say = s => { toast = { s, until: now + 1700 }; };
  // 可捲動區：app.sy 為捲動量
  const scroll = (app, y, w, h, full, draw) => { app.max = Math.max(0, full - h); app.sy = clamp(app.sy || 0, 0, app.max); c.save(); c.beginPath(); c.rect(0, y, w, h); c.clip(); c.translate(0, y - app.sy); const o = oy, b = band; band = [o + y, o + y + h]; oy += y - app.sy; draw(); oy = o; band = b; c.restore(); if (app.max > 4) rect(w - 8, y + h * app.sy / full + 4, 4, h * h / full - 8, 'rgba(90,90,90,.45)', 2); };
  const addPhoto = (cv, name) => { photos.unshift({ cv, name }); if (photos.length > 24) photos.splice(20, 1); };
  for (const [k, name] of [[2, '燈塔'], [1, '熱氣球'], [0, '夜車']]) { const cv = document.createElement('canvas'); cv.width = 800; cv.height = 1000; scene(cv.getContext('2d'), 800, 1000, k, 4); addPhoto(cv, name); }

  const K = { get c() { return c; }, get now() { return now; }, get land() { return land; }, get timer() { return timer; }, st, keep, A, FONT, WEEK, clamp, pad, txt, wrap, rect, line, circle, zone, button, slider, scroll, say, store, save, photos, addPhoto, setTimer(s) { timer = s ? { end: now + s * 1000, len: s } : null; }, go: id => open(id), wipe() { for (const k of Object.keys(localStorage)) if (k.startsWith(spec.id + '.') && k !== spec.id + '.body') localStorage.removeItem(k); } };
  const appOf = id => APPS.find(a => a.id === id), get = id => inst[id] || (inst[id] = appOf(id).make(K));

  const turn = () => { if (land === want) return; land = want; landAt = now; P = null; ratio = land ? .5 : .62; };

  // ---------- 視窗管理 ----------
  const panes = () => { if (!cur) return []; if (!split) return [{ id: cur, x: 0, w: W() }]; const d = Math.round(W() * ratio); return [{ id: cur, x: 0, w: d - 5 }, { id: split, x: d + 5, w: W() - d - 5 }]; };
  const touchRecent = id => { recent = [id, ...recent.filter(r => r !== id)].slice(0, 6); };
  function open(id, r) { if (id === split) { [cur, split] = [split, cur]; ratio = 1 - ratio; } else cur = id; if (cur === split) split = null; from = r || null; openAt = now; over = null; touchRecent(id); pipOff = false; }
  function openSplit(id) { if (id === cur) return say('這本已經打開了'); split = id; ratio = land ? .5 : .62; over = null; touchRecent(id); openAt = -1e4; }
  const goHome = () => { cur = split = null; over = null; pipOff = false; }, show = o => { over = o; overAt = now; };
  const snap = v => { const a = land ? [0, .33, .5, .67, 1] : [0, .38, .62, 1], q = a.reduce((m, n) => Math.abs(n - v) < Math.abs(m - v) ? n : m); if (q === 1) split = null; else if (q === 0) { cur = split; split = null; } else ratio = q; };
  const unlock = () => { power = 'on'; over = null; A.tone(660, .07, { type: 'triangle' }); A.tone(990, .12, { type: 'triangle', at: .07 }); };
  const wake = () => { if (covered) return; power = 'lock'; lastTouch = now; over = null; }, sleep = () => { power = 'sleep'; over = null; P = null; if (call) A.stop(); call = null; };
  function boot() { power = 'boot'; bootAt = now; goHome(); recent = []; call = banner = null; }

  // ---------- 閱覽室：窗外天色依時間改變，畫一次後重複使用 ----------
  const hourOf = () => ({ 晨: 7, 午: 12, 夜: 21 })[st.light] ?? new Date().getHours(), paper = document.createElement('canvas'); let paperKey = '';
  const grid = () => land ? { cols: 5, y: 214, rh: 196, bw: 100, bh: 128 } : { cols: 3, y: 306, rh: 200, bw: 104, bh: 134 };
  const shelf = APPS.filter(a => !a.dock), dock = APPS.filter(a => a.dock);
  function room() {
    const w = W(), h = H(), hr = hourOf(), k = `${w}.${hr}`; if (k !== paperKey) {
      paperKey = k; paper.width = w * 1.5; paper.height = h * 1.5; const keepC = c; c = paper.getContext('2d'); c.scale(1.5, 1.5); const night = hr < 6 || hr >= 18, sky = night ? ['#0d1b3a', '#31446f'] : hr < 9 || hr >= 16 ? ['#7fa6c4', '#f6c08a'] : ['#6fb1d8', '#d8ecf0'], G = grid();
      const fill = (y0, y1, a) => { const g = c.createLinearGradient(0, y0, 0, y1); a.forEach((q, i) => g.addColorStop(i / (a.length - 1), q)); return g; };
      rect(0, 0, w, h, fill(0, h, night ? ['#1c3634', '#132624'] : ['#4d7670', '#2f534e']));
      const n = land ? 5 : 3, top = 44, wh = G.y - 74; for (let i = 0; i < n; i++) { // 拱窗
        const cw = w / n, x = i * cw + cw * .14, ww = cw * .72, arch = () => { c.beginPath(); c.moveTo(x, top + wh); c.lineTo(x, top + 60); c.quadraticCurveTo(x, top, x + ww / 2, top); c.quadraticCurveTo(x + ww, top, x + ww, top + 60); c.lineTo(x + ww, top + wh); c.closePath(); };
        arch(); c.lineWidth = 16; c.strokeStyle = night ? '#6d4a32' : '#8d6242'; c.stroke(); c.save(); arch(); c.clip(); rect(x, top, ww, wh, fill(top, top + wh, sky));
        if (night) { for (let j = 0; j < 14; j++) circle(x + (j * 53 + i * 31) % ww, top + (j * 37 + i * 17) % (wh * .7), 1.3, 'rgba(255,255,255,.8)'); if (i === 1) { circle(x + ww * .6, top + wh * .36, 19, '#f7e6b4'); circle(x + ww * .6 + 8, top + wh * .36 - 5, 17, sky[0]); } } else { circle(x + ww * .3, top + wh * .4, 13, 'rgba(255,255,255,.6)'); rect(x + ww * .2, top + wh * .4, ww * .4, 13, 'rgba(255,255,255,.6)', 6); }
        c.fillStyle = night ? '#142a35' : '#5e8f74'; c.beginPath(); c.moveTo(x, top + wh); for (let j = 0; j <= 10; j++) c.lineTo(x + ww * j / 10, top + wh * .8 - 9 * Math.sin((j + i * 10) * .62)); c.lineTo(x + ww, top + wh); c.fill();
        c.restore(); line(x + ww / 2, top, x + ww / 2, top + wh, night ? '#6d4a32' : '#8d6242', 6); line(x, top + wh * .55, x + ww, top + wh * .55, night ? '#6d4a32' : '#8d6242', 6);
      }
      if (!night) for (let i = 0; i < n; i++) { const x = (i + .15) * w / n; c.fillStyle = 'rgba(255,238,196,.09)'; c.beginPath(); c.moveTo(x, G.y - 30); c.lineTo(x + w / n * .7, G.y - 30); c.lineTo(x + w / n * .7 + 150, h); c.lineTo(x + 110, h); c.fill(); }
      const wood = (y, d) => { rect(0, y + d, w, 26, fill(y + d, y + d + 26, ['rgba(0,0,0,.4)', 'transparent'])); rect(0, y, w, d, fill(y, y + d, night ? ['#7b5437', '#4a301e'] : ['#b98558', '#7d5535'])); rect(0, y, w, 2, 'rgba(255,230,190,.4)'); };
      for (let r = 0; r < Math.ceil(shelf.length / G.cols); r++) wood(G.y + (r + 1) * G.rh - 38, 34); wood(h - 126, 126); c = keepC;
    } c.drawImage(paper, 0, 0, w, h);
  }
  // 書：封面、書背與圖示
  function book(a, x, y, w, h, fn, name = true, sz = 20) {
    const on = fn && zone(x - 14, y - 8, w + 28, h + 44, fn); c.save(); if (on) { c.translate(x + w / 2, y + h); c.scale(.95, .95); c.translate(-x - w / 2, -y - h); }
    rect(x + 6, y + 5, w, h - 4, 'rgba(0,0,0,.28)', 6); rect(x + 4, y + 3, w, h - 3, '#efe6d2', 5); rect(x, y, w, h, a.col, 6); rect(x, y, w * .11, h, 'rgba(0,0,0,.2)', 5); rect(x + w * .11, y, 2, h, 'rgba(255,255,255,.2)');
    c.translate(x + w * .555, y + h * .47); c.scale(w / 104, w / 104); c.lineWidth = 4; c.lineCap = c.lineJoin = 'round'; c.strokeStyle = c.fillStyle = a.ink || '#fff'; c.beginPath(); a.glyph(c); c.stroke(); c.restore();
    if (name) txt(a.name, x + w / 2 + 2, y + h + 18, { size: sz, color: '#fff3dc', align: 'center', bold: 1 });
  }
  function drawHome() {
    room(); const G = grid(), w = W(), h = H();
    shelf.forEach((a, i) => { const x = (i % G.cols + .5) * w / G.cols - G.bw / 2, y = G.y + (i / G.cols | 0) * G.rh + G.rh - 38 - G.bh; book(a, x, y, G.bw, G.bh, () => open(a.id, [x, y, G.bw, G.bh])); });
    dock.forEach((a, i) => { const x = w / 2 + (i - (dock.length - 1) / 2) * 140 - 34, y = h - 114; book(a, x, y, 66, 74, () => open(a.id, [x, y, 66, 74]), true, 19); });
  }

  // ---------- 狀態列與 App 窗格 ----------
  function status(dark, dark2 = dark) { const w = W(), d = new Date(); let col = dark2 ? '#fff' : '#1d2b2a'; txt(`${pad(d.getHours())}:${pad(d.getMinutes())}`, split ? w - 190 : w / 2, 17, { size: 19, color: col, align: split ? 'right' : 'center', bold: 1 }); col = dark ? '#fff' : '#1d2b2a'; for (let i = 0; i < 3; i++) { c.beginPath(); c.arc(26, 24, 4 + i * 5, -2.36, -.78); c.lineWidth = 3; c.strokeStyle = col; c.stroke(); } txt('閱覽室', 48, 17, { size: 18, color: col }); col = dark2 ? '#fff' : '#1d2b2a'; txt('86%', w - 62, 17, { size: 18, color: col, align: 'right' }); c.lineWidth = 2; c.strokeStyle = col; c.beginPath(); c.roundRect(w - 54, 9, 32, 16, 4); c.stroke(); rect(w - 51, 12, 22, 10, col, 2); rect(w - 20, 14, 3, 6, col, 1); if (st.lock) { rect(w - 128, 14, 12, 10, col, 2); c.lineWidth = 2; c.beginPath(); c.arc(w - 122, 14, 4, Math.PI, 0); c.stroke(); } }
  function pane(p) { const a = get(p.id), h = H() - BAR; c.save(); c.beginPath(); c.rect(p.x, 0, p.w, H()); c.clip(); rect(p.x, 0, p.w, H(), a.bg || appOf(p.id).bar); c.beginPath(); c.rect(p.x, BAR, p.w, h); c.clip(); c.translate(p.x, BAR); ox = p.x; oy = BAR; a.draw(p.w, h); ox = oy = 0; band = null; c.restore(); }
  function drawApps() {
    const q = clamp((now - openAt) / 230, 0, 1), e = 1 - (1 - q) ** 3, L = panes(); if (e < 1) { room(); c.save(); const r = from || [W() * .3, H() * .3, W() * .4, H() * .4], k = i => r[i] * (1 - e), w = r[2] + (W() - r[2]) * e, h = r[3] + (H() - r[3]) * e; c.globalAlpha = Math.min(1, e * 2); c.translate(k(0), k(1)); c.scale(w / W(), h / H()); }
    for (const p of L) pane(p); if (split) { const x = Math.round(W() * ratio); rect(x - 5, 0, 10, H(), '#10201f'); rect(x - 2.5, H() / 2 - 26, 5, 52, '#9fb3ad', 3); } status(get(cur).dark, get(split || cur).dark); if (e < 1) c.restore();
  }

  // ---------- 覆蓋在上層的介面 ----------
  const veil = (a, fn) => { zones = []; drags = []; rect(0, 0, W(), H(), `rgba(8,20,20,${a})`); zone(0, 0, W(), H(), fn); };
  const OVER = {
    cc(e) { // 控制中心
      const w = W(), h = 300, y = H() - h * e; veil(.4 * e, () => { over = null; }); rect(0, y, w, h + 20, '#f1ede3', 22); zone(0, y, w, h, () => {}); rect(w / 2 - 30, y + 10, 60, 6, '#b9b3a4', 3);
      txt('亮度', 40, y + 58); slider(120, y + 58, w / 2 - 170, st.bright, v => { st.bright = v; keep(); }); txt('音量', w / 2 + 10, y + 58); slider(w / 2 + 90, y + 58, w / 2 - 140, A.vol.v / 8, v => { A.vol.v = Math.round(v * 8); });
      const B = [['旋轉鎖定', st.lock, () => { st.lock = !st.lock; keep(); say(st.lock ? '畫面方向已鎖定' : '畫面會跟著機身轉'); if (!st.lock) turn(); }], ['靜音', !A.vol.v, () => { A.vol.v = A.vol.v ? 0 : 5; }], ['分割畫面', !!split, () => { if (split) { split = null; over = null; } else if (cur) show('pick'); else say('先打開一本書'); }], ['相機', false, () => open('camera')]], bw = (w - 80 - 36) / 4;
      B.forEach(([s, on, fn], i) => button(s, 40 + i * (bw + 12), y + 100, bw, 64, fn, on ? { bg: '#c8553d' } : { bg: '#dcd5c5', color: '#1d2b2a' }));
      const p = A.playing(), t = A.TUNES[p < 0 ? 0 : p]; rect(40, y + 188, w - 80, 78, '#fff', 14); txt(t.name, 64, y + 227, { bold: 1 }); button(p < 0 ? '播放' : '暫停', w - 170, y + 203, 110, 48, () => p < 0 ? A.play(0) : A.stop());
    },
    pick(e) { // 從右側拉出、選第二個 App
      const w = 250, x = W() - w * e, n = APPS.length; veil(.35 * e, () => { over = null; }); rect(x, 0, w + 20, H(), '#21403c'); zone(x, 0, w, H(), () => {}); txt('並排打開', x + 28, 48, { size: 25, color: '#fff3dc', bold: 1 });
      const rh = (H() - 90) / Math.ceil(n / 2); APPS.forEach((a, i) => { const bh = Math.min(96, rh - 38), bw = bh * .78, bx = x + 64 + (i % 2) * 118 - bw / 2 + 4, by = 84 + (i / 2 | 0) * rh; book(a, bx, by, bw, bh, () => openSplit(a.id), true, 18); });
    },
    tasks() { // 最近使用
      room(); veil(.62, () => { over = null; }); txt('最近翻過的書', W() / 2, 120, { size: 30, color: '#fff3dc', align: 'center', bold: 1 }); if (!recent.length) return txt('還沒有打開過', W() / 2, H() / 2, { color: '#cfdad5', align: 'center' });
      const n = land ? 5 : 3, cw = (W() - 60) / n; recent.slice(0, land ? 5 : 6).forEach((id, i) => { const a = appOf(id), x = 30 + (i % n) * cw + 14, y = (land ? 230 : 210) + (i / n | 0) * 360, w = cw - 28; book(a, x + 20, y, w - 40, (w - 40) * 1.28, () => open(id)); button('收起', x + w / 2 - 50, y + (w - 40) * 1.28 + 50, 100, 44, () => { recent = recent.filter(r => r !== id); if (inst[id]?.leave) inst[id].leave(); delete inst[id]; if (split === id) split = null; else if (cur === id) { cur = split; split = null; } }, { bg: 'rgba(255,255,255,.16)', size: 19 }); });
    },
    off() { rect(0, 0, W(), H(), 'rgba(6,14,14,.88)'); zones = []; drags = []; const w = 420, x = W() / 2 - w / 2, y = H() * .3; rect(x, y, w, 84, 'rgba(255,255,255,.16)', 42); txt('滑動來關機', W() / 2 + 30, y + 43, { color: '#fff', align: 'center' }); circle(x + 42 + off * (w - 84), y + 42, 34, '#c8553d'); c.lineWidth = 4; c.strokeStyle = '#fff'; c.beginPath(); c.arc(x + 42 + off * (w - 84), y + 42, 13, -1, 4.1); c.moveTo(x + 42 + off * (w - 84), y + 25); c.lineTo(x + 42 + off * (w - 84), y + 40); c.stroke(); drags.push({ x, y, w, h: 84, fn: px => { off = clamp((px - x - 42) / (w - 84), 0, 1); }, end: () => { if (off > .9) { goHome(); A.stop(); power = 'off'; } off = 0; } }); button('取消', W() / 2 - 80, H() * .72, 160, 60, () => { over = null; }, { bg: 'rgba(255,255,255,.18)' }); },
  };
  function drawCall() { // 視訊：老家的小狗
    const w = W(), h = H(), t = (now - call.t) / 1000; zones = []; drags = []; rect(0, 0, w, h, '#e9c998'); rect(0, h * .62, w, h, '#a9754c'); rect(w * .1, h * .1, w * .32, h * .3, '#a8d6e2', 8); line(w * .26, h * .1, w * .26, h * .4, '#fff', 8); line(w * .1, h * .25, w * .42, h * .25, '#fff', 8);
    const x = w * .55, y = h * .5 + Math.sin(t * 5) * 5, k = Math.min(w, h) / 768; c.save(); c.translate(x, y); c.scale(k, k); c.save(); c.translate(150, 190); c.rotate(-.7 + Math.sin(t * 14) * .4); rect(0, -16, 130, 32, '#7a4a2a', 16); c.restore(); rect(-120, 60, 270, 260, '#8d5832', 110); rect(-70, 130, 140, 190, '#f1dfc4', 70); c.save(); c.rotate(Math.sin(t * 1.4) * .08); rect(-130, -140, 260, 230, '#8d5832', 105); for (const s of [-1, 1]) { c.save(); c.translate(s * 112, -110); c.rotate(-s * (.25 + Math.sin(t * 5) * .06)); rect(-34, 0, 68, 150, '#5d3a20', 34); c.restore(); const bl = t % 3.4 < .13 ? .12 : 1; c.save(); c.translate(s * 52, -46); c.scale(1, bl); circle(0, 0, 17, '#1d1310'); circle(5, -6, 5, '#fff'); c.restore(); } rect(-62, -20, 124, 96, '#f1dfc4', 46); rect(-24, -14, 48, 34, '#1d1310', 16); if (call.on) rect(-20, 44, 40, 46 + Math.sin(t * 9) * 6, '#d8646a', 19); c.restore(); c.restore();
    rect(0, 0, w, 130, 'rgba(20,20,20,.35)'); txt('老家的豆豆', w / 2, 60, { size: 34, color: '#fff', align: 'center', bold: 1 }); txt(call.on ? `${pad(t / 60 | 0)}:${pad(t % 60 | 0)}` : '想和你視訊', w / 2, 102, { color: '#fff', align: 'center' });
    const y2 = h - 130; if (call.on) button('結束', w / 2 - 80, y2, 160, 68, () => { call = null; }, { bg: '#c43c30' }); else { button('拒絕', w / 2 - 200, y2, 170, 68, () => { call = null; A.stop(); }, { bg: '#c43c30' }); button('接聽', w / 2 + 30, y2, 170, 68, () => { call = { t: now, on: 1 }; A.stop(); A.tone(520, .09, { type: 'square', g: .05 }); A.tone(430, .14, { type: 'square', g: .05, at: .16 }); }, { bg: '#2f8f5b' }); }
  }
  function drawLock() {
    room(); rect(0, 0, W(), H(), 'rgba(9,24,24,.5)'); const d = new Date(), x = W() / 2, y = H() * .24, q = (now - fp) / 500; txt(`${pad(d.getHours())}:${pad(d.getMinutes())}`, x, y, { size: 130, color: '#fff', align: 'center' }); txt(`${d.getMonth() + 1} 月 ${d.getDate()} 日　星期${WEEK[d.getDay()]}`, x, y + 100, { size: 28, color: '#fff', align: 'center' });
    const cy = H() - 190; c.lineWidth = 3; c.lineCap = 'round'; for (let i = 0; i < 5; i++) { c.strokeStyle = q < 1 ? '#ffb38a' : 'rgba(255,255,255,.75)'; c.beginPath(); c.arc(x, cy, 8 + i * 7, -2.5 + i * .23, -.6 + i * .33 + (q < 1 ? q * 2 : 0)); c.stroke(); } txt(q < 1 ? '辨識中' : '按 Home 鍵或往上滑解鎖', x, cy + 82, { color: '#fff', align: 'center' }); if (q >= 1 && q < 3 && fp > 0) unlock();
  }

  function paint() {
    const w = W(), h = H(); zones = []; drags = []; ox = oy = 0; band = null;
    if (power === 'off' || power === 'sleep') return rect(0, 0, w, h, '#000');
    if (power === 'boot') { const p = (now - bootAt) / 2400; rect(0, 0, w, h, '#132624'); c.save(); c.globalAlpha = clamp(p * 3, 0, 1); for (let i = 0; i < 4; i++) { const a = clamp(p * 5 - i * .7, 0, 1); rect(w / 2 - 92 + i * 47, h / 2 - 60 + (1 - a) * -90, 40, 130, ['#c8553d', '#e0a43a', '#5b9a8b', '#efe6d2'][i], 4); } rect(w / 2 - 120, h / 2 + 72, 240, 10, '#b98558', 3); txt('閱覽室', w / 2, h / 2 + 130, { size: 30, color: '#fff3dc', align: 'center', bold: 1 }); c.restore(); if (p >= 1) { power = 'lock'; lastTouch = now; } return; }
    if (timer && now >= timer.end) { timer = null; banner = { s: '計時結束', until: now + 6000 }; A.play(1, { loop: false }); }
    if (call) return drawCall(); if (power === 'lock') { drawLock(); if (over === 'off') OVER.off(); return; }
    if (cur) drawApps(); else { drawHome(); status(1); }
    const f = inst.film, away = f && f.playing && !panes().some(p => p.id === 'film'); if (away && !pipOff) { const pw = 300, ph = 200; pip = pip || { x: w - pw - 24, y: h - ph - 150 }; pip.x = clamp(pip.x, 10, w - pw - 10); pip.y = clamp(pip.y, 40, h - ph - 10); rect(pip.x - 3, pip.y - 3, pw + 6, ph + 6, 'rgba(0,0,0,.5)', 12); c.save(); c.translate(pip.x, pip.y); f.picture(pw, ph); c.restore(); const { x, y } = pip; drags.push({ x, y, w: pw, h: ph, tap: true, start: (px, py) => [px - x, py - y], fn: (px, py, g) => { pip.x = px - g[0]; pip.y = py - g[1]; } }); zone(x, y, pw, ph, () => open('film')); zone(x + pw - 52, y, 52, 48, () => { pipOff = true; f.stop(); }); circle(x + pw - 26, y + 24, 17, 'rgba(0,0,0,.6)'); txt('×', x + pw - 26, y + 24, { size: 26, color: '#fff', align: 'center' }); }
    if (over) OVER[over](clamp((now - overAt) / 200, 0, 1));
    if (banner) { if (now > banner.until) { banner = null; A.stop(); } else { rect(w / 2 - 210, 44, 420, 76, '#1d2b2a', 16); txt(banner.s, w / 2 - 180, 83, { color: '#fff', bold: 1 }); button('好', w / 2 + 110, 58, 84, 48, () => { banner = null; A.stop(); }, { bg: '#c8553d' }); } }
    if (toast) { if (now > toast.until) toast = null; else { c.font = `600 22px ${FONT}`; const tw = c.measureText(toast.s).width + 56; rect(w / 2 - tw / 2, h * .8, tw, 58, 'rgba(12,28,27,.92)', 29); txt(toast.s, w / 2, h * .8 + 30, { color: '#fff', align: 'center', bold: 1 }); } }
  }

  // ---------- 觸控分派 ----------
  const local = p => [P.x - p.x, P.y - BAR];
  function touch(type, x, y) {
    if (type !== 'up' || x > -50) { if (land) [x, y] = [y, PW - x]; } if (covered || !['on', 'lock'].includes(power)) { P = null; return; } lastTouch = now;
    if (type === 'down') {
      P = { x, y, x0: x, y0: y, t: now }; const d = [...drags].reverse().find(z => inside(z, x, y)); if (d) { P.drag = d; P.g = d.start && d.start(x, y); if (!d.tap) d.fn(x, y, P.g); return; }
      if (over || call || banner && y < 130 && Math.abs(x - W() / 2) < 215) return; if (power === 'lock') { P.edge = 'lock'; return; }
      if (y > H() - 24) P.edge = 'B'; else if (y < 14) P.edge = 'T'; else if (cur && split && Math.abs(x - W() * ratio) < 18) P.edge = 'D'; else if (cur && x > W() - 20) P.edge = 'R';
      else { P.pane = panes().find(p => x >= p.x && x < p.x + p.w); if (P.pane) { const a = get(P.pane.id); P.sy = a.sy || 0; if (y >= BAR && a.down && a.down(...local(P.pane))) P.held = a; } } return;
    }
    if (!P) return; if (x < -50 && !P.drag && !P.held && P.edge !== 'D') { P = null; return; } if (x > -50) { P.x = x; P.y = y; } const dx = P.x - P.x0, dy = P.y - P.y0; if (Math.hypot(dx, dy) > 14) P.moved = true;
    if (type === 'move') {
      if (P.drag) { if (!P.drag.tap || P.moved) P.drag.fn(P.x, P.y, P.g); } else if (P.edge === 'D') ratio = clamp(P.x / W(), .08, .92); else if (P.held) P.held.move && P.held.move(...local(P.pane)); else if (P.pane && P.moved) { const a = get(P.pane.id); if (a.max) a.sy = clamp(P.sy - dy, 0, a.max); } return;
    }
    const q = P; if (q.drag && !(q.drag.tap && !q.moved)) { q.drag.end && q.drag.end(); P = null; return; }
    if (q.held) { q.held.up && q.held.up(...local(q.pane)); P = null; return; } P = null;
    if (q.edge === 'D' && (q.moved || x < -50)) return snap(q.x / W()); if (q.moved) {
      if (q.edge === 'lock' && dy < -120) return unlock(); if (q.edge === 'B' && dy < -50) return show('cc'); if (q.edge === 'R' && dx < -40) return show('pick'); if (q.edge === 'T' && dy > 50) return show('tasks');
      if (over === 'cc' && dy > 60 || over === 'pick' && dx > 60) over = null; else if (q.pane) { const a = get(q.pane.id); if (Math.abs(dx) > 70 && Math.abs(dx) > Math.abs(dy) * 1.5 && a.swipe) a.swipe(dx < 0 ? 1 : -1); } return;
    }
    const z = [...zones].reverse().find(z => inside(z, q.x0, q.y0) && inside(z, q.x, q.y)); if (z) { A.click(); z.fn(); }
  }

  boot();
  return {
    st, photos, inst, touch, get power() { return power; }, get cur() { return cur; }, get split() { return split; }, get ratio() { return ratio; }, get over() { return over; }, get call() { return call; }, get land() { return land; }, get zones() { return zones; }, get recent() { return recent; }, get covered() { return covered; }, get pip() { return !!(inst.film?.playing && !panes().some(p => p.id === 'film') && !pipOff); }, open, openSplit, panes,
    lit: () => power === 'on' || power === 'lock', busy: () => !!P || now - openAt < 300 || now - overAt < 300,
    charge(v) { want = !!v; if (st.lock) say('畫面方向已鎖定'); else turn(); }, // 橫放按鈕
    coverOpened() { covered = true; if (power === 'on' || power === 'lock') sleep(); }, coverClosed() { covered = false; if (power === 'sleep') wake(); A.tone(320, .05, { g: .1 }); }, // 保護蓋蓋上就睡、掀開就醒
    incoming() { if (covered) return say('先掀開保護蓋'); if (power === 'off' || power === 'boot' || call) return; if (power === 'sleep') wake(); over = null; P = null; call = { t: now }; A.play(2); },
    key(k) {
      if (k === 'power') { A.click(); if (covered) return; if (power === 'off') boot(); else if (power === 'sleep') wake(); else if (power !== 'boot') sleep(); return; } if (covered || !['on', 'lock', 'sleep'].includes(power)) return; lastTouch = now;
      if (k === 'home') { A.tone(180, .03, { g: .2 }); if (power === 'sleep') return wake(); if (call) return; if (over === 'off') { over = null; return; } if (power === 'lock') { fp = now; return; } if (now - homeAt < 420) { homeAt = -1e5; return show('tasks'); } homeAt = now; return goHome(); } // 連按兩下看最近使用
      if (k[0] === 'v') { A.vol.v = clamp(A.vol.v + (k === 'v+' ? 1 : -1), 0, 8); say('音量 ' + A.vol.v); A.tone(700, .06); return; } if (power !== 'on' || call) return;
      if (k === 'back') { if (over) over = null; else if (cur && !(get(cur).back && get(cur).back())) goHome(); } else if (k === 'split') { if (split) split = null; else if (cur) show('pick'); else say('先打開一本書'); } else if (k === 'cam') { if (cur === 'camera') get('camera').shoot(); else open('camera'); } else if (cur && get(cur).key) get(cur).key(k);
    },
    longKey(k) { if (k === 'power' && !covered && power !== 'off' && power !== 'boot') { if (power === 'sleep') wake(); off = 0; over = 'off'; } },
    frame(ctx, t) {
      c = ctx; now = t; c.save(); if (land) c.transform(0, 1, -1, 0, PW, 0); paint();
      const v = power === 'on' && !call ? panes().map(p => p.id) : []; for (const id of seen) if (!v.includes(id) && inst[id]?.leave) inst[id].leave(); seen = v;
      if (power !== 'off' && power !== 'sleep') { const f = clamp(1 - (now - landAt) / 260, 0, 1), idle = now - lastTouch > 60000 && !inst.film?.playing && !call ? .55 : 0, d = Math.max(f, idle, (1 - st.bright) * .6); if (d) rect(0, 0, W(), H(), `rgba(0,0,0,${d})`); } c.restore();
    },
  };
}
