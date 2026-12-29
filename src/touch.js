// 原創觸控系統，有「拾光桌面」（海岸）、「極光口袋」（spec.skin = 'aurora'）、「摺紙日和」（'paper'）、「雨窗」（'rain'）、「溫室」（'garden'）、「水族箱」（'tank'）、「夜市」（'market'）、「小站」（'station'）八種外觀；spec.island 為螢幕中的動態島（訊息、計時、音樂都顯示在這裡），spec.aod 待機常亮，spec.action 動作按鈕，spec.inset 為瀏海全螢幕（上下留安全區、底部上滑回主畫面），spec.faceId 模擬臉部解鎖，spec.qi 支援無線充電，spec.press 可長按桌面 App 叫出捷徑（模擬重壓）；spec.h 為螢幕邏輯高度（預設 480）；spec.softBack 為沒有實體返回鍵的機型在畫面上加返回鈕，spec.touchId 可按住主畫面鍵解鎖。介面、圖示、桌布與遊戲皆為自行設計，未沿用任何既有手機介面。
import * as A from './audio.js';

export const TW = 320, TH = 480;
const FONT = '"Avenir Next","PingFang TC","Noto Sans TC","Microsoft JhengHei",sans-serif';
const COAST = { INK: '#13282d', SAND: '#f4e9d6', TEAL: '#12565c', CORAL: '#ee6a4d', SUN: '#ffc65c', PALE: '#e5d6bb', CARD: '#fffaf0', KEYD: '#bfae8d', KEYB: '#d8c9ac', DUSK: '#d9774a', DEEP: '#0d3238' };
const AURORA = { INK: '#1b2036', SAND: '#eceff6', TEAL: '#33407f', CORAL: '#cf3f74', SUN: '#86e6c3', PALE: '#d3d9e8', CARD: '#ffffff', KEYD: '#b3bcd3', KEYB: '#c9d0e1', DUSK: '#7d3a7c', DEEP: '#12183a' };
const pad = n => String(n).padStart(2, '0'), hm = d => pad(d.getHours()) + ':' + pad(d.getMinutes()), ms = s => pad(s / 60 | 0) + ':' + pad(s % 60 | 0);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), WEEK = '日一二三四五六';

const PAPER = { INK: '#2a2430', SAND: '#f7f2ea', TEAL: '#3d3350', CORAL: '#d94f2b', SUN: '#ffb84a', PALE: '#e6dccd', CARD: '#ffffff', KEYD: '#c9bcab', KEYB: '#ddd2c2', DUSK: '#d94f2b', DEEP: '#241d33' };
const RAIN = { INK: '#14252b', SAND: '#eef3f2', TEAL: '#1f4a55', CORAL: '#c2544a', SUN: '#f2c14e', PALE: '#d3dfde', CARD: '#ffffff', KEYD: '#aebfbf', KEYB: '#c6d4d3', DUSK: '#5b4a6b', DEEP: '#10242b' };
const GARDEN = { INK: '#1f2f27', SAND: '#f3f3ea', TEAL: '#2f5d48', CORAL: '#c9543f', SUN: '#f3c95b', PALE: '#dcdfcd', CARD: '#ffffff', KEYD: '#b9c2a9', KEYB: '#d0d6c2', DUSK: '#8a5a6a', DEEP: '#173327' };
const TANK = { INK: '#10263a', SAND: '#eef4f4', TEAL: '#175a78', CORAL: '#d9543f', SUN: '#ffcf6b', PALE: '#cfe0e3', CARD: '#ffffff', KEYD: '#a9c0c8', KEYB: '#c3d5da', DUSK: '#2a7f86', DEEP: '#0b2c45' };
const NIGHT = { INK: '#221a2b', SAND: '#f6f1ea', TEAL: '#3b2352', CORAL: '#d9433f', SUN: '#ffc94d', PALE: '#e6dccf', CARD: '#ffffff', KEYD: '#bfb2ab', KEYB: '#d6cbc4', DUSK: '#8c2f4f', DEEP: '#1a1030' };
const RAIL = { INK: '#20303a', SAND: '#f3f1e9', TEAL: '#2c4a63', CORAL: '#cf5a3c', SUN: '#f5c04a', PALE: '#dcdcd0', CARD: '#ffffff', KEYD: '#b4b8b4', KEYB: '#ccd0cb', DUSK: '#7b4b4b', DEEP: '#182838' };

export function createTouch(spec, hw) {
  const SA = spec.island ? 22 : spec.inset ? 16 : 0, SB = spec.inset ? 14 : 0, TH = (spec.h || 480) - SA - SB, E = TH - 480; // E：比 3:2 螢幕多出來的高度，靠下的元件都往下移 E
  const AU = spec.skin === 'aurora', PA = spec.skin === 'paper', RN = spec.skin === 'rain', GD = spec.skin === 'garden', TK = spec.skin === 'tank', NM = spec.skin === 'market', ST = spec.skin === 'station', { INK, SAND, TEAL, CORAL, SUN, PALE, CARD, KEYD, KEYB, DUSK, DEEP } = AU ? AURORA : PA ? PAPER : RN ? RAIN : GD ? GARDEN : TK ? TANK : NM ? NIGHT : ST ? RAIL : COAST;
  let c, now = 0, power = 'boot', bootAt = 0, lastTouch = 0, zones = [], stack = [], toast = null, torch = false, shade = 0, shadeTo = 0, P = null, wall = null, locked = true, lockY = 0, fp = -1e5, peek = null, qi = false, qiAt = -1e5, bat = 62, bg = null, isw = 102, ish = 30;
  const load = (k, d) => { try { return JSON.parse(localStorage.getItem(spec.id + '.' + k)) ?? d; } catch { return d; } }, save = (k, v) => { try { localStorage.setItem(spec.id + '.' + k, JSON.stringify(v)); } catch { /* 私密模式 */ } };
  const st = { ring: load('ring', 1), best: load('best', 0), act: load('act', 0) % 4, bright: 1 }, photos = [], log = [];
  const contacts = [['小安', '0900-000-123'], ['老家', '02-5550-0147'], ['阿哲', '0900-000-456'], ['美術社', '02-5550-0188'], ['巷口早餐', '02-5550-0162'], ['語音信箱', '123']];
  const chats = [
    { who: '小安', n: 1, m: [[0, '我到河堤了，夕陽超漂亮'], [0, '快帶相機來！']] },
    { who: '阿哲', n: 0, m: [[0, '觸控打字習慣了嗎？'], [1, 'Almost.']] },
    { who: '老家', n: 0, m: [[0, '週末回來吃飯，煮你愛吃的滷肉。']] },
  ];

  // ---------- 繪圖與觸控區 ----------
  const txt = (s, x, y, { size = 15, color = INK, align = 'left', bold, max } = {}) => {
    c.font = `${bold ? 600 : 400} ${size}px ${FONT}`; c.fillStyle = color; c.textAlign = align; c.textBaseline = 'middle'; s = String(s);
    if (max && c.measureText(s).width > max) { while (s && c.measureText(s + '…').width > max) s = s.slice(0, -1); s += '…'; } c.fillText(s, x, y);
  };
  const wrap = (s, w, size = 15) => { c.font = `400 ${size}px ${FONT}`; const o = []; let l = ''; for (const ch of s) { if (ch === '\n' || c.measureText(l + ch).width > w) { o.push(l); l = ch === '\n' ? '' : ch; } else l += ch; } o.push(l); return o; };
  const rect = (x, y, w, h, f, r = 0) => { c.fillStyle = f; c.beginPath(); c.roundRect(x, y, w, h, r); c.fill(); };
  const grad = (y0, y1, ...cs) => { const g = c.createLinearGradient(0, y0, 0, y1); cs.forEach((k, i) => g.addColorStop(i / (cs.length - 1), k)); return g; };
  const zone = (x, y, w, h, fn, hold) => { zones.push({ x, y, w, h, fn, hold }); return !!P && !P.moved && P.x >= x && P.x < x + w && P.y >= y && P.y < y + h; };
  const button = (s, x, y, w, h, fn, { bg = TEAL, color = '#fff', size = 15, r = 8 } = {}) => { const on = zone(x, y, w, h, fn); rect(x, y, w, h, bg, r); if (on) rect(x, y, w, h, 'rgba(0,0,0,.2)', r); txt(s, x + w / 2, y + h / 2 + .5, { size, color, align: 'center', bold: 1 }); };

  // 圖示：手繪感的雙色剪影，畫在不規則卵石形底上
  const G = {
    phone() { c.moveTo(-9, -6); c.quadraticCurveTo(-7, 8, 7, 9); c.lineTo(10, 4); c.lineTo(4, 1); c.lineTo(1, 3); c.quadraticCurveTo(-3, 0, -3, -3); c.lineTo(-1, -6); c.lineTo(-4, -11); c.closePath(); },
    chat() { c.roundRect(-11, -9, 22, 15, 5); c.moveTo(-5, 6); c.lineTo(-6, 12); c.lineTo(1, 6); }, people() { c.arc(-3, -4, 5, 0, 7); c.moveTo(-12, 10); c.quadraticCurveTo(-3, -2, 6, 10); c.moveTo(6, -7); c.arc(6, -3, 4, -1.6, 1.4); c.moveTo(9, 3); c.quadraticCurveTo(12, 5, 13, 10); },
    camera() { c.arc(0, 0, 10, 0, 7); c.moveTo(4, 0); c.arc(0, 0, 4, 0, 7); c.moveTo(0, -10); c.lineTo(3.5, -2); c.moveTo(0, 10); c.lineTo(-3.5, 2); c.moveTo(-10, 0); c.lineTo(-2, -3.5); c.moveTo(10, 0); c.lineTo(2, 3.5); },
    photo() { c.rect(-11, -8, 16, 16); c.moveTo(-6, -8); c.lineTo(-5, -12); c.lineTo(12, -9); c.lineTo(9, 8); c.lineTo(5, 7.5); c.moveTo(-9, 5); c.lineTo(-4, -1); c.lineTo(3, 5); },
    music() { c.arc(-5, 7, 3.6, 0, 7); c.moveTo(-1.4, 7); c.lineTo(-1.4, -10); c.quadraticCurveTo(4, -9, 8, -2); }, calc() { c.moveTo(-9, -5); c.lineTo(-2, -5); c.moveTo(-5.5, -8.5); c.lineTo(-5.5, -1.5); c.moveTo(3, -5); c.lineTo(10, -5); c.moveTo(-8, 3); c.lineTo(-3, 9); c.moveTo(-3, 3); c.lineTo(-8, 9); c.moveTo(3, 4.5); c.lineTo(10, 4.5); c.moveTo(3, 8); c.lineTo(10, 8); },
    timer() { c.moveTo(-8, -10); c.lineTo(8, -10); c.lineTo(1.2, 0); c.lineTo(8, 10); c.lineTo(-8, 10); c.lineTo(-1.2, 0); c.closePath(); c.moveTo(-3, 7); c.lineTo(3, 7); },
    draw() { c.moveTo(-10, 9); c.quadraticCurveTo(-4, 2, 0, 8); c.quadraticCurveTo(4, 13, 10, 7); c.moveTo(-4, 1); c.lineTo(6, -11); c.lineTo(10, -8); c.lineTo(0, 3); c.closePath(); }, boat() { c.moveTo(-11, 4); c.lineTo(11, 4); c.lineTo(6, 10); c.lineTo(-6, 10); c.closePath(); c.moveTo(0, 4); c.lineTo(0, -11); c.lineTo(9, 1); c.lineTo(0, 1); },
    kite() { c.moveTo(2, -12); c.lineTo(10, -3); c.lineTo(0, 6); c.lineTo(-6, -5); c.closePath(); c.moveTo(2, -12); c.lineTo(0, 6); c.moveTo(-6, -5); c.lineTo(10, -3); c.moveTo(0, 6); c.quadraticCurveTo(-8, 6, -5, 10); c.quadraticCurveTo(-3, 13, -10, 12); },
    mirror() { c.moveTo(-12, 3); c.lineTo(0, 3); c.lineTo(0, -11); c.moveTo(-6, 9); c.lineTo(6, -3); c.moveTo(-3.5, -7.5); c.lineTo(0, -11); c.lineTo(3.5, -7.5); },
    drop() { c.moveTo(-3, -12); c.bezierCurveTo(-5, -5, -11, -1, -11, 5); c.arc(-3, 5, 8, Math.PI, 0, true); c.bezierCurveTo(5, -1, -1, -5, -3, -12); c.moveTo(-7, 6); c.arc(-3, 5, 4, Math.PI * .95, Math.PI * .5, true); c.moveTo(11.5, -5); c.arc(8.5, -5, 3, 0, 7); },
    yard() { c.moveTo(0, -12); c.lineTo(0, -4); c.bezierCurveTo(0, 2, -8, 2, -8, 11); c.moveTo(0, -4); c.bezierCurveTo(0, 2, 8, 2, 8, 11); c.moveTo(-3, -9); c.lineTo(3, -9); c.moveTo(-11, 8); c.lineTo(-5, 8); c.moveTo(5, 8); c.lineTo(11, 8); },
    pin() { for (const [x, y] of [[-7, -7], [2, -7], [-2.5, 0], [6.5, 0], [-7, 7]]) { c.moveTo(x + 1.5, y); c.arc(x, y, 1.5, 0, 7); } c.moveTo(6.5, 7.5); c.arc(2.5, 7.5, 4, 0, 7); c.moveTo(11, -11); c.lineTo(11, 11); },
    link() { for (const [x, y] of [[-8, 6], [0, -7], [8, 5]]) { c.moveTo(x + 4, y); c.arc(x, y, 4, 0, 7); } c.moveTo(-6, 2.5); c.lineTo(-2, -3.6); c.moveTo(2, -3.6); c.lineTo(6, 1.6); },
    bee() { c.ellipse(0, 3, 9, 6, 0, 0, 7); c.moveTo(-3, -2.5); c.lineTo(-3, 8.5); c.moveTo(3, -2.5); c.lineTo(3, 8.5); c.moveTo(-1, -3); c.bezierCurveTo(-11, -6, -8, -14, -1, -3); c.bezierCurveTo(0, -15, 9, -12, -1, -3); c.moveTo(9, 3); c.lineTo(12, 3); },
    tune() { for (const [x, y] of [[-8, 3], [0, -5], [8, 1]]) { c.moveTo(x, -10); c.lineTo(x, y - 2.6); c.moveTo(x + 2.6, y); c.arc(x, y, 2.6, 0, 7); c.moveTo(x, y + 2.6); c.lineTo(x, 10); } }, all() { for (const x of [-7, 0, 7]) for (const y of [-7, 0, 7]) { c.moveTo(x + 1.6, y); c.arc(x, y, 1.6, 0, 7); } },
  };
  const glyph = (id, x, y, k = 1, color = '#fff', lw = 2) => { c.save(); c.translate(x, y); c.scale(k, k); c.beginPath(); G[id](); c.lineWidth = lw; c.lineCap = c.lineJoin = 'round'; c.strokeStyle = color; c.stroke(); c.restore(); };
  function pebble(x, y, r, seed, f) { c.fillStyle = f; c.beginPath(); for (let i = 0; i <= 8; i++) { const a = i / 8 * Math.PI * 2, q = r * (1 + .07 * Math.sin(seed * 3.1 + (i % 8) * 2.3)), px = x + Math.cos(a) * q, py = y + Math.sin(a) * q; if (!i) c.moveTo(px, py); else { const b = a - Math.PI / 8, m = r * 1.13; c.quadraticCurveTo(x + Math.cos(b) * m, y + Math.sin(b) * m, px, py); } } c.fill(); }
  const APPS = [['phone', '電話', '#2f8f6b', () => dialer()], ['chat', '訊息', '#d9774a', () => chatList()], ['people', '聯絡人', '#8a6bb0', () => people()], ['camera', '相機', '#3c6e9e', () => camera()], ['photo', '相簿', '#c25a72', () => gallery()], ['music', '音樂', '#b8892f', () => music()], ['draw', '塗鴉', '#4c8f99', () => sketch()], AU ? ['kite', '雲上風箏', '#256d86', () => kite()] : PA ? ['mirror', '摺光', '#256d86', () => mirrors()] : RN ? ['drop', '滾雨珠', '#256d86', () => drops()] : GD ? ['bee', '引蜂', '#256d86', () => bees()] : TK ? ['link', '連泡泡', '#7a5aa6', () => links()] : NM ? ['pin', '彈珠台', '#b0413e', () => pins()] : ST ? ['yard', '調車場', '#a8562f', () => yard()] : ['boat', '漣漪小船', '#256d86', () => ripple()], ['calc', '計算機', '#6d7b4a', () => calc()], ['timer', '計時', '#a3573b', () => timer()], ['tune', '設定', '#56636b', () => settings()]];
  const appIcon = (i, x, y) => { const [id, name, col, open] = APPS[i], on = zone(x - 36, y - 32, 72, 78, () => push(open()), () => quick(i)); pebble(x, y + 2, 26, i, 'rgba(0,0,0,.22)'); pebble(x, y, 26, i, col); if (on) pebble(x, y, 26, i, 'rgba(255,255,255,.3)'); glyph(id, x, y); c.shadowColor = 'rgba(0,0,0,.65)'; c.shadowBlur = 8; txt(name, x, y + 39, { size: 12.5, color: '#fff', align: 'center', bold: 1 }); c.shadowColor = 'transparent'; };

  // ---------- 桌布：隨時間變色的海岸 ----------
  function coast(lift = 0) {
    const h = new Date().getHours(), k = h < 5 || h >= 19 ? ['#0b1a33', '#26466b', '#6d7796'] : h < 8 || h >= 16 ? ['#2f5f7d', '#e79a72', '#ffd9a0'] : ['#3f96b4', '#9fd3d2', '#f3ecd2'];
    rect(0, 0, TW, TH, grad(0, 330, ...k)); if (h < 5 || h >= 19) for (let i = 0; i < 40; i++) rect(i * 83 % TW, i * 57 % 240, 1.4, 1.4, `rgba(255,255,255,${.35 + .3 * Math.sin(now * .001 + i)})`);
    [['#4d8c93', 292, 9, .017, .5], ['#2c6f7a', 326, 7, .024, .8], ['#1b5160', 362, 6, .03, 1.1], ['#123a48', 404, 5, .035, 1.5]].forEach(([f, y, a, w, v], i) => { c.fillStyle = f; c.beginPath(); c.moveTo(0, TH); for (let x = 0; x <= TW; x += 5) c.lineTo(x, y - lift * (i + 1) * .1 + Math.sin(x * w + now * .0004 * v + i * 2) * a); c.lineTo(TW, TH); c.fill(); });
  }
  // 極光：三道緩慢擺動的光幕，深夜最亮
  function aurora(boost = 0) {
    rect(0, 0, TW, TH, grad(0, TH, '#0a0f2b', '#1a2a5c', '#2b5a78')); for (let i = 0; i < 46; i++) rect(i * 83 % TW, i * 61 % 330, 1.5, 1.5, `rgba(255,255,255,${.4 + .35 * Math.sin(now * .0012 + i)})`);
    const h = new Date().getHours(), k = (h < 6 || h >= 18 ? .62 : .46) + boost; c.save(); c.globalCompositeOperation = 'lighter';
    [['80,235,175', 120, 150, .016, .7, 0], ['90,150,255', 70, 170, .011, .5, 2], ['220,80,180', 170, 120, .02, .9, 4]].forEach(([q, y, d, w, v, o]) => { const f = x => y + Math.sin(x * w + now * .00035 * v + o) * 34 + Math.sin(x * w * 2.7 - now * .0005 + o) * 11, g = c.createLinearGradient(0, y - 40, 0, y + d); g.addColorStop(0, `rgba(${q},0)`); g.addColorStop(.38, `rgba(${q},${k * .75})`); g.addColorStop(1, `rgba(${q},0)`); c.fillStyle = g; c.beginPath(); c.moveTo(0, f(0)); for (let x = 8; x <= TW; x += 8) c.lineTo(x, f(x)); for (let x = TW; x >= 0; x -= 8) c.lineTo(x, f(x) + d); c.fill(); }); c.restore();
    [['#16264a', 372, 16, .013, 1], ['#0c1631', 412, 10, .021, 3]].forEach(([f, y, a, w, o]) => { c.fillStyle = f; c.beginPath(); c.moveTo(0, TH); for (let x = 0; x <= TW; x += 6) c.lineTo(x, y + Math.sin(x * w + o) * a); c.lineTo(TW, TH); c.fill(); });
  }
  // 摺紙：固定的三角摺面，光源緩慢繞行
  const PT = Array.from({ length: 54 }, (_, i) => { const x = i % 6, y = i / 6 | 0, q = Math.sin(i * 12.9898) * 43758.5453 % 1, w = Math.sin(i * 78.233) * 12543.123 % 1; return [x * 64 + (x % 5 ? q * 22 : 0), y * 60 + (y % 8 ? w * 22 : 0), q * w]; });
  function facets() {
    const h = new Date().getHours(), K = h < 6 || h >= 18 ? [[34, 32, 66], [92, 50, 92], [190, 84, 78]] : [[46, 118, 128], [214, 118, 84], [240, 176, 104]], a = now * .00025;
    for (let y = 0; y < 8; y++) for (let x = 0; x < 5; x++) { const i = y * 6 + x, A1 = PT[i], B = PT[i + 1], D = PT[i + 6], E = PT[i + 7]; [[A1, B, D], [B, E, D]].forEach((T, n) => { const u = (y + n * .5) / 8 * 2, j = Math.min(1, u | 0), f = u - j, l = 1 + .13 * Math.sin(a + i * 2.4 + n * 1.9) + T[0][2] * .1; c.fillStyle = `rgb(${K[j].map((v, m) => Math.min(255, (v + (K[j + 1][m] - v) * f) * l) | 0)})`; c.strokeStyle = c.fillStyle; c.lineWidth = .8; c.beginPath(); T.forEach(q => c.lineTo(q[0], q[1])); c.closePath(); c.fill(); c.stroke(); }); }
  }
  // 雨窗：失焦的街燈（每小時重畫一次）與滑落的水珠
  let city, cityH = -1; const RD = Array.from({ length: 26 }, (_, i) => ({ x: i * 97 % 320, y: i * 173 % 600, r: 2 + i * 7 % 5, v: i % 4 ? 0 : 26 + i }));
  function scene() {
    const h = new Date().getHours(); if (h === cityH) return city; cityH = h; city = city || document.createElement('canvas'); city.width = TW; city.height = TH; const g = city.getContext('2d'), night = h < 6 || h >= 18, q = g.createLinearGradient(0, 0, 0, TH); (night ? ['#0e1c2b', '#1d3345', '#3a3550'] : ['#44656f', '#5d7f85', '#6d7480']).forEach((k, i) => q.addColorStop(i / 2, k)); g.fillStyle = q; g.fillRect(0, 0, TW, TH);
    g.filter = 'blur(6px)'; g.fillStyle = night ? 'rgba(8,16,26,.6)' : 'rgba(40,62,70,.42)'; for (let i = 0; i < 9; i++) { const H = 120 + i * 67 % 150; g.fillRect(i * 38 - 10, TH - 60 - H, 32, H + 80); } g.filter = 'blur(2px)'; g.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 30; i++) { const x = i * 71 % 340 - 10, y = TH * .42 + i * 53 % (TH * .55), r = 9 + i * 13 % 17; g.fillStyle = ['rgba(255,184,92,', 'rgba(255,110,84,', 'rgba(110,205,215,', 'rgba(255,226,160,'][i % 4] + (night ? .3 : .17) + ')'; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); } return city;
  }
  function bead(x, y, r) { c.fillStyle = 'rgba(12,28,36,.28)'; c.beginPath(); c.ellipse(x, y, r, r * 1.12, 0, 0, 7); c.fill(); c.fillStyle = 'rgba(255,255,255,.26)'; c.beginPath(); c.ellipse(x, y + r * .3, r * .72, r * .68, 0, 0, 7); c.fill(); c.fillStyle = 'rgba(255,255,255,.85)'; c.beginPath(); c.arc(x - r * .34, y - r * .42, r * .2, 0, 7); c.fill(); }
  function rain() { c.drawImage(scene(), 0, 0, TW, TH); for (const d of RD) { const y = d.v ? (d.y + now * .001 * d.v) % (TH + 60) - 20 : d.y % TH, x = d.x + (d.v ? Math.sin(y * .05 + d.x) * 3 : 0); if (d.v) rect(x - 1, y - 46, 2, 44, grad(y - 46, y, 'rgba(255,255,255,0)', 'rgba(255,255,255,.28)')); bead(x, y, d.r); } }
  // 溫室：玻璃屋頂與隨風擺動的葉子，顏色隨早晚變化
  function blade(x, y, len, a, w, f, vein) { c.save(); c.translate(x, y); c.rotate(a); c.fillStyle = f; c.beginPath(); c.moveTo(0, 0); c.bezierCurveTo(len * .25, -w, len * .7, -w * .9, len, 0); c.bezierCurveTo(len * .7, w * .9, len * .25, w, 0, 0); c.fill(); if (vein) { c.strokeStyle = vein; c.lineWidth = 1.2; c.beginPath(); c.moveTo(0, 0); c.lineTo(len * .92, 0); c.stroke(); } c.restore(); }
  function green() {
    const h = new Date().getHours(), night = h < 6 || h >= 18; rect(0, 0, TW, TH, grad(0, TH, ...(night ? ['#0d2427', '#1a4039', '#2f5a46'] : ['#2f6f66', '#5a937a', '#a9b47c'])));
    c.strokeStyle = 'rgba(255,255,255,.13)'; c.lineWidth = 2; for (let i = -3; i <= 3; i++) { c.beginPath(); c.moveTo(160 + i * 34, -4); c.lineTo(160 + i * 92, 250); c.stroke(); } for (const y of [70, 160, 250]) { c.beginPath(); c.moveTo(0, y + 14); c.quadraticCurveTo(160, y - 14, 320, y + 14); c.stroke(); }
    for (let i = 0; i < 16; i++) { const L = i % 2, k = i >> 1, sw = Math.sin(now * .0007 + i * 1.7) * .05; blade(L ? 330 : -10, TH - 10 - k * 34, 130 - k * 9, (L ? Math.PI + .5 + k * .05 : -.5 - k * .05) + sw, 17, night ? ['#0f3029', '#164036', '#0c2823'][i % 3] : ['#1f5a48', '#2b6d53', '#17493c'][i % 3], 'rgba(255,255,255,.08)'); }
    for (let i = 0; i < 9; i++) { const x = (i * 47 + now * .006 * (1 + i % 3)) % 340 - 10, y = 90 + i * 53 % (TH - 180) + Math.sin(now * .001 + i) * 12; c.fillStyle = `rgba(255,240,180,${.25 + .2 * Math.sin(now * .002 + i)})`; c.beginPath(); c.arc(x, y, 1.8, 0, 7); c.fill(); }
  }
  function flower(x, y, r, open, col, n = 7) { // open 0..1：花苞到盛開
    for (const [k, q, f] of [[0, 1, col], [.5, .72, 'rgba(255,255,255,.32)']]) for (let i = 0; i < n; i++) { const a = (i + k) / n * Math.PI * 2 - Math.PI / 2; blade(x + Math.cos(a) * r * .1, y + Math.sin(a) * r * .1, r * q * (.42 + .58 * open), a, r * (.1 + .2 * open), f, 'rgba(120,30,50,.18)'); }
    c.fillStyle = SUN; c.beginPath(); c.arc(x, y, r * (.13 + .08 * open), 0, 7); c.fill();
  }
  // 水族箱：lit 0..1 是燈的亮度，解鎖時拉燈繩點亮
  function fish(x, y, len, dir, col, sw = 0) { // dir 1 朝右；(x, y) 為身體中心
    c.save(); c.translate(x, y); c.scale(dir * len / 140, len / 140); c.fillStyle = col; const t = sw * 9;
    c.beginPath(); c.moveTo(-46, 0); c.quadraticCurveTo(-62, -10 + t, -80, -26 + t); c.quadraticCurveTo(-72, t, -80, 26 + t); c.quadraticCurveTo(-62, 10 + t, -46, 0); c.fill();
    c.beginPath(); c.moveTo(-18, -26); c.quadraticCurveTo(-4, -44, 24, -38); c.quadraticCurveTo(16, -30, 22, -24); c.fill(); c.beginPath(); c.moveTo(-10, 26); c.quadraticCurveTo(-14, 38, -2, 42); c.quadraticCurveTo(6, 34, 12, 26); c.fill();
    c.beginPath(); c.moveTo(-58, 0); c.bezierCurveTo(-36, -36, 26, -40, 62, -4); c.quadraticCurveTo(66, 0, 62, 4); c.bezierCurveTo(26, 40, -36, 36, -58, 0); c.fill(); c.fillStyle = 'rgba(255,255,255,.14)'; c.beginPath(); c.moveTo(-50, 0); c.bezierCurveTo(-34, -30, 24, -34, 58, -4); c.bezierCurveTo(20, -20, -24, -16, -50, 0); c.fill();
    c.fillStyle = '#fff'; c.beginPath(); c.arc(50, -5, 4.6, 0, 7); c.fill(); c.fillStyle = INK; c.beginPath(); c.arc(51, -5, 2.4, 0, 7); c.fill(); c.restore();
  }
  function bubble(x, y, r, a = .5) { c.strokeStyle = `rgba(255,255,255,${a})`; c.lineWidth = Math.max(1, r * .12); c.beginPath(); c.arc(x, y, r, 0, 7); c.stroke(); c.fillStyle = `rgba(255,255,255,${a * .25})`; c.fill(); c.fillStyle = `rgba(255,255,255,${Math.min(1, a * 1.5)})`; c.beginPath(); c.arc(x - r * .38, y - r * .4, r * .18, 0, 7); c.fill(); }
  function tank(lit = 1) {
    const h = new Date().getHours(), night = h < 6 || h >= 18; rect(0, 0, TW, TH, grad(0, TH, ...(night ? ['#14507a', '#0e3a63', '#0a2747'] : ['#4fb3c4', '#2487a6', '#155f86'])));
    for (let i = 0; i < 5; i++) { const x = 20 + i * 70 + Math.sin(now * .0003 + i) * 22; c.fillStyle = grad(0, TH * .75, 'rgba(255,255,255,.15)', 'rgba(255,255,255,0)'); c.beginPath(); c.moveTo(x, 0); c.lineTo(x + 26, 0); c.lineTo(x + 78, TH * .75); c.lineTo(x - 22, TH * .75); c.fill(); }
    for (let i = 0; i < 4; i++) { const d = i % 2 ? 1 : -1, sp = 10 + i * 4, q = (i * 131 + now * .001 * sp) % 420 - 50; fish(d > 0 ? q : TW - q, 190 + i * 71 % (TH - 330) + Math.sin(now * .001 + i) * 8, 34 - i * 3, d, 'rgba(8,50,78,.3)', Math.sin(now * .008 + i)); }
    c.lineCap = 'round'; for (let i = 0; i < 12; i++) { const L = i < 6, x = L ? 6 + i * 13 : TW - 6 - (i - 6) * 13, H = 170 - i % 6 * 22, sw = Math.sin(now * .0009 + i * .9) * 10; c.strokeStyle = ['#1f7a68', '#2a8f6e', '#176457'][i % 3]; c.lineWidth = 8 - i % 6 * .7; c.beginPath(); c.moveTo(x, TH); c.bezierCurveTo(x - 9, TH - H * .4, x + 11, TH - H * .6, x + sw, TH - H); c.stroke(); }
    c.fillStyle = night ? '#8f7d5c' : '#d9c08c'; c.beginPath(); c.moveTo(0, TH); c.lineTo(0, TH - 34); c.quadraticCurveTo(90, TH - 52, 180, TH - 36); c.quadraticCurveTo(250, TH - 24, TW, TH - 40); c.lineTo(TW, TH); c.fill();
    for (let i = 0; i < 12; i++) { const y = TH - 30 - (now * .028 * (1 + i % 3 * .4) + i * 97) % (TH + 20); bubble([64, 236, 292][i % 3] + Math.sin(y * .04 + i) * 7, y, 2.5 + i * 5 % 5, .45); }
    if (lit < 1) rect(0, 0, TW, TH, `rgba(3,14,28,${.74 * (1 - lit)})`);
  }
  // 夜市：燈籠串、遠處燈火與攤位遮陽棚
  const LIT = Array.from({ length: 26 }, (_, i) => ({ x: i * 73 % 330 - 5, y: i * 41 % 150, r: 4 + i * 7 % 11, k: i % 4 }));
  function lantern(x, y, r, a) { c.save(); c.translate(x, y); c.rotate(a); c.shadowColor = '#ff8a3c'; c.shadowBlur = 14; c.fillStyle = '#e8492f'; c.beginPath(); c.ellipse(0, r + 4, r, r * .86, 0, 0, 7); c.fill(); c.shadowColor = 'transparent'; c.fillStyle = 'rgba(255,214,110,.65)'; c.beginPath(); c.ellipse(0, r + 4, r * .45, r * .8, 0, 0, 7); c.fill(); rect(-r * .45, 2, r * .9, 2.5, '#5a2a16'); rect(-r * .45, r * 1.86 + 3, r * .9, 2.5, '#5a2a16'); c.restore(); }
  function market() {
    rect(0, 0, TW, TH, grad(0, TH, '#080a1c', '#1b1136', '#41203f')); for (let i = 0; i < 9; i++) { const h = 150 + i * 67 % 120, x = i * 38 - 12; rect(x, TH - 90 - h, 34, h + 90, i % 2 ? '#120c28' : '#170f30'); for (let k = 0; k < 6; k++) if ((i * 5 + k * 3) % 4 === 0) rect(x + 6 + k % 2 * 12, TH - 80 - h + k * 20, 7, 9, 'rgba(255,205,120,.4)'); }
    for (const o of LIT) { c.fillStyle = ['rgba(255,170,70,', 'rgba(255,90,90,', 'rgba(90,200,220,', 'rgba(255,225,150,'][o.k] + (.13 + .05 * Math.sin(now * .001 + o.x)) + ')'; c.beginPath(); c.arc(o.x, TH - 250 + o.y, o.r, 0, 7); c.fill(); }
    c.strokeStyle = 'rgba(255,220,170,.4)'; c.lineWidth = 1.2; c.beginPath(); c.moveTo(0, 14); c.quadraticCurveTo(160, 58, 320, 14); c.stroke(); for (let i = 0; i < 7; i++) { const q = (i + .5) / 7; lantern(q * 320, 14 + 88 * q * (1 - q), 8, Math.sin(now * .0012 + i) * .1); }
    for (let i = 0; i < 10; i++) { c.fillStyle = i % 2 ? '#efe3d0' : '#c93a36'; c.beginPath(); c.moveTo(i * 32, TH - 92); c.lineTo(i * 32 + 32, TH - 92); c.lineTo(i * 32 + 32, TH - 64); c.arc(i * 32 + 16, TH - 64, 16, 0, Math.PI); c.fill(); } rect(0, TH - 92, TW, 40, 'rgba(10,6,24,.35)');
  }
  function sign(x, y, w, h, i, on) { // 直式燈箱招牌
    const [id, name, col] = APPS[i], f = i === 5 && Math.sin(now * .013) * Math.sin(now * .0031) > .82 ? .55 : 1; rect(x - w / 2 + 8, y - 8, 4, 10, '#6d6478'); rect(x + w / 2 - 12, y - 8, 4, 10, '#6d6478'); c.save(); c.shadowColor = col; c.shadowBlur = on ? 30 : 16; rect(x - w / 2, y, w, h, '#1a1326', 9); c.restore(); c.globalAlpha = f; rect(x - w / 2 + 3, y + 3, w - 6, h - 6, col, 7); rect(x - w / 2 + 3, y + 3, w - 6, h - 6, grad(y, y + h, 'rgba(255,255,255,.28)', 'rgba(255,255,255,0)', 'rgba(0,0,0,.18)'), 7); c.strokeStyle = 'rgba(255,244,214,.85)'; c.lineWidth = 1.6; c.beginPath(); c.roundRect(x - w / 2 + 7, y + 7, w - 14, h - 14, 5); c.stroke(); glyph(id, x, y + 33, 1); const n = name.length, y0 = y + 58 + (h - 66) / 2; [...name].forEach((ch, k) => txt(ch, x, y0 + (k - (n - 1) / 2) * 28, { size: 23, color: '#fff', align: 'center', bold: 1 })); c.globalAlpha = 1; if (on) rect(x - w / 2, y, w, h, 'rgba(255,255,255,.22)', 9);
  }
  function shutter(b) { // 鐵捲門，b 為下緣位置
    c.save(); c.translate(0, b - TH); rect(0, -20, TW, TH + 20, '#53616e'); for (let y = -8; y < TH - 24; y += 21) { rect(0, y, TW, 13, 'rgba(255,255,255,.09)'); rect(0, y + 17, TW, 4, 'rgba(0,0,0,.24)'); } const d = new Date();
    c.globalAlpha = .93; c.fillStyle = '#c93a36'; c.beginPath(); c.moveTo(62, 400); c.lineTo(258, 400); c.bezierCurveTo(252, 478, 214, 500, 160, 500); c.bezierCurveTo(106, 500, 68, 478, 62, 400); c.fill(); rect(118, 498, 84, 14, '#a82d2c', 4); rect(64, 408, 192, 9, '#f2e6d2'); c.strokeStyle = '#f0c14d'; c.lineWidth = 6; c.lineCap = 'round'; for (let i = 0; i < 7; i++) { c.beginPath(); c.arc(82 + i * 26, 400, 15, Math.PI, 0); c.stroke(); } c.fillStyle = '#f7efe2'; c.beginPath(); c.arc(206, 384, 17, 0, 7); c.fill(); c.fillStyle = '#f0a13a'; c.beginPath(); c.arc(206, 384, 8, 0, 7); c.fill(); c.strokeStyle = '#2b2530'; c.lineWidth = 5; for (const k of [0, 13]) { c.beginPath(); c.moveTo(104 + k, 392); c.lineTo(66 + k * 1.6, 300); c.stroke(); }
    c.strokeStyle = 'rgba(255,255,255,.6)'; c.lineWidth = 5; for (let i = 0; i < 3; i++) { const x = 140 + i * 34; c.beginPath(); c.moveTo(x, 356); c.bezierCurveTo(x - 14, 336, x + 14, 322, x, 298 + Math.sin(now * .002 + i) * 5); c.stroke(); } c.globalAlpha = 1;
    txt(hm(d), 160, 132, { size: 82, color: '#fff', align: 'center' }); txt(qi ? `充電中　${bat | 0}%` : `${d.getMonth() + 1} 月 ${d.getDate()} 日　週${WEEK[d.getDay()]}`, 160, 192, { size: 18, color: '#fff', align: 'center', bold: 1 }); rect(0, TH - 26, TW, 26 + SB, '#2a333c'); rect(0, TH - 26, TW, 2, 'rgba(255,255,255,.25)'); rect(128, TH - 18, 64, 9, '#0f1418', 4); c.restore();
  }
  // 小站：月台、遠山與偶爾經過的列車
  function coach(x, y, w, col, head) { rect(x, y, w - 2, 30, col, head ? 8 : 3); rect(x, y + 19, w - 2, 4, 'rgba(255,255,255,.75)'); for (let i = 0; i < 4; i++) rect(x + 7 + i * (w - 12) / 4, y + 6, (w - 12) / 4 - 5, 10, '#ffe9b0', 2); rect(x + 6, y + 30, w - 14, 4, '#22282c'); }
  function station() {
    const h = new Date().getHours(), night = h < 6 || h >= 18, G = TH - 128; rect(0, 0, TW, TH, grad(0, G, ...(night ? ['#0b1630', '#22335a', '#6a4d63'] : ['#7fb9d6', '#bfdcdc', '#f4e4c0']))); c.fillStyle = night ? '#f2ecd2' : '#fff4cf'; c.beginPath(); c.arc(252, 150, 22, 0, 7); c.fill();
    if (night) for (let i = 0; i < 22; i++) { c.fillStyle = `rgba(255,255,255,${.35 + .3 * Math.sin(now * .001 + i)})`; c.fillRect(i * 71 % 320, 20 + i * 43 % 260, 1.6, 1.6); } else for (let i = 0; i < 3; i++) { const x = (i * 150 + now * .004) % 420 - 60; c.fillStyle = 'rgba(255,255,255,.6)'; c.beginPath(); c.ellipse(x, 90 + i * 62, 36, 8, 0, 0, 7); c.ellipse(x + 14, 84 + i * 62, 20, 9, 0, 0, 7); c.fill(); }
    (night ? ['#2a3a5c', '#21304a', '#1a283a'] : ['#8fb6b4', '#6b9d8c', '#4d8068']).forEach((f, i) => { c.fillStyle = f; c.beginPath(); c.moveTo(0, G + 6); for (let x = 0; x <= 320; x += 8) c.lineTo(x, G - 150 + i * 48 + Math.sin(x * .017 + i * 2.1) * 26 + Math.sin(x * .041 + i) * 9); c.lineTo(320, G + 6); c.fill(); });
    rect(0, G - 6, TW, 40, night ? '#39423f' : '#8a8f78'); for (let i = 0; i < 17; i++) rect(i * 20 - 2, G + 23, 10, 5, '#5b4a3c'); rect(0, G + 20, TW, 2.5, '#c3c8cb'); const p = now / 1000 % 15; if (p < 7) for (let i = 0; i < 4; i++) coach(330 - p * 110 + i * 72, G - 14, 72, ['#cf5a3c', '#e9e2cf', '#e9e2cf', '#cf5a3c'][i], i === 0); rect(0, G + 32, TW, 96, night ? '#4a5055' : '#b9b8ae'); rect(0, G + 32, TW, 4, 'rgba(255,255,255,.45)'); rect(0, G + 42, TW, 9, '#e9b93c'); for (let i = 0; i < 40; i++) rect(i * 8 + 2, G + 45, 4, 3, 'rgba(120,80,10,.35)');
  }
  let homeAt = 0, homeSeen = -1e5; function flap(ch, x, y, w, h, k, col = '#f4f1e6', size = 21) { const q = clamp((now - homeAt - k * 22) / 240, 0, 1); rect(x, y, w, h, '#252c32', 3); c.save(); c.translate(x + w / 2, y + h / 2); c.scale(1, q < 1 ? Math.abs(Math.cos(q * Math.PI * 1.5)) * .9 + .1 : 1); txt(q < .67 ? '・' : ch, 0, 1, { size, color: col, align: 'center', bold: 1 }); c.restore(); rect(x, y + h / 2 - .6, w, 1.2, '#11161a'); }
  const backdrop = () => { if (wall) { c.drawImage(wall, 0, 0, TW, TH); rect(0, 0, TW, TH, 'rgba(0,0,0,.12)'); } else AU ? aurora() : PA ? facets() : RN ? rain() : GD ? green() : TK ? tank() : NM ? market() : ST ? station() : coast(); };
  let stat = false;
  function status(dark) {
    if (SA) { stat = true; return; } // 瀏海機型的狀態列最後才畫在兩側
    const f = dark ? INK : '#fff'; if (!dark) rect(0, 0, TW, 22, 'rgba(8,20,24,.45)');
    txt(hm(new Date()), TW - 6, 11, { size: 13, color: f, align: 'right', bold: 1 }); c.strokeStyle = f; c.lineWidth = 1.2; c.strokeRect(246, 6, 19, 10); rect(248, 8, spec.qi ? 15 * bat / 100 : 12, 6, qi ? '#7fe0b4' : f); rect(265.5, 9, 2, 4, f); if (qi) { c.fillStyle = f; bolt(238 - 23, 11, .75); } for (let i = 0; i < 4; i++) rect(222 + i * 5, 15 - i * 3, 3, 2 + i * 3, f);
    let x = 8; const un = chats.reduce((s, q) => s + q.n, 0); if (un) { glyph('chat', x + 6, 11, .55, f, 2.6); x += 20; } if (A.playing() >= 0) { glyph('music', x + 6, 11, .55, f, 2.6); x += 18; } if (torch) { c.fillStyle = SUN; c.beginPath(); c.arc(x + 5, 11, 4, 0, 7); c.fill(); x += 16; } if (!A.vol.v) txt('靜音', x, 11, { size: 11, color: f });
  }

  // ---------- 畫面堆疊 ----------
  const top = () => stack[stack.length - 1];
  const push = s => { s.t0 = now; s.sy = 0; stack.push(s); s.enter && s.enter(); }, pop = () => { if (stack.length > 1) { const s = stack.pop(); s.leave && s.leave(); } }, home = () => { while (stack.length > 1) pop(); };
  const say = s => { toast = { s, until: now + 1700 }; }, lightSet = v => { torch = v; hw.light(v); };
  const header = (title, act) => { rect(0, 0, TW, 68, TEAL); status(); const bk = spec.softBack ? 34 : 0; if (bk) { const on = zone(0, 22, 50, 46, pop); c.strokeStyle = on ? SUN : '#fff'; c.lineWidth = 3; c.lineCap = c.lineJoin = 'round'; c.beginPath(); c.moveTo(27, 36); c.lineTo(18, 45); c.lineTo(27, 54); c.stroke(); } txt(title, 16 + bk, 45, { size: 20, color: '#fff', bold: 1, max: (act ? 210 : 290) - bk }); act && button(act[0], TW - 74, 31, 62, 28, act[1], { bg: 'rgba(255,255,255,.18)', size: 13 }); };
  function rows(title, items, o = {}) { // 可捲動清單
    return {
      scroll: true, draw() {
        rect(0, 0, TW, TH, SAND); const L = items(), h = o.h || 58; this.max = Math.max(0, L.length * h - (TH - 68));
        if (!L.length) txt(o.empty || '沒有項目', 160, 240, { align: 'center', color: '#7b7566' });
        c.save(); c.beginPath(); c.rect(0, 68, TW, TH - 68); c.clip();
        L.forEach((e, i) => { const y = 68 + i * h - this.sy; if (y > TH || y < 68 - h) return; const y1 = Math.max(68, y); if (zone(0, y1, TW, y + h - y1, () => e.go && e.go())) rect(0, y, TW, h, 'rgba(238,106,77,.22)'); if (e.color) { pebble(34, y + h / 2, 17, i, e.color); txt(e.label[0], 34, y + h / 2 + .5, { color: '#fff', align: 'center', bold: 1 }); } const x = e.color ? 62 : 18; txt(e.label, x, y + (e.sub ? h / 2 - 9 : h / 2), { size: 16, bold: e.bold, max: 190 }); e.sub && txt(e.sub, x, y + h / 2 + 11, { size: 12.5, color: '#736d5e', max: 215 }); e.value != null && txt(e.value, 304, y + h / 2, { size: 13, align: 'right', color: TEAL, bold: 1 }); rect(x, y + h - 1, TW - x, 1, PALE); });
        c.restore(); header(title, o.act);
      }, menu: o.menu,
    };
  }

  // ---------- 主畫面 ----------
  let page = 0, px = 0;
  const homeScreen = {
    swipe(dx) { if (Math.abs(dx) > 45) page = clamp(page + (dx < 0 ? 1 : -1), 0, 1); }, menu: () => push(drawer()),
    draw() {
      backdrop(); const drag = P && P.moved && P.axis === 'x' ? P.dx : 0, to = -page * TW + drag; px += (to - px) * (drag ? 1 : .25); if (Math.abs(to - px) < .5) px = to;
      c.save(); c.translate(px, 0); const zx = zones.length; if (AU) ringHome(); else if (PA) tileHome(); else if (RN) dropHome(); else if (GD) vineHome(); else if (TK) fishHome(); else if (NM) signHome(); else if (ST) boardHome(); else { sunClock(); [0, 1, 2, 3].forEach((_, i) => { appIcon(3 + i, 44 + i * 77.5, 276); }); [7, 8, 9, 10].forEach((a, i) => appIcon(a, 44 + i * 77.5, 358)); }
      zones.slice(zx).forEach(z => { z.x += px; }); c.translate(TW, 0); const z2 = zones.length; side(); zones.slice(z2).forEach(z => { z.x += px + TW; }); c.restore();
      for (const i of [0, 1]) { c.fillStyle = i === page ? '#fff' : 'rgba(255,255,255,.4)'; c.beginPath(); c.arc(153 + i * 14, 415 + E, 3, 0, 7); c.fill(); }
      rect(0, 426 + E, TW, 54, 'rgba(10,32,38,.72)'); [[0, 53, '電話'], [null, 160, '全部'], [1, 267, '訊息']].forEach(([a, x, n]) => { const on = zone(x - 50, 426 + E, 100, 54, () => push(a == null ? drawer() : APPS[a][3]()), a == null ? null : () => quick(a)); if (on) rect(x - 48, 429 + E, 96, 48, 'rgba(255,255,255,.14)', 10); glyph(a == null ? 'all' : APPS[a][0], x - 21, 453 + E, .95); txt(n, x, 453.5 + E, { color: '#fff', bold: 1 }); });
      const un = chats.reduce((s, q) => s + q.n, 0); if (un) { c.fillStyle = CORAL; c.beginPath(); c.arc(258, 440 + E, 8, 0, 7); c.fill(); txt(un, 258, 440.5 + E, { size: 11, color: '#fff', align: 'center', bold: 1 }); } status(); if (NM && now - openAt < 320) shutter((TH - openY) * (1 - (now - openAt) / 320) ** 2);
    },
  };
  const quick = n => { // 捷徑選單：長按桌面 App 時出現
    const to = f => () => push(f()), i = Math.max(0, A.playing());
    return { phone: [['撥給小安', () => call(contacts[0][1])], ['通話記錄', to(callLog)]], chat: [['傳給小安', () => openChat('小安')], ['傳給老家', () => openChat('老家')]], camera: [['拍照', to(camera)], ['看最新照片', () => photos[0] ? push(photo(0)) : say('還沒有照片')]], photo: [['看最新照片', () => photos[0] ? push(photo(0)) : say('還沒有照片')], ['打開相簿', to(gallery)]], music: [[A.playing() >= 0 ? '暫停' : '播放', () => A.playing() >= 0 ? A.stop() : A.play(i)], ['播放下一首', () => A.play((i + 1) % A.TUNES.length)]], timer: [['泡茶 1 分鐘', () => push(timer(60))], ['泡麵 3 分鐘', () => push(timer(180))]], tune: [[torch ? '關閉手電筒' : '打開手電筒', () => lightSet(!torch)], [A.vol.v ? '靜音' : '取消靜音', () => { A.vol.v = A.vol.v ? 0 : 5; }]] }[APPS[n][0]] || [['打開' + APPS[n][1], to(APPS[n][3])]];
  };
  function vineHome() { // 藤蔓桌面：App 長在左右交錯的葉子上
    const d = new Date(); c.shadowColor = 'rgba(0,30,20,.45)'; c.shadowBlur = 14; txt(hm(d), 160, 80, { size: 72, color: '#fff', align: 'center' }); txt(`${d.getMonth() + 1} 月 ${d.getDate()} 日　週${WEEK[d.getDay()]}`, 160, 132, { size: 16, color: '#fff', align: 'center', bold: 1 }); c.shadowColor = 'transparent';
    const vx = y => 160 + Math.sin(y * .036 + now * .0004) * 9; c.lineCap = 'round'; c.strokeStyle = '#173d2e'; c.lineWidth = 5; c.beginPath(); c.moveTo(vx(TH - 54), TH - 54); for (let y = TH - 54; y >= 166; y -= 6) c.lineTo(vx(y), y); c.stroke(); flower(vx(166), 164, 17, 1, '#e98a96', 6);
    [3, 4, 5, 6, 7, 8, 9, 10].forEach((n, i) => { const L = i % 2 === 0, y = 216 + (i >> 1) * 74 + (L ? 0 : 14), [id, name, col, open] = APPS[n], x0 = vx(y + 10), on = zone(L ? 8 : 166, y - 32, 146, 64, () => push(open()), () => quick(n)), a = Math.sin(now * .0009 + i) * .02, w = P && on ? 31 : 34; blade(x0, y + 10, 150, (L ? Math.PI + .06 : -.06) + a, w, 'rgba(0,24,16,.3)'); blade(x0, y + 6, 150, (L ? Math.PI + .06 : -.06) + a, w, col, 'rgba(255,255,255,.22)'); const cx = L ? 84 : 236; glyph(id, cx - 26, y, .95); txt(name, cx + 14, y + .5, { size: name.length > 3 ? 13 : 15, color: '#fff', align: 'center', bold: 1 }); });
  }
  function fishHome() { // 水族箱桌面：每條魚是一個 App
    const d = new Date(); c.shadowColor = 'rgba(0,24,44,.5)'; c.shadowBlur = 14; txt(hm(d), 160, 84, { size: 72, color: '#fff', align: 'center' }); txt(`${d.getMonth() + 1} 月 ${d.getDate()} 日　週${WEEK[d.getDay()]}`, 160, 138, { size: 16, color: '#fff', align: 'center', bold: 1 }); c.shadowColor = 'transparent';
    [3, 4, 5, 6, 7, 8, 9, 10].forEach((n, i) => { const L = i % 2 === 0, dir = i % 4 === 0 || i % 4 === 3 ? 1 : -1, y = 204 + (i >> 1) * 76 + (L ? 0 : 12), [id, name, col, open] = APPS[n], cx = (L ? 82 : 238) + dir * 5 + Math.sin(now * .0011 + i * 1.3) * 3, on = zone(L ? 6 : 164, y - 34, 150, 68, () => push(open()), () => quick(n)), yy = y + Math.sin(now * .0014 + i) * 2.5; fish(cx, yy + 4, 140, dir, 'rgba(0,26,48,.25)', Math.sin(now * .005 + i)); fish(cx, yy, on ? 134 : 140, dir, col, Math.sin(now * .005 + i)); const k = dir > 0 ? -6 : 6; glyph(id, cx + k - 24, yy, .85); txt(name, cx + k + 12, yy + .5, { size: name.length > 2 ? 13 : 15, color: '#fff', align: 'center', bold: 1 }); });
  }
  function boardHome() { // 小站桌面：翻牌看板，每一列是一個 App
    if (now - homeSeen > 200) homeAt = now; homeSeen = now; const d = new Date(), i0 = A.playing(); c.shadowColor = 'rgba(0,20,40,.5)'; c.shadowBlur = 12; txt(hm(d), 160, 74, { size: 66, color: '#fff', align: 'center' }); txt(`${d.getMonth() + 1} 月 ${d.getDate()} 日　週${WEEK[d.getDay()]}`, 160, 122, { size: 16, color: '#fff', align: 'center', bold: 1 }); c.shadowColor = 'transparent';
    rect(40, 134, 5, 20, '#3c454c'); rect(275, 134, 5, 20, '#3c454c'); rect(8, 148, 304, 424, '#0f1417', 10); c.strokeStyle = '#56616a'; c.lineWidth = 2; c.beginPath(); c.roundRect(9, 149, 302, 422, 9); c.stroke(); for (const [s, x, a] of [['月台', 32, 'center'], ['目的地', 62, 'left'], ['備註', 296, 'right']]) txt(s, x, 166, { size: 12.5, color: '#e9b93c', align: a, bold: 1 });
    [3, 4, 5, 6, 7, 8, 9, 10].forEach((n, i) => { const y = 180 + i * 48, [id, name, col, open] = APPS[n], on = zone(10, y, 300, 48, () => push(open()), () => quick(n)); if (on) rect(12, y + 1, 296, 46, 'rgba(255,255,255,.14)', 6); rect(15, y + 6, 36, 36, col, 7); glyph(id, 33, y + 24, .86); [0, 1, 2].forEach(k => flap(name[k] || '', 60 + k * 32, y + 6, 30, 36, i * 2 + k)); const m = { camera: '可拍照', photo: photos.length + ' 張', music: i0 >= 0 ? '播放中' : '停靠中', timer: bg ? ms((bg.end - now) / 1000) : '待命', yard: '最佳 ' + st.best, tune: A.vol.v ? '準點' : '靜音' }[id] || '準點'; rect(166, y + 6, 138, 36, '#1c2226', 3); txt(m, 296, y + 24.5, { size: 16, color: '#ffb347', align: 'right', bold: 1 }); });
  }
  function signHome() { // 夜市桌面：每塊招牌是一個 App
    const d = new Date(); c.shadowColor = 'rgba(0,0,0,.6)'; c.shadowBlur = 12; txt(hm(d), 160, 98, { size: 68, color: '#fff', align: 'center' }); txt(`${d.getMonth() + 1} 月 ${d.getDate()} 日　週${WEEK[d.getDay()]}`, 160, 148, { size: 16, color: '#fff', align: 'center', bold: 1 }); c.shadowColor = 'transparent';
    [3, 4, 5, 6, 7, 8, 9, 10].forEach((n, i) => { const x = 44 + i % 4 * 77.5, y = i < 4 ? 190 : 380; sign(x, y, 66, 166, n, zone(x - 36, y - 6, 72, 178, () => push(APPS[n][3]()), () => quick(n))); });
  }
  function dropHome() { // 水珠桌面：App 是窗上的大水珠，3-2-3 交錯排列
    const d = new Date(); c.shadowColor = 'rgba(0,16,24,.5)'; c.shadowBlur = 14; txt(hm(d), 160, 82, { size: 74, color: '#fff', align: 'center' }); txt(`${d.getMonth() + 1} 月 ${d.getDate()} 日　週${WEEK[d.getDay()]}`, 160, 136, { size: 16, color: '#fff', align: 'center', bold: 1 }); c.shadowColor = 'transparent';
    [[3, 60, 208], [4, 160, 208], [5, 260, 208], [6, 110, 312], [7, 210, 312], [8, 60, 416], [9, 160, 416], [10, 260, 416]].forEach(([n, x, y], i) => {
      const [id, name, col, open] = APPS[n], on = zone(x - 46, y - 42, 92, 98, () => push(open())), r = 35 + Math.sin(now * .0016 + i * 1.3) * .8; c.fillStyle = 'rgba(6,20,28,.3)'; c.beginPath(); c.ellipse(x, y + 4, r, r * 1.02, 0, 0, 7); c.fill(); c.globalAlpha = .82; c.fillStyle = col; c.beginPath(); c.ellipse(x, y, r, r * 1.03, 0, 0, 7); c.fill(); c.globalAlpha = 1;
      const g = c.createRadialGradient(x + 4, y + 20, 2, x, y, r); g.addColorStop(0, 'rgba(255,255,255,.42)'); g.addColorStop(.6, 'rgba(255,255,255,.05)'); g.addColorStop(1, 'rgba(0,16,24,.28)'); c.fillStyle = g; c.beginPath(); c.ellipse(x, y, r, r * 1.03, 0, 0, 7); c.fill(); c.fillStyle = 'rgba(255,255,255,.85)'; c.beginPath(); c.ellipse(x - 14, y - 20, 7, 4, -.6, 0, 7); c.fill(); if (on) { c.fillStyle = 'rgba(255,255,255,.25)'; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); }
      glyph(id, x, y + 1, 1.15); c.shadowColor = 'rgba(0,0,0,.7)'; c.shadowBlur = 8; txt(name, x, y + 49, { size: 13, color: '#fff', align: 'center', bold: 1 }); c.shadowColor = 'transparent';
    });
  }
  function ringHome() { // 環形桌面：App 繞著時鐘排一圈，外圈亮點是秒針
    const cx = 160, cy = 212, d = new Date(), R = 118; c.lineWidth = 1.5; c.strokeStyle = 'rgba(255,255,255,.22)'; c.beginPath(); c.arc(cx, cy, 82, 0, 7); c.stroke(); const s = d.getSeconds() + d.getMilliseconds() / 1000, a = s / 30 * Math.PI - Math.PI / 2;
    c.lineWidth = 3; c.lineCap = 'round'; c.strokeStyle = SUN; c.beginPath(); c.arc(cx, cy, 82, a - .7, a); c.stroke(); c.fillStyle = '#fff'; c.beginPath(); c.arc(cx + Math.cos(a) * 82, cy + Math.sin(a) * 82, 4, 0, 7); c.fill();
    txt(hm(d), cx, cy - 8, { size: 50, color: '#fff', align: 'center' }); txt(`${d.getMonth() + 1} 月 ${d.getDate()} 日　週${WEEK[d.getDay()]}`, cx, cy + 30, { size: 14, color: '#fff', align: 'center', bold: 1 });
    [3, 4, 5, 6, 7, 8, 9, 10].forEach((n, i) => { const q = i / 8 * Math.PI * 2 - Math.PI / 2; appIcon(n, cx + Math.cos(q) * R, cy - 8 + Math.sin(q) * R * 1.12); });
  }
  function tileHome() { // 紙片拼貼桌面：大小不一的色紙，右上角摺起
    const U = 69, G = 8, tile = (cx, cy, w, h, col, n) => { const x = 10 + cx * (U + G), y = 30 + cy * (U + G), W = w * U + (w - 1) * G, H = h * U + (h - 1) * G, F = 15, on = zone(x, y, W, H, () => push(n == null ? timer() : APPS[n][3]())); const path = o => { c.beginPath(); c.moveTo(x + o, y + o); c.lineTo(x + W - F + o, y + o); c.lineTo(x + W + o, y + F + o); c.lineTo(x + W + o, y + H + o); c.lineTo(x + o, y + H + o); c.closePath(); }; path(2.5); c.fillStyle = 'rgba(20,10,30,.28)'; c.fill(); path(0); c.fillStyle = col; c.fill(); return [x, y, W, H, F, on]; };
    const done = ([x, y, W, H, F, on]) => { c.fillStyle = 'rgba(255,255,255,.4)'; c.beginPath(); c.moveTo(x + W - F, y); c.lineTo(x + W, y + F); c.lineTo(x + W - F, y + F); c.fill(); if (on) rect(x, y, W, H, 'rgba(0,0,0,.18)'); };
    const d = new Date(), k = tile(0, 0, 4, 2, SAND); txt(hm(d), 26, 82, { size: 66 }); txt(`${d.getMonth() + 1} 月 ${d.getDate()} 日`, 294, 72, { size: 15, align: 'right', bold: 1 }); txt('星期' + WEEK[d.getDay()], 294, 94, { size: 15, align: 'right', bold: 1, color: CORAL });
    for (let i = 0; i < 24; i++) { const x = 26 + i * 11.2, on = i <= d.getHours(), q = i === d.getHours() ? 13 : 0; c.fillStyle = on ? (i % 2 ? CORAL : '#b83f20') : (i % 2 ? PALE : '#d6cab8'); c.beginPath(); c.moveTo(x, 160 - q); c.lineTo(x + 11.2, 156 - q); c.lineTo(x + 11.2, 140 - q); c.lineTo(x, 144 - q); c.fill(); } done(k);
    const app = (n, cx, cy, w = 1, h = 1) => { const [id, name, col] = APPS[n], t = tile(cx, cy, w, h, col, n), [x, y, W, H] = t; if (n === 3 && photos[0]) { c.save(); c.beginPath(); c.rect(x + 8, y + 18, W - 16, H - 50); c.clip(); c.drawImage(photos[0], x + 8, y - 4, W - 16, (W - 16) * 1.5); c.restore(); } else glyph(id, x + W / 2, y + H / 2 - 8, h > 1 ? 2.3 : 1.05, '#fff', h > 1 ? 1.4 : 2); txt(name, x + W / 2, y + H - 13, { size: h > 1 ? 15 : 12.5, color: '#fff', align: 'center', bold: 1 }); done(t); };
    app(3, 0, 2, 2, 2); app(4, 2, 2); app(5, 3, 2); app(7, 2, 3, 2); [6, 8, 9, 10].forEach((n, i) => app(n, i, 4));
  }
  function sunClock() { // 日照弧線時鐘：太陽（月亮）沿弧線走過一天
    const d = new Date(), h = d.getHours() + d.getMinutes() / 60, day = h >= 6 && h < 18, p = day ? (h - 6) / 12 : ((h + 6) % 24) / 12, a = Math.PI * (1 + p), cx = 160, cy = 176, r = 118;
    c.lineWidth = 2; c.setLineDash([1, 7]); c.lineCap = 'round'; c.strokeStyle = 'rgba(255,255,255,.65)'; c.beginPath(); c.arc(cx, cy, r, Math.PI, 0); c.stroke(); c.setLineDash([]); c.lineWidth = 3; c.strokeStyle = day ? SUN : '#dfe7f5'; c.beginPath(); c.arc(cx, cy, r, Math.PI, a); c.stroke();
    const x = cx + Math.cos(a) * r, y = cy + Math.sin(a) * r, g = c.createRadialGradient(x, y, 2, x, y, 30); g.addColorStop(0, day ? 'rgba(255,214,120,.9)' : 'rgba(225,235,255,.7)'); g.addColorStop(1, 'transparent'); rect(x - 30, y - 30, 60, 60, g); c.fillStyle = day ? SUN : '#eef3ff'; c.beginPath(); c.arc(x, y, 10, 0, 7); c.fill();
    c.shadowColor = 'rgba(0,20,30,.45)'; c.shadowBlur = 18; txt(hm(d), cx, 146, { size: 62, color: '#fff', align: 'center' }); txt(`${d.getMonth() + 1} 月 ${d.getDate()} 日　週${WEEK[d.getDay()]}`, cx, 192, { size: 16, color: '#fff', align: 'center', bold: 1 }); c.shadowColor = 'transparent';
  }
  function side() {
    rect(16, 46, 288, 108, 'rgba(10,32,38,.62)', 12); const i = Math.max(0, A.playing()), on = A.playing() >= 0; zone(16, 46, 190, 108, () => push(music())); txt(on ? '正在播放' : '音樂', 32, 70, { size: 13, color: SUN, bold: 1 }); txt(A.TUNES[i].name, 32, 98, { size: 21, color: '#fff', bold: 1 }); for (let n = 0; n < 24; n++) { const h = on ? 3 + 13 * Math.abs(Math.sin(now * .005 + n)) : 2; rect(32 + n * 6.6, 140 - h, 4, h, 'rgba(255,255,255,.7)', 1); } button(on ? '暫停' : '播放', 222, 82, 66, 38, () => on ? A.stop() : A.play(i), { bg: CORAL });
    rect(16, 168, 288, 226 + E, 'rgba(10,32,38,.62)', 12); if (photos[0]) { c.save(); c.beginPath(); c.roundRect(28, 180, 264, 202 + E, 8); c.clip(); c.drawImage(photos[0], 28, 82, 264, 264 * TH / TW); c.restore(); } else { glyph('camera', 160, 262, 2.2, 'rgba(255,255,255,.8)', 1.4); txt('還沒有照片，點這裡拍一張', 160, 318, { color: '#fff', align: 'center', size: 14 }); } zone(16, 168, 288, 226 + E, () => push(photos[0] ? gallery() : camera()));
  }
  const drawer = () => ({ draw() { backdrop(); rect(0, 0, TW, TH, 'rgba(9,28,34,.82)'); status(); txt('全部 App', 18, 46, { size: 20, color: '#fff', bold: 1 }); APPS.forEach((_, i) => appIcon(i, 56 + i % 3 * 104, 104 + (i / 3 | 0) * 98)); } });
  const unlock = () => { locked = false; stack = [homeScreen]; A.tone(523, .12, { type: 'triangle' }); A.tone(784, .16, { type: 'triangle', at: .09 }); };
  function touchHint() { const t = (now - fp) / 900; if (t < 1.2) { rect(100, 250, 120, 120, 'rgba(16,36,43,.78)', 16); c.lineCap = 'round'; c.lineWidth = 4; for (let i = 0; i < 4; i++) { c.strokeStyle = 'rgba(255,255,255,.25)'; c.beginPath(); c.arc(160, 316, 10 + i * 10, Math.PI * 1.08, Math.PI * 1.92); c.stroke(); c.strokeStyle = SUN; c.beginPath(); c.arc(160, 316, 10 + i * 10, Math.PI * 1.08, Math.PI * (1.08 + .84 * Math.min(1, t))); c.stroke(); } txt('請按住', 160, 346, { size: 13, color: '#fff', align: 'center', bold: 1 }); } }
  let fog, last = null; function fogLock() { // 擦掉窗上的霧氣解鎖
    const F = () => fog.getContext('2d'), mist = a => { const g = F(); g.globalCompositeOperation = 'source-over'; g.fillStyle = `rgba(206,220,222,${a})`; g.fillRect(0, 0, TW, TH); }; if (!fog) { fog = document.createElement('canvas'); fog.width = TW; fog.height = TH; } F().clearRect(0, 0, TW, TH); mist(.8); lockY = 0;
    const wipe = (x, y) => { const g = F(); g.globalCompositeOperation = 'destination-out'; g.lineWidth = 58; g.lineCap = 'round'; g.filter = 'blur(5px)'; g.beginPath(); g.moveTo(last[0], last[1]); g.lineTo(x + .1, y); g.stroke(); g.filter = 'none'; lockY += Math.hypot(x - last[0], y - last[1]); last = [x, y]; };
    return { lock: true, down(x, y) { last = [x, y]; wipe(x, y); }, move(x, y) { last && wipe(x, y); }, up() { last = null; if (lockY > 200) unlock(); else lockY = 0; }, draw() {
      if (!last) mist(.02); if (wall) backdrop(); else rain(); c.drawImage(fog, 0, 0); const d = new Date(); status(); c.shadowColor = 'rgba(0,30,40,.55)'; c.shadowBlur = 16; txt(hm(d), 160, 124, { size: 78, color: '#fff', align: 'center' }); txt(`${d.getMonth() + 1} 月 ${d.getDate()} 日　週${WEEK[d.getDay()]}`, 160, 180, { size: 17, color: '#fff', align: 'center', bold: 1 }); c.shadowColor = 'transparent';
      const q = Math.min(1, lockY / 200); rect(110, TH - 70, 100, 4, 'rgba(16,36,43,.35)', 2); if (q) rect(110, TH - 70, 100 * q, 4, '#fff', 2); rect(50, TH - 54, 220, 30, 'rgba(16,36,43,.72)', 15); txt(spec.touchId ? '擦掉霧氣，或按住 Home 鍵' : '擦掉霧氣，解鎖手機', 160, TH - 38.5, { size: 15, color: '#fff', align: 'center', bold: 1 });
      touchHint();
    } };
  }
  const bloomLock = () => ({ // 按住花苞往外拉，花開就解鎖
    lock: true, down(x, y) { this.o = Math.hypot(x - 160, y - (TH - 210)) < 75 ? [x, y] : null; }, move(x, y) { if (this.o) lockY = Math.min(170, Math.hypot(x - this.o[0], y - this.o[1])); }, up() { this.o = null; if (lockY > 105) unlock(); },
    draw() {
      if (!this.o && lockY) lockY = lockY < 1 ? 0 : lockY * .85; backdrop(); status(); const d = new Date(), q = Math.min(1, lockY / 105), y = TH - 210; c.shadowColor = 'rgba(0,30,20,.45)'; c.shadowBlur = 14; txt(hm(d), 160, 112, { size: 78, color: '#fff', align: 'center' }); txt(`${d.getMonth() + 1} 月 ${d.getDate()} 日　週${WEEK[d.getDay()]}`, 160, 168, { size: 17, color: '#fff', align: 'center', bold: 1 }); c.shadowColor = 'transparent';
      c.strokeStyle = '#173d2e'; c.lineWidth = 6; c.lineCap = 'round'; c.beginPath(); c.moveTo(160, TH); c.quadraticCurveTo(150, TH - 90, 160, y); c.stroke(); blade(156, TH - 96, 66, -.5, 15, '#2b6d53', 'rgba(255,255,255,.15)'); blade(156, TH - 116, 62, Math.PI + .5, 14, '#1f5a48', 'rgba(255,255,255,.15)'); const g = c.createRadialGradient(160, y, 8, 160, y, 120); g.addColorStop(0, `rgba(255,220,190,${.25 + .5 * q})`); g.addColorStop(1, 'transparent'); rect(40, y - 120, 240, 240, g); flower(160, y, 78 + 14 * q + Math.sin(now * .002) * 2, q, '#e07a8c');
      rect(42, TH - 54, 236, 30, 'rgba(16,40,30,.78)', 15); txt(spec.touchId ? '把花苞往外拉，或按住 Home 鍵' : '把花苞往外拉，解鎖手機', 160, TH - 38.5, { size: 14.5, color: '#fff', align: 'center', bold: 1 }); touchHint();
    },
  });
  const cordLock = () => ({ // 把燈繩往下拉，點亮水族箱就解鎖
    lock: true, down(x, y) { this.o = Math.abs(x - 160) < 52 && Math.abs(y - 330 - lockY) < 62 ? y - lockY : null; }, move(x, y) { if (this.o != null) lockY = clamp(y - this.o, 0, 120); }, up() { this.o = null; if (lockY > 80) unlock(); },
    draw() {
      if (this.o == null && lockY) lockY = lockY < 1 ? 0 : lockY * .8; const q = Math.min(1, lockY / 80), y = 330 + lockY, d = new Date(); if (wall) { backdrop(); rect(0, 0, TW, TH, `rgba(3,14,28,${.5 * (1 - q)})`); } else tank(.12 + .88 * q); status();
      txt(hm(d), 160, 104, { size: 78, color: '#fff', align: 'center' }); txt(qi ? `充電中　${bat | 0}%` : `${d.getMonth() + 1} 月 ${d.getDate()} 日　週${WEEK[d.getDay()]}`, 160, 160, { size: 17, color: '#fff', align: 'center', bold: 1 });
      if (q) { c.fillStyle = grad(236, TH, `rgba(255,226,150,${.5 * q})`, 'rgba(255,226,150,0)'); c.beginPath(); c.moveTo(118, 238); c.lineTo(202, 238); c.lineTo(330, TH); c.lineTo(-10, TH); c.fill(); }
      c.strokeStyle = '#e9d9ad'; c.lineWidth = 2; c.beginPath(); c.moveTo(160, 236); c.lineTo(160, y - 12); c.stroke(); c.fillStyle = '#d9543f'; c.beginPath(); c.moveTo(140, 200); c.lineTo(180, 200); c.lineTo(206, 238); c.lineTo(114, 238); c.fill(); c.fillStyle = q > .5 ? '#fff3cf' : '#8f4a40'; c.beginPath(); c.ellipse(160, 238, 46, 5, 0, 0, 7); c.fill();
      const b = this.o == null ? Math.sin(now * .003) * 3 : 0; c.fillStyle = SUN; c.beginPath(); c.arc(160, y + b, 17, 0, 7); c.fill(); c.strokeStyle = '#7a4a1c'; c.lineWidth = 3; c.lineCap = c.lineJoin = 'round'; c.beginPath(); c.moveTo(153, y + b - 3); c.lineTo(160, y + b + 4); c.lineTo(167, y + b - 3); c.stroke();
      rect(42, TH - 54, 236, 30, 'rgba(6,28,46,.78)', 15); txt(spec.touchId ? '把燈繩往下拉，或按住 Home 鍵' : '把燈繩往下拉，解鎖手機', 160, TH - 38.5, { size: 14.5, color: '#fff', align: 'center', bold: 1 }); touchHint();
    },
  });
  let openAt = -1e5, openY = 0; const shutterLock = () => ({ // 把鐵捲門往上推；辨識到臉才會解鎖（只有動畫，不開相機）
    lock: true, t: null, get ready() { return !spec.faceId || (this.t != null && now - this.t > 900); }, down(x, y) { this.o = y; }, move(x, y) { if (this.o != null) lockY = clamp(this.o - y, 0, TH); }, up() { this.o = null; if (lockY > 110) this.open(); }, open() { if (!this.ready) return; openAt = now; openY = lockY; unlock(); },
    draw() {
      this.t ??= now; if (this.o == null && lockY) lockY = lockY < 1 ? 0 : lockY * .8; if (lockY) backdrop(); shutter(TH - lockY); status(); const q = Math.min(1, (now - this.t) / 900), y = 234 - lockY; rect(132, y, 56, 34, 'rgba(20,26,32,.7)', 17); c.strokeStyle = q < 1 ? '#fff' : SUN; c.lineWidth = 2.6; c.lineCap = 'round'; c.beginPath(); c.arc(160 + (q < 1 ? 0 : 5), y + 14, 5, Math.PI, 0); c.stroke(); rect(152, y + 14, 16, 11, q < 1 ? '#fff' : SUN, 3); if (q < 1) { c.strokeStyle = SUN; c.beginPath(); c.arc(160, y + 17, 23, -Math.PI / 2, -Math.PI / 2 + q * Math.PI * 2); c.stroke(); }
      c.globalAlpha = Math.max(0, 1 - lockY / 90); rect(56, TH - 66, 208, 30, 'rgba(20,26,32,.8)', 15); txt(q < 1 ? '辨識中…' : '把鐵捲門往上推', 160, TH - 50.5, { size: 15, color: '#fff', align: 'center', bold: 1 }); c.globalAlpha = 1;
    },
  });
  const gateLock = () => Object.assign(shutterLock(), { draw() { // 把車票推進閘口；驗票完成（臉部辨識動畫）才會通過
    this.t ??= now; if (this.o == null && lockY) lockY = lockY < 1 ? 0 : lockY * .8; backdrop(); status(); const d = new Date(), ok = this.ready, top = 420 - Math.min(lockY, 200), S0 = 334; c.shadowColor = 'rgba(0,20,40,.45)'; c.shadowBlur = 12; txt(hm(d), 160, 112, { size: 80, color: '#fff', align: 'center' }); txt(qi ? `充電中　${bat | 0}%` : `${d.getMonth() + 1} 月 ${d.getDate()} 日　週${WEEK[d.getDay()]}`, 160, 172, { size: 18, color: '#fff', align: 'center', bold: 1 }); c.shadowColor = 'transparent';
    rect(54, 262, 212, 96, '#dfe3e4', 16); rect(54, 262, 212, 96, grad(262, 358, 'rgba(255,255,255,.5)', 'rgba(255,255,255,0)', 'rgba(0,0,0,.16)'), 16); rect(76, 278, 124, 30, '#18222a', 6); txt(ok ? '請通過' : '驗票中…', 138, 293.5, { size: 16, color: ok ? '#7fe0a4' : '#ffb347', align: 'center', bold: 1 }); c.fillStyle = ok ? '#3fc27a' : '#e2543c'; c.beginPath(); c.arc(228, 293, 13, 0, 7); c.fill(); c.fillStyle = 'rgba(255,255,255,.5)'; c.beginPath(); c.arc(224, 289, 4, 0, 7); c.fill(); rect(82, S0 - 5, 156, 10, '#0d1215', 5);
    c.save(); c.beginPath(); c.rect(0, S0, TW, TH - S0); c.clip(); c.shadowColor = 'rgba(0,0,0,.4)'; c.shadowBlur = 14; rect(92, top, 136, 176, '#f6e8c8', 6); c.shadowColor = 'transparent'; for (let i = 0; i < 8; i++) for (let k = 0; k < 6; k++) { c.fillStyle = 'rgba(207,90,60,.10)'; c.beginPath(); c.arc(103 + k * 23, top + 14 + i * 22, 7, 0, 7); c.fill(); } rect(92, top + 12, 136, 24, '#cf5a3c'); txt('單程車票', 160, top + 24.5, { size: 15, color: '#fff', align: 'center', bold: 1 }); txt('今天', 160, top + 62, { size: 23, align: 'center', bold: 1 }); c.strokeStyle = CORAL; c.lineWidth = 2.5; c.lineCap = c.lineJoin = 'round'; c.beginPath(); c.moveTo(160, top + 80); c.lineTo(160, top + 96); c.moveTo(154, top + 90); c.lineTo(160, top + 96); c.lineTo(166, top + 90); c.stroke(); txt('明天', 160, top + 116, { size: 23, align: 'center', bold: 1 }); txt(`${d.getFullYear()}.${pad(d.getMonth() + 1)}.${pad(d.getDate())}　當日有效`, 160, top + 153, { size: 11.5, align: 'center' }); c.restore();
    c.globalAlpha = Math.max(0, 1 - lockY / 90); rect(50, TH - 48, 220, 30, 'rgba(18,34,46,.82)', 15); txt('把車票往上推進閘口', 160, TH - 32.5, { size: 15, color: '#fff', align: 'center', bold: 1 }); c.globalAlpha = 1;
  } });
  const lockScreen = () => ST ? gateLock() : NM ? shutterLock() : TK ? cordLock() : RN ? fogLock() : GD ? bloomLock() : ({ // 解鎖：把太陽拖過地平線
    lock: true, down(x, y) { this.hold = Math.hypot(x - 160, y - (392 - lockY)) < 60; }, move(x, y) { if (this.hold) lockY = clamp(392 - y, 0, 230); }, up() { if (lockY > 120) unlock(); this.hold = false; },
    draw() {
      if (!this.hold && lockY) lockY = lockY < 1 ? 0 : lockY * .82; const y = 392 - lockY; if (AU) return starLock(y); if (PA) return paperLock(y); if (wall) backdrop(); else rect(0, 0, TW, TH, grad(0, 340, '#17324a', lockY > 60 ? '#e58d68' : '#6a6f8c', '#ffd49a'));
      const g = c.createRadialGradient(160, y, 10, 160, y, 120); g.addColorStop(0, 'rgba(255,220,140,.75)'); g.addColorStop(1, 'transparent'); rect(0, y - 120, TW, 240, g); c.fillStyle = SUN; c.beginPath(); c.arc(160, y, 32, 0, 7); c.fill();
      [['#2c6f7a', 372], ['#1b5160', 404], ['#123a48', 440]].forEach(([f, b], i) => { c.fillStyle = f; c.globalAlpha = i ? 1 : .8; c.beginPath(); c.moveTo(0, TH); for (let x = 0; x <= TW; x += 5) c.lineTo(x, b + Math.sin(x * .028 + now * .0008 + i * 2) * 6); c.lineTo(TW, TH); c.fill(); }); c.globalAlpha = 1;
      status(); const d = new Date(); txt(hm(d), 160, 108, { size: 68, color: '#fff', align: 'center' }); txt(`${d.getMonth() + 1} 月 ${d.getDate()} 日　週${WEEK[d.getDay()]}`, 160, 158, { size: 16, color: '#fff', align: 'center' });
      c.globalAlpha = .6 + .35 * Math.sin(now * .003); txt('把太陽往上拖，解鎖手機', 160, 455, { size: 15, color: '#fff', align: 'center', bold: 1 }); c.globalAlpha = 1;
    },
  });

  function paperLock(y) { // 整張紙蓋住桌面，捏著圓標往上掀
    backdrop(); const e = y + 52, d = new Date(); c.shadowColor = 'rgba(20,10,30,.55)'; c.shadowBlur = 26; rect(0, 0, TW, e, SAND); c.shadowColor = 'transparent'; rect(0, e - 26, TW, 26, grad(e - 26, e, 'rgba(120,96,80,0)', 'rgba(120,96,80,.28)', 'rgba(255,255,255,.9)')); c.strokeStyle = 'rgba(120,96,80,.13)'; c.lineWidth = 1; for (const x of [107, 213]) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, e); c.stroke(); }
    c.save(); c.beginPath(); c.rect(0, 0, TW, e); c.clip(); txt(hm(d), 160, 108, { size: 72, align: 'center' }); txt(`${d.getMonth() + 1} 月 ${d.getDate()} 日　星期${WEEK[d.getDay()]}`, 160, 160, { size: 16, align: 'center', bold: 1, color: CORAL }); const b = Math.sin(now * .0016) * 4; [[-46, 0, -6, -22, 0, 14, '#d94f2b'], [46, -30, -6, -22, 0, 14, '#ff8a5c'], [0, 14, -6, -22, 22, 24, '#b83f20'], [-46, 0, -62, -14, -34, 6, '#ffb84a']].forEach(([x1, y1, x2, y2, x3, y3, f]) => { c.fillStyle = f; c.beginPath(); c.moveTo(160 + x1, 262 + y1 + b); c.lineTo(160 + x2, 262 + y2 + b); c.lineTo(160 + x3, 262 + y3 + b); c.fill(); }); c.restore();
    c.fillStyle = CORAL; c.beginPath(); c.arc(160, y, 26, 0, 7); c.fill(); c.strokeStyle = '#fff'; c.lineWidth = 3; c.lineCap = c.lineJoin = 'round'; for (const o of [-5, 4]) { c.beginPath(); c.moveTo(151, y + o + 4); c.lineTo(160, y + o - 4); c.lineTo(169, y + o + 4); c.stroke(); } rect(66, 449, 188, 28, 'rgba(36,29,51,.82)', 14); txt('把紙往上掀，解鎖手機', 160, 463.5, { size: 15, color: '#fff', align: 'center', bold: 1 }); status(true);
  }
  function starLock(y) { // 把星星往上拉，極光隨之變亮
    if (wall) backdrop(); else aurora(lockY / 420); status(); const d = new Date(); txt(hm(d), 160, 108, { size: 68, color: '#fff', align: 'center' }); txt(`${d.getMonth() + 1} 月 ${d.getDate()} 日　週${WEEK[d.getDay()]}`, 160, 158, { size: 16, color: '#fff', align: 'center' });
    for (let i = 0; i < 5; i++) { const q = 392 - i * 30, on = q >= y; c.fillStyle = on ? SUN : 'rgba(255,255,255,.35)'; c.beginPath(); c.arc(160, q, on ? 4 : 2.5, 0, 7); c.fill(); }
    const g = c.createRadialGradient(160, y, 4, 160, y, 58); g.addColorStop(0, 'rgba(160,255,215,.75)'); g.addColorStop(1, 'transparent'); rect(100, y - 60, 120, 120, g); c.save(); c.translate(160, y); c.rotate(lockY * .012); c.fillStyle = '#fff'; c.beginPath(); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, q = i % 2 ? 8 : 25; c.lineTo(Math.sin(a) * q, -Math.cos(a) * q); } c.fill(); c.restore();
    c.globalAlpha = .65 + .35 * Math.sin(now * .003); txt('把星星往上拉，解鎖手機', 160, 455, { size: 15, color: '#fff', align: 'center', bold: 1 }); c.globalAlpha = 1;
  }

  // ---------- 電話與訊息 ----------
  function dialer() {
    let n = ''; const PAD = '123456789*0#', SUB = ['', 'ABC', 'DEF', 'GHI', 'JKL', 'MNO', 'PQRS', 'TUV', 'WXYZ', '', '+', ''], add = k => { if (n.length < 16) n += k; A.dtmf(k); };
    return {
      key(k) { if (/^[0-9*#]$/.test(k)) add(k); else if (k === 'c') n = n.slice(0, -1); else if (k === 'ok' && n) call(n); },
      draw() {
        rect(0, 0, TW, TH, SAND); header('電話', ['記錄', () => push(callLog())]); txt(n || '輸入號碼', 20, 104, { size: n.length > 12 ? 24 : 31, color: n ? INK : '#a49b87', max: 240 }); if (n) button('刪除', 262, 86, 46, 36, () => { n = n.slice(0, -1); }, { bg: PALE, color: INK, size: 13 });
        [...PAD].forEach((k, i) => { const x = 8 + i % 3 * 102, y = 142 + (i / 3 | 0) * (66 + E / 4), on = zone(x, y, 100, 62 + E / 4, () => add(k)); rect(x + 2, y + 2, 96, 58 + E / 4, on ? '#f1b7a4' : CARD, 10); txt(k, x + 50, y + E / 8 + (SUB[i] ? 25 : 32), { size: 27, align: 'center' }); txt(SUB[i], x + 50, y + 47 + E / 8, { size: 10.5, align: 'center', color: '#7b7566', bold: 1 }); });
        button('撥號', 10, 412 + E, 300, 56, () => n && call(n), { bg: n ? '#2f8f6b' : '#a9bcae', size: 19, r: 12 });
      },
    };
  }
  const nameOf = n => (contacts.find(e => e[1].replace(/-/g, '') === n.replace(/-/g, '')) || [n])[0];
  function call(num, incoming) {
    const who = nameOf(num); let state = incoming ? 'in' : 'out', t0 = now, next = 0, at = 0, spk = false, mute = false; log.unshift({ who, num, dir: incoming ? '來電' : '撥出', t: hm(new Date()) });
    const hang = () => { if (state === 'end') return; A.stop(); if (state === 'in') log[0].dir = '未接'; state = 'end'; at = now; A.tone(420, .18); }, self = {
      modal: true, enter() { if (incoming) A.play(st.ring); }, leave() { A.stop(); }, get ringing() { return state === 'in'; }, hang, hush: () => A.stop(),
      draw() {
        if (state === 'out') { if (now > next) { A.tone(425, 1, { g: .06 }); next = now + 3000; } if (now - t0 > 5000) { state = 'on'; at = now; } } if (state === 'in' && now - t0 > 25000) hang(); if (state === 'end' && now - at > 1200) { const i = stack.indexOf(self); stack.splice(i, 1); A.stop(); if (!stack.length) stack = [locked ? lockScreen() : homeScreen]; return; }
        rect(0, 0, TW, TH, grad(0, TH, DEEP, TEAL, DUSK)); status(); const p = state === 'in' || state === 'out' ? now / 1100 % 1 : 0; for (const q of [p, (p + .5) % 1]) if (p) { c.globalAlpha = (1 - q) * .5; pebble(160, 170 + E / 2, 52 + q * 50, 2, '#fff'); } c.globalAlpha = 1; pebble(160, 170 + E / 2, 52, 2, SUN); txt(who[0], 160, 172 + E / 2, { size: 46, align: 'center', bold: 1 });
        txt(who, 160, 262 + E / 2, { size: 27, color: '#fff', align: 'center', bold: 1 }); txt(state === 'in' ? '來電　' + num : state === 'out' ? '撥號中…' : state === 'on' ? ms((now - at) / 1000) : '通話結束', 160, 292 + E / 2, { color: '#fff', align: 'center' });
        if (state === 'in') { button('拒接', 16, 396 + E, 138, 58, hang, { bg: '#b33a2c', size: 19, r: 14 }); button('接聽', 166, 396 + E, 138, 58, () => { A.stop(); state = 'on'; at = now; }, { bg: '#2f8f6b', size: 19, r: 14 }); }
        else if (state !== 'end') { button('擴音', 16, 334 + E, 138, 44, () => { spk = !spk; }, { bg: spk ? SUN : 'rgba(255,255,255,.18)', color: spk ? INK : '#fff' }); button('靜音', 166, 334 + E, 138, 44, () => { mute = !mute; }, { bg: mute ? SUN : 'rgba(255,255,255,.18)', color: mute ? INK : '#fff' }); button('結束通話', 16, 396 + E, 288, 58, hang, { bg: '#b33a2c', size: 19, r: 14 }); }
      },
    }; push(self);
  }
  const COLS = ['#8a6bb0', '#2f8f6b', '#d9774a', '#3c6e9e', '#b8892f', '#c25a72'];
  const callLog = () => rows('通話記錄', () => log.map((e, i) => ({ label: e.who, sub: e.dir + '　' + e.t, color: COLS[i % 6], go: () => call(e.num) })), { empty: '還沒有通話' });
  const people = () => rows('聯絡人', () => contacts.map(([a, b], i) => ({ label: a, sub: b, color: COLS[i % 6], go: () => push(rows(a, () => [{ label: '撥打電話', sub: b, go: () => call(b) }, { label: '傳送訊息', go: () => openChat(a) }])) })));
  const chatList = () => rows('訊息', () => chats.map((q, i) => ({ label: q.who, sub: q.m[q.m.length - 1][1], color: COLS[i % 6], bold: q.n, value: q.n ? '新 ' + q.n : null, go: () => openChat(q.who) })), { h: 64, act: ['新增', () => push(people())] });
  function openChat(who) {
    let q = chats.find(e => e.who === who); if (!q) chats.unshift(q = { who, n: 0, m: [] }); let s = '', up = true, num = false;
    const type = k => { if (s.length < 80) s += up ? k.toUpperCase() : k; up = false; }, send = () => { if (!s.trim()) return; q.m.push([1, s.trim()]); s = ''; up = true; A.tone(880, .08); setTimeout(() => { if (power !== 'on') return; q.m.push([0, ['好喔，等等見！', '哈哈收到', '晚點打給你', '我也這麼想'][Math.random() * 4 | 0]]); if (top() !== scr) { q.n++; say('新訊息：' + who); } A.tone(660, .12, { type: 'triangle' }); A.tone(990, .14, { type: 'triangle', at: .1 }); }, 4500); };
    const scr = {
      key(k) { if (k === 'c') s = s.slice(0, -1); else if (k === 'ok') send(); else if (/^\d$/.test(k)) type(k); },
      draw() {
        q.n = 0; rect(0, 0, TW, TH, SAND); c.save(); c.beginPath(); c.rect(0, 68, TW, 192 + E); c.clip(); let y = 252 + E; for (let i = q.m.length - 1; i >= 0 && y > 60; i--) { const [me, t] = q.m[i], L = wrap(t, 196), w = Math.max(...L.map(l => c.measureText(l).width)) + 24, h = L.length * 20 + 14, x = me ? 308 - w : 12; y -= h; rect(x, y, w, h, me ? '#bfe0d2' : CARD, 10); L.forEach((l, n) => txt(l, x + 12, y + 17 + n * 20)); y -= 8; } c.restore(); header(who);
        rect(8, 264 + E, 232, 34, '#fff', 8); const v = s + (now % 900 < 450 ? '|' : ''); c.save(); c.beginPath(); c.rect(12, 264 + E, 224, 34); c.clip(); c.font = `400 15px ${FONT}`; txt(v || '輸入訊息', 16 - Math.max(0, c.measureText(v).width - 212), 281.5 + E, { color: v ? INK : '#a49b87' }); c.restore(); button('傳送', 246, 264 + E, 66, 34, send, { bg: CORAL });
        rect(0, 304 + E, TW, 176, KEYB); (num ? ['1234567890', '-/:;()&@"', '.,?!\'#%'] : ['qwertyuiop', 'asdfghjkl', 'zxcvbnm']).forEach((r, j) => { const x0 = (TW - r.length * 31.6) / 2; [...r].forEach((k, i) => { const x = x0 + i * 31.6, yy = 308 + E + j * 43, on = zone(x, yy, 31.6, 43, () => type(k)); rect(x + 1.6, yy + 2, 28.4, 38, on ? '#f1b7a4' : CARD, 6); txt(up ? k.toUpperCase() : k, x + 15.8, yy + 21.5, { size: 19, align: 'center' }); if (on) { rect(x - 5, yy - 42, 42, 42, CARD, 8); txt(up ? k.toUpperCase() : k, x + 16, yy - 21, { size: 27, align: 'center' }); } }); });
        button('⇧', 3, 396 + E, 42, 38, () => { up = !up; }, { bg: up ? SUN : KEYD, color: INK, size: 19, r: 6 }); button('⌫', 275, 396 + E, 42, 38, () => { s = s.slice(0, -1); }, { bg: KEYD, color: INK, size: 17, r: 6 }); button(num ? 'abc' : '123', 3, 439 + E, 58, 38, () => { num = !num; }, { bg: KEYD, color: INK, r: 6 }); button('空白', 64, 439 + E, 192, 38, () => type(' '), { bg: CARD, color: INK, r: 6 }); button('。', 259, 439 + E, 58, 38, () => type('。'), { bg: KEYD, color: INK, r: 6 });
      },
    }; push(scr);
  }

  // ---------- 相機與相簿 ----------
  let video, stream; const stopCam = () => { stream && stream.getTracks().forEach(t => t.stop()); stream = video = null; };
  function harbor(g, z) { // 示範景：午後小港
    g.save(); g.translate(160, 240 + E / 2); g.scale(z, z); g.translate(-160, -240); const q = g.createLinearGradient(0, 0, 0, 290); q.addColorStop(0, '#69aeca'); q.addColorStop(1, '#f6e6c4'); g.fillStyle = q; g.fillRect(0, -E, TW, TH + E); g.fillStyle = 'rgba(255,255,255,.75)'; for (let i = 0; i < 3; i++) { const x = (i * 140 + now * .006) % 420 - 60; g.beginPath(); g.ellipse(x, 70 + i * 34, 40, 9, 0, 0, 7); g.ellipse(x - 8, 62 + i * 34, 20, 12, 0, 0, 7); g.fill(); }
    g.fillStyle = '#7e9f86'; g.beginPath(); g.moveTo(0, 290); g.quadraticCurveTo(70, 200, 170, 262); g.quadraticCurveTo(250, 226, 320, 276); g.lineTo(320, 292); g.lineTo(0, 292); g.fill(); [['#d9694f', 20, 40], ['#f0dcb4', 62, 54], ['#5f93a8', 106, 36], ['#e3a84f', 146, 48]].forEach(([k, x, h]) => { g.fillStyle = k; g.fillRect(x, 288 - h, 36, h); g.fillStyle = '#6b4a3b'; g.beginPath(); g.moveTo(x - 4, 288 - h); g.lineTo(x + 18, 272 - h); g.lineTo(x + 40, 288 - h); g.fill(); g.fillStyle = 'rgba(40,50,60,.6)'; g.fillRect(x + 7, 298 - h, 8, 9); g.fillRect(x + 21, 298 - h, 8, 9); });
    g.fillStyle = '#3d8294'; g.fillRect(0, 288, TW, 200 + E); g.strokeStyle = 'rgba(255,255,255,.35)'; g.lineWidth = 2; for (let i = 0; i < 14; i++) { const y = 300 + i * 13, x = i * 97 % 300 + 8 * Math.sin(now * .001 + i); g.beginPath(); g.moveTo(x, y); g.lineTo(x + 18 + i * 2, y); g.stroke(); }
    const b = Math.sin(now * .0015) * 3; g.save(); g.translate(214, 372 + b); g.rotate(b * .008); g.fillStyle = '#fff6e6'; g.beginPath(); g.moveTo(-54, 0); g.lineTo(58, 0); g.lineTo(38, 25); g.lineTo(-38, 25); g.fill(); g.fillStyle = CORAL; g.fillRect(-54, 0, 112, 6); g.fillStyle = '#f0dcb4'; g.fillRect(-22, -24, 38, 24); g.strokeStyle = '#5c4334'; g.lineWidth = 3; g.beginPath(); g.moveTo(24, 0); g.lineTo(24, -66); g.stroke(); g.fillStyle = SUN; g.beginPath(); g.moveTo(26, -64); g.lineTo(48, -55); g.lineTo(26, -46); g.fill(); g.restore(); g.restore();
  }
  const view = (g, z) => { if (video && video.videoWidth) { const vw = video.videoWidth, vh = video.videoHeight, k = Math.min(vw / TW, vh / TH) / z, w = TW * k, h = TH * k; g.drawImage(video, (vw - w) / 2, (vh - h) / 2, w, h, 0, 0, TW, TH); } else harbor(g, z); };
  function camera() {
    let z = 1, flash = false, shot = -1e4, f = [160, 220, -1e4], open = true, busy = false;
    const snap = () => { if (busy) return; busy = true; f[2] = now; if (flash) hw.light(true); setTimeout(() => { busy = false; hw.light(torch); if (!open) return; A.shutter(); shot = now; const p = document.createElement('canvas'); p.width = 640; p.height = TH * 2; const g = p.getContext('2d'); g.scale(2, 2); view(g, z); photos.unshift(p); }, 420); };
    return {
      leave() { open = false; stopCam(); hw.light(torch); }, key(k) { if (k === 'cam' || k === 'ok') snap(); }, vol(d) { z = clamp(z + d * .25, 1, 3); }, menu: () => { flash = !flash; },
      draw() {
        view(c, z); zone(0, 40, TW, 350 + E, (x, y) => { f = [x, y, now]; A.tone(1900, .05, { at: .25 }); }); const q = now - f[2]; if (q < 1500) { const r = q < 300 ? 44 - q / 15 : 24; c.strokeStyle = q > 300 ? '#a6f58f' : '#fff'; c.lineWidth = 2; c.beginPath(); c.arc(f[0], f[1], r, 0, 7); c.stroke(); c.beginPath(); c.arc(f[0], f[1], 2, 0, 7); c.stroke(); }
        rect(0, 0, TW, 40, 'rgba(8,20,24,.6)'); txt(spec.mp + ' MP　' + z.toFixed(1) + 'x', 160, spec.island ? 28 : 20, { color: '#fff', align: 'center', size: 13 }); button(flash ? '閃光開' : '閃光關', 6, 6, 68, 28, () => { flash = !flash; }, { bg: flash ? SUN : 'rgba(255,255,255,.18)', color: flash ? INK : '#fff', size: 13 });
        button(video ? '示範景' : '真實鏡頭', 236, 6, 78, 28, () => { if (video) return stopCam(); if (!navigator.mediaDevices) return say('無法使用真實鏡頭'); navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } }).then(s => { if (!open) return s.getTracks().forEach(t => t.stop()); stream = s; video = document.createElement('video'); video.muted = video.playsInline = true; video.srcObject = s; video.play(); }).catch(() => say('未取得鏡頭權限')); }, { bg: 'rgba(255,255,255,.18)', size: 13 });
        rect(0, 392 + E, TW, 88, 'rgba(8,20,24,.6)'); const on = zone(116, 392 + E, 88, 88, snap); c.lineWidth = 4; c.strokeStyle = '#fff'; c.beginPath(); c.arc(160, 436 + E, 32, 0, 7); c.stroke(); c.fillStyle = on || busy ? SUN : CORAL; c.beginPath(); c.arc(160, 436 + E, on ? 22 : 25, 0, 7); c.fill(); if (photos[0]) { c.drawImage(photos[0], 0, 160, 640, 640, 20, 412 + E, 48, 48); c.strokeStyle = '#fff'; c.lineWidth = 2; c.strokeRect(20, 412 + E, 48, 48); zone(12, 400 + E, 66, 72, () => push(gallery())); } button('－', 224, 416 + E, 38, 40, () => { z = clamp(z - .25, 1, 3); }, { bg: 'rgba(255,255,255,.18)' }); button('＋', 268, 416 + E, 38, 40, () => { z = clamp(z + .25, 1, 3); }, { bg: 'rgba(255,255,255,.18)' }); if (now - shot < 140) rect(0, 0, TW, TH, '#000');
      },
    };
  }
  const gallery = () => ({
    scroll: true, draw() { rect(0, 0, TW, TH, SAND); this.max = Math.max(0, Math.ceil(photos.length / 3) * 104 - (TH - 80)); if (!photos.length) txt('用相機拍的照片會在這裡', 160, 240, { align: 'center', color: '#7b7566' }); photos.forEach((p, i) => { const x = 8 + i % 3 * 103, y = 76 + (i / 3 | 0) * 104 - this.sy; if (y > TH || y < -40) return; c.drawImage(p, 0, 160, 640, 640, x, y, 98, 98); const y1 = Math.max(68, y); if (y + 98 > 68) zone(x, y1, 98, y + 98 - y1, () => push(photo(i))); }); header('相簿', ['拍照', () => push(camera())]); },
  });
  const photo = i => ({
    swipe(dx) { if (Math.abs(dx) > 45) i = clamp(i + (dx < 0 ? 1 : -1), 0, photos.length - 1); }, draw() { rect(0, 0, TW, TH, '#000'); const dx = P && P.moved && P.axis === 'x' ? P.dx : 0; photos[i] && c.drawImage(photos[i], dx, 0, TW, TH); rect(0, 424 + E, TW, 56, 'rgba(8,20,24,.65)'); button('設為桌布', 12, 434 + E, 140, 36, () => { wall = photos[i]; say('已設為桌布'); }, { bg: 'rgba(255,255,255,.2)' }); button('刪除', 168, 434 + E, 140, 36, () => { photos.splice(i, 1); pop(); }, { bg: '#b33a2c' }); if (spec.softBack) button('返回', 10, 12, 62, 34, pop, { bg: 'rgba(8,20,24,.65)' }); },
  });

  // ---------- 音樂、塗鴉、工具 ----------
  function music() {
    let i = Math.max(0, A.playing()), pos = 0; const go = (f = 0) => A.play(i, { from: f, loop: false, end: () => { i = (i + 1) % A.TUNES.length; go(); } }), step = d => { i = (i + d + A.TUNES.length) % A.TUNES.length; pos = 0; go(); };
    return {
      key(k) { if (k === 'ok') A.playing() < 0 ? go(pos) : A.stop(); }, draw() {
        const on = A.playing() >= 0; if (on) { i = A.playing(); pos = A.position(); } const t = A.TUNES[i]; rect(0, 0, TW, TH, grad(0, TH, '#1c3f47', '#0d2227')); header('音樂');
        c.save(); c.translate(160, 172 + E / 2); c.rotate(on ? now * .0006 : 0); for (let n = 0; n < 60; n++) { const h = 12 + (t.notes[n % t.len] ?? 0) * 1.6 + (on ? 6 * Math.sin(now * .006 + n) : 0); c.rotate(Math.PI / 30); rect(-1.6, -52 - h, 3.2, h, n / 60 < pos / t.len ? SUN : 'rgba(255,255,255,.32)', 1.5); } c.restore(); pebble(160, 172 + E / 2, 40, i, COLS[i]); glyph('music', 160, 172 + E / 2, 1.6);
        txt(t.name, 160, 278 + E, { size: 21, color: '#fff', align: 'center', bold: 1 }); txt(ms(pos) + ' / ' + ms(t.len), 160, 303 + E, { size: 13, color: '#b9cfd0', align: 'center' }); button('上一首', 14, 322 + E, 88, 44, () => step(-1), { bg: 'rgba(255,255,255,.14)' }); button(on ? '暫停' : '播放', 110, 322 + E, 100, 44, () => on ? A.stop() : go(pos), { bg: CORAL, size: 17 }); button('下一首', 218, 322 + E, 88, 44, () => step(1), { bg: 'rgba(255,255,255,.14)' });
        A.TUNES.forEach((e, n) => { const y = 378 + E + n * 25; zone(0, y, TW, 25, () => { i = n; pos = 0; go(); }); txt(e.name, 18, y + 12, { size: 14, color: n === i ? SUN : '#dbe6e6', bold: n === i }); txt(ms(e.len), 302, y + 12, { size: 12, color: '#9fb6b7', align: 'right' }); });
      },
    };
  }
  let art; function sketch() {
    const PAL = [INK, CORAL, '#e8a92f', '#2f8f6b', '#3c6e9e', '#8a6bb0']; let col = CORAL, w = 5, last = null; if (!art) { art = document.createElement('canvas'); art.width = 640; art.height = 736 + E * 2; const g = art.getContext('2d'); g.fillStyle = CARD; g.fillRect(0, 0, 640, 736 + E * 2); }
    const line = (x, y) => { const g = art.getContext('2d'); g.strokeStyle = col; g.lineWidth = w * 2; g.lineCap = 'round'; g.beginPath(); g.moveTo(last[0] * 2, (last[1] - 68) * 2); g.lineTo(x * 2 + .1, (y - 68) * 2); g.stroke(); last = [x, y]; };
    return { raw: true, down(x, y) { last = y > 68 && y < 436 + E ? [x, y] : null; last && line(x, y); }, move(x, y) { last && y < 436 + E && line(x, y); }, up() { last = null; }, draw() { c.drawImage(art, 0, 68, TW, 368 + E); header('塗鴉', ['清空', () => { const g = art.getContext('2d'); g.fillStyle = CARD; g.fillRect(0, 0, 640, 736 + E * 2); }]); rect(0, 436 + E, TW, 44, PALE); PAL.forEach((k, i) => { const x = 24 + i * 36; zone(x - 18, 436 + E, 36, 44, () => { col = k; }); c.fillStyle = k; c.beginPath(); c.arc(x, 458 + E, col === k ? 14 : 10, 0, 7); c.fill(); }); [3, 7, 14].forEach((q, i) => { const x = 240 + i * 30; zone(x - 15, 436 + E, 30, 44, () => { w = q; }); if (w === q) rect(x - 13, 445 + E, 26, 26, '#fff', 6); c.fillStyle = INK; c.beginPath(); c.arc(x, 458 + E, 2 + q / 2.4, 0, 7); c.fill(); }); } };
  }
  function calc() {
    let a = null, op = '', s = '0', fresh = true, pct = false; const run = () => { if (!op || a == null) return; const b = +s, r = { '+': a + b, '−': a - b, '×': a * b, '÷': b ? a / b : NaN }[op]; s = Number.isFinite(r) ? String(+r.toPrecision(10)) : '錯誤'; a = null; op = ''; fresh = true; };
    const hit = k => { if (pct && /[\d.]/.test(k)) fresh = true; pct = k === '%'; if (/^\d$/.test(k)) { s = fresh || s === '0' ? k : s.length < 12 ? s + k : s; fresh = false; } else if (k === '.') { if (fresh) { s = '0.'; fresh = false; } else if (!s.includes('.')) s += '.'; } else if (k === 'C') { s = '0'; a = null; op = ''; fresh = true; } else if (k === '±') { if (+s) s = String(-s); } else if (k === '%') { if (s !== '錯誤') s = String(+(s / 100).toPrecision(10)); } else if (k === '=') run(); else { if (!fresh) run(); if (s === '錯誤') s = '0'; a = +s; op = k; fresh = true; } };
    return { key(k) { if (/^\d$/.test(k)) hit(k); else if (k === 'ok') hit('='); else if (k === 'c') hit('C'); }, draw() { rect(0, 0, TW, TH, SAND); header('計算機'); txt(a == null ? '' : a + ' ' + op, 304, 90, { align: 'right', color: '#736d5e' }); txt(s, 304, 124, { size: s.length > 9 ? 32 : 44, align: 'right', max: 290 }); [...'C±%÷789×456−123+0.='].forEach((k, i) => { const wide = k === '0', n = i > 16 ? i + 1 : i, x = 6 + n % 4 * 77.5, y = 156 + (n / 4 | 0) * (64 + E / 5); button(k, x, y, wide ? 151 : 74, 60 + E / 5, () => hit(k), { bg: k === '=' ? CORAL : '÷×−+'.includes(k) ? (op === k ? SUN : TEAL) : 'C±%'.includes(k) ? PALE : CARD, color: k === '=' || ('÷×−+'.includes(k) && op !== k) ? '#fff' : INK, size: 23, r: 10 }); }); } };
  }
  function timer(auto) {
    const b = auto ? null : bg; bg = null; let set = auto || (b ? b.set : 180), left = b ? Math.max(0, (b.end - now) / 1000) : set, run = !!auto || !!b, last = now, ringing = false; const stop = () => { if (spec.island && run) { bg = { end: now + left * 1000, set }; run = false; return; } run = ringing = false; A.stop(); }; // 有動態島的機型離開後繼續倒數
    return { leave: stop, draw() { if (run) { left -= (now - last) / 1000; if (left <= 0) { left = 0; run = false; ringing = true; A.play(st.ring); } } last = now; rect(0, 0, TW, TH, SAND); header('計時'); c.lineWidth = 12; c.strokeStyle = PALE; c.beginPath(); c.arc(160, 202 + E / 2, 98, 0, 7); c.stroke(); c.strokeStyle = CORAL; c.lineCap = 'round'; if (left > 0) { c.beginPath(); c.arc(160, 202 + E / 2, 98, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * left / set); c.stroke(); } txt(ringing ? '時間到' : ms(Math.ceil(left)), 160, 203 + E / 2, { size: ringing ? 34 : 46, align: 'center' }); [['－1 分', -60], ['＋10 秒', 10], ['＋1 分', 60]].forEach(([n, d], i) => button(n, 14 + i * 100, 330 + E, 92, 44, () => { if (run) return; stop(); set = left = clamp(Math.ceil(left) + d, 10, 3600); }, { bg: PALE, color: INK })); button(ringing ? '關閉鈴聲' : run ? '暫停' : '開始', 14, 392 + E, 190, 56, () => { if (ringing) { stop(); left = set; } else if (left > 0) run = !run; }, { bg: CORAL, size: 19, r: 12 }); button('重設', 212, 392 + E, 94, 56, () => { stop(); left = set; }, { size: 17, r: 12 }); } };
  }
  const ACT = [['靜音模式', () => { A.vol.v = A.vol.v ? 0 : 5; say(A.vol.v ? '鈴聲開啟' : '靜音模式'); }], ['手電筒', () => { lightSet(!torch); say(torch ? '手電筒開啟' : '手電筒關閉'); }], ['相機', () => push(camera()), 1], ['泡麵 3 分鐘', () => push(timer(180)), 1]];
  const settings = () => rows('設定', () => [
    { label: '鈴聲', value: A.TUNES[st.ring].name, go: () => { st.ring = (st.ring + 1) % A.TUNES.length; save('ring', st.ring); A.play(st.ring, { loop: false }); setTimeout(() => A.stop(), 2600); } }, { label: '音量', value: A.vol.v + ' / 8', go: () => { A.vol.v = (A.vol.v + 1) % 9; A.tone(880, .1); } }, { label: '亮度', value: ['低', '中', '高'][Math.round(st.bright * 2)], go: () => { st.bright = st.bright >= 1 ? 0 : st.bright + .5; } },
    ...(spec.action ? [{ label: '動作按鈕', sub: '按住機身左側的按鈕', value: ACT[st.act][0], go: () => { st.act = (st.act + 1) % ACT.length; save('act', st.act); } }] : []), { label: '手電筒', value: torch ? '開' : '關', go: () => lightSet(!torch) }, { label: '還原桌布', sub: ST ? '使用小站' : NM ? '使用夜市' : TK ? '使用水族箱' : GD ? '使用溫室' : RN ? '使用雨窗街景' : PA ? '使用摺紙光影' : AU ? '使用流動的極光' : '使用隨時間變色的海岸', go: () => { wall = null; say('已還原'); } }, { label: '關於手機', go: () => push({ draw() { rect(0, 0, TW, TH, SAND); header('關於手機'); wrap(spec.about, 284).forEach((l, i) => txt(l, 18, 98 + i * 25)); } }) },
  ]);

  // ---------- 原創小遊戲：漣漪小船 ----------
  function ripple() {
    let boats, rings, goal, rocks, score, over, end, last; const W0 = 46; const spawn = () => boats.push({ x: 40 + Math.random() * 240, y: TH - 40, vx: 0, vy: -8, a: 0, c: COLS[Math.random() * 6 | 0] });
    const place = () => { goal = { x: 60 + Math.random() * 200, y: 96 + Math.random() * 60 }; rocks = Array.from({ length: Math.min(6, 2 + (score / 3 | 0)) }, () => ({ x: 30 + Math.random() * 260, y: 200 + Math.random() * 170, r: 13 + Math.random() * 8 })); }, init = () => { score = 0; boats = []; rings = []; place(); spawn(); over = false; last = now; end = now + 60000; };
    return {
      raw: true, enter: init, down(x, y) { if (!over && y > W0) { rings.push({ x, y, t: now }); A.tone(300 + (TH - y) * .8, .12, { g: .08 }); for (const b of boats) { const d = Math.hypot(b.x - x, b.y - y); if (d < 120 && d > 0) { const f = (1 - d / 120) * 105; b.vx += (b.x - x) / d * f; b.vy += (b.y - y) / d * f; } } } },
      draw() {
        const dt = Math.min(.05, (now - last) / 1000); last = now; if (!over) {
          for (const b of boats) { b.vx *= 1 - .7 * dt; b.vy *= 1 - .7 * dt; b.x += b.vx * dt; b.y += b.vy * dt; if (b.x < 14 || b.x > 306) { b.vx *= -.6; b.x = clamp(b.x, 14, 306); } if (b.y < W0 + 14 || b.y > TH - 14) { b.vy *= -.6; b.y = clamp(b.y, W0 + 14, TH - 14); } if (Math.hypot(b.vx, b.vy) > 4) { const t = Math.atan2(b.vx, -b.vy); b.a += Math.atan2(Math.sin(t - b.a), Math.cos(t - b.a)) * dt * 3; } for (const r of rocks) { const d = Math.hypot(b.x - r.x, b.y - r.y), m = r.r + 11; if (d < m) { b.x = r.x + (b.x - r.x) / d * m; b.y = r.y + (b.y - r.y) / d * m; b.vx = (b.x - r.x) * 1.6; b.vy = (b.y - r.y) * 1.6; if (!b.hit || now - b.hit > 400) { A.tone(140, .12, { type: 'triangle' }); end -= 1500; } b.hit = now; } } if (Math.hypot(b.x - goal.x, b.y - goal.y) < 24) { b.done = 1; score++; end += 5000; A.tone(660, .1, { type: 'triangle' }); A.tone(990, .16, { type: 'triangle', at: .09 }); } }
          if (boats.some(b => b.done)) { boats = []; place(); spawn(); } if (now > end) { over = true; if (score > st.best) { st.best = score; save('best', score); } }
        }
        rect(0, 0, TW, TH, grad(0, TH, '#1d5b70', '#2f8791', '#225f73')); c.strokeStyle = 'rgba(255,255,255,.1)'; c.lineWidth = 2; for (let i = 0; i < 16; i++) { const y = 60 + i * 27, x = i * 71 % 280 + 10 * Math.sin(now * .0008 + i); c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + 14, y - 5, x + 28, y); c.stroke(); }
        const pu = 1 + .12 * Math.sin(now * .004), g = c.createRadialGradient(goal.x, goal.y, 2, goal.x, goal.y, 46 * pu); g.addColorStop(0, 'rgba(255,214,120,.95)'); g.addColorStop(1, 'transparent'); rect(goal.x - 60, goal.y - 60, 120, 120, g); c.strokeStyle = SUN; c.lineWidth = 3; c.beginPath(); c.arc(goal.x, goal.y, 22 * pu, 0, 7); c.stroke();
        rocks.forEach((r, i) => { pebble(r.x + 2, r.y + 4, r.r, i, 'rgba(0,20,30,.3)'); pebble(r.x, r.y, r.r, i, '#6f7f7b'); pebble(r.x - r.r * .2, r.y - r.r * .25, r.r * .5, i + 3, '#8fa19a'); }); rings = rings.filter(r => now - r.t < 1100); for (const r of rings) for (const k of [0, .18, .36]) { const q = (now - r.t) / 1100 - k; if (q > 0) { c.globalAlpha = (1 - q) * .7; c.strokeStyle = '#e9fbff'; c.lineWidth = 2; c.beginPath(); c.arc(r.x, r.y, q * 120, 0, 7); c.stroke(); } } c.globalAlpha = 1;
        for (const b of boats) { c.save(); c.translate(b.x, b.y); c.rotate(b.a); c.fillStyle = 'rgba(0,20,30,.3)'; c.beginPath(); c.ellipse(3, 5, 10, 17, 0, 0, 7); c.fill(); c.fillStyle = '#fff8ea'; c.beginPath(); c.moveTo(0, -18); c.quadraticCurveTo(12, -4, 8, 15); c.lineTo(-8, 15); c.quadraticCurveTo(-12, -4, 0, -18); c.fill(); c.fillStyle = b.c; c.beginPath(); c.moveTo(0, -11); c.lineTo(6, 8); c.lineTo(-6, 8); c.fill(); c.restore(); }
        rect(0, 0, TW, W0, 'rgba(8,26,32,.6)'); txt('入港 ' + score, 14, 24, { color: '#fff', bold: 1, size: 17 }); txt(Math.max(0, Math.ceil((end - now) / 1000)) * !over + ' 秒', 306, 24, { color: SUN, align: 'right', bold: 1, size: 17 }); if (!over && !score) txt('點水面推出漣漪，把小船送進光圈', 160, 456, { color: '#fff', align: 'center', size: 14 });
        if (over) { rect(30, 150, 260, 170, 'rgba(8,26,32,.88)', 14); txt('潮水退了', 160, 188, { size: 25, color: '#fff', align: 'center', bold: 1 }); txt(`入港 ${score} 艘　最佳 ${st.best}`, 160, 224, { color: '#fff', align: 'center' }); button('再玩一次', 80, 254, 160, 46, init, { bg: CORAL, size: 17 }); }
      },
    };
  }

  // ---------- 原創小遊戲：滾雨珠（拖著水珠吃掉小的、閃開大的，夠大就匯成水流） ----------
  function drops() {
    let me, L, tx, ty, off, score, flows, end, over, last, gap, hurt, flash; const init = () => { me = { x: 160, y: TH - 120, r: 14 }; tx = me.x; ty = me.y; off = null; L = []; score = flows = 0; end = now + 75000; over = false; last = now; gap = 0; hurt = flash = -1e4; };
    const aim = (x, y) => { if (off) { tx = clamp(x + off[0], 14, TW - 14); ty = clamp(y + off[1], 70, TH - 20); } }, finish = () => { over = true; if (score > st.best) { st.best = score; save('best', score); } };
    return { raw: true, enter: init, down(x, y) { off = [me.x - x, me.y - y]; }, move: aim, up() { off = null; }, draw() {
      const dt = Math.min(.05, (now - last) / 1000); last = now; if (!over) {
        me.x += (tx - me.x) * Math.min(1, dt * 14); me.y += (ty - me.y) * Math.min(1, dt * 14); if ((gap -= dt) < 0) { gap = .3 + Math.random() * .22; const big = Math.random() < .36, r = big ? me.r * (1.2 + Math.random() * .6) : me.r * (.35 + Math.random() * .45); L.push({ x: 16 + Math.random() * 288, y: 30 - r, r, v: 60 + Math.random() * 70 + flows * 9, p: Math.random() * 6 }); }
        for (const e of L) { e.y += e.v * dt; e.x += Math.sin(e.y * .03 + e.p) * 14 * dt; if (Math.hypot(e.x - me.x, e.y - me.y) < (e.r + me.r) * .82) { if (e.r <= me.r) { me.r = Math.sqrt(me.r ** 2 + e.r ** 2 * .3); score += Math.ceil(e.r); e.y = 9999; A.tone(420 + me.r * 14, .08, { type: 'triangle' }); if (me.r > 38) { me.r = 14; flows++; score += 100; end += 6000; flash = now; A.tone(660, .12, { type: 'triangle' }); A.tone(990, .2, { type: 'triangle', at: .1 }); } } else if (now - hurt > 900) { hurt = now; me.r *= .78; e.y = 9999; A.tone(140, .16, { type: 'triangle' }); if (me.r < 8) finish(); } } } L = L.filter(e => e.y < TH + 40); if (now > end) finish();
      }
      c.drawImage(scene(), 0, 0, TW, TH); rect(0, 0, TW, TH, 'rgba(12,30,38,.4)'); const f = (now - flash) / 700; if (f < 1) rect(me.x - 20, 0, 40, TH, `rgba(255,255,255,${.5 * (1 - f)})`, 20);
      for (const e of L) { const big = e.r > me.r; rect(e.x - 1.5, e.y - e.r - 34, 3, 34, grad(e.y - e.r - 34, e.y - e.r, 'rgba(255,255,255,0)', 'rgba(255,255,255,.3)')); bead(e.x, e.y, e.r); c.lineWidth = big ? 2.5 : 1.5; c.strokeStyle = big ? '#ff9a86' : 'rgba(190,240,225,.9)'; if (big) c.setLineDash([5, 4]); c.beginPath(); c.ellipse(e.x, e.y, e.r, e.r * 1.12, 0, 0, 7); c.stroke(); c.setLineDash([]); }
      if (now - hurt > 900 || now % 180 < 110) { c.globalAlpha = .85; c.fillStyle = SUN; c.beginPath(); c.ellipse(me.x, me.y, me.r, me.r * 1.1, 0, 0, 7); c.fill(); c.globalAlpha = 1; bead(me.x, me.y, me.r); }
      rect(0, 0, TW, 46, 'rgba(8,22,28,.72)'); txt('水量 ' + score, 14, 24, { color: '#fff', bold: 1, size: 17 }); txt('水流 ' + flows, 160, 24, { color: '#bff0e0', bold: 1, size: 17, align: 'center' }); txt(Math.max(0, Math.ceil((end - now) / 1000)) * !over + ' 秒', 306, 24, { color: SUN, align: 'right', bold: 1, size: 17 }); if (!over && !score) txt('拖曳黃色水珠，吃小的、閃開虛線大水珠', 160, TH - 40, { color: '#fff', align: 'center', size: 14 });
      if (over) { rect(30, 170, 260, 170, 'rgba(8,22,28,.92)', 14); txt('雨停了', 160, 208, { size: 25, color: '#fff', align: 'center', bold: 1 }); txt(`水量 ${score}　最佳 ${st.best}`, 160, 244, { color: '#fff', align: 'center' }); button('再玩一次', 80, 274, 160, 46, init, { bg: CORAL, size: 17 }); }
    } };
  }

  // ---------- 原創小遊戲：摺光（轉動紙鏡，把光線引到燈籠） ----------
  function mirrors() {
    const N = 6, M = 7, U = 50, X0 = 10, Y0 = 62, D = [[1, 0], [0, 1], [-1, 0], [0, -1]], turn = (d, m) => m ? [3, 2, 1, 0][d] : [1, 0, 3, 2][d]; // m=1 為「/」、0 為「\」
    let G, src, lamp, lv, end, won, over;
    const trace = () => { let x = -1, y = src, d = 0; const pts = [[-1, y]]; for (let i = 0; i < 200; i++) { x += D[d][0]; y += D[d][1]; if (x < 0 || y < 0 || x >= N || y >= M) { pts.push([x, y]); return { pts, hit: false }; } if (x === lamp[0] && y === lamp[1]) { pts.push([x, y]); return { pts, hit: true }; } const m = G[y * N + x]; if (m != null) { pts.push([x, y]); d = turn(d, m); } } return { pts, hit: false }; };
    function level() { // 先走出一條保證可解的路，再把鏡子隨機轉向
      const T = Math.min(7, 2 + (lv >> 1)); for (;;) { G = Array(N * M).fill(null); const used = new Set(); src = Math.random() * M | 0; let x = -1, y = src, d = 0, good = true; for (let t = 0; t <= T && good; t++) { const k = 1 + (Math.random() * 3 | 0); for (let i = 0; i < k; i++) { x += D[d][0]; y += D[d][1]; if (x < 0 || y < 0 || x >= N || y >= M || used.has(y * N + x)) { good = false; break; } used.add(y * N + x); } if (!good) break; if (t === T) lamp = [x, y]; else { const m = Math.random() * 2 | 0; G[y * N + x] = m; d = turn(d, m); } } if (!good) continue; for (let i = 0; i < 3 + lv; i++) { const q = Math.random() * N * M | 0; if (!used.has(q)) G[q] = 0; } for (let n = 0; n < 9; n++) { G = G.map(m => m == null ? m : Math.random() * 2 | 0); if (!trace().hit) { won = 0; return; } } }
    }
    const init = () => { lv = 0; over = false; end = now + 90000; level(); };
    return { enter: init, get cells() { return G; }, get lamp() { return lamp; }, trace, draw() {
      if (!over && !won && now > end) { over = true; if (lv > st.best) { st.best = lv; save('best', lv); } } if (won && now - won > 650 && !over) { lv++; end += 6000; level(); }
      rect(0, 0, TW, TH, grad(0, TH, '#2a2140', '#4a2f55', '#7a3f52')); rect(X0 - 4, Y0 - 4, N * U + 8, M * U + 8, 'rgba(10,6,20,.35)', 6); const cx = x => X0 + (x + .5) * U, cy = y => Y0 + (y + .5) * U, { pts, hit } = trace(); if (hit && !won && !over) { won = now; A.tone(660, .1, { type: 'triangle' }); A.tone(990, .18, { type: 'triangle', at: .09 }); }
      for (let y = 0; y < M; y++) for (let x = 0; x < N; x++) { const i = y * N + x, m = G[i], on = !over && zone(X0 + x * U, Y0 + y * U, U, U, () => { if (m != null && !won && !over) G[i] = 1 - m; }); rect(X0 + x * U + 1.5, Y0 + y * U + 1.5, U - 3, U - 3, on && m != null ? 'rgba(255,255,255,.22)' : 'rgba(255,255,255,.07)', 3); }
      const beam = (w, f) => { c.lineWidth = w; c.strokeStyle = f; c.lineJoin = c.lineCap = 'round'; c.beginPath(); pts.forEach(([x, y], i) => c.lineTo(clamp(cx(x), 2, TW - 2), clamp(cy(y), Y0 - 4, Y0 + M * U + 4))); c.stroke(); }; beam(12, 'rgba(255,184,74,.22)'); beam(5, 'rgba(255,205,120,.7)'); beam(2, '#fff8e4');
      G.forEach((m, i) => { if (m == null) return; const x = cx(i % N), y = cy(i / N | 0), s = m ? 1 : -1; c.fillStyle = 'rgba(247,242,234,.95)'; c.beginPath(); c.moveTo(x - 17, y + 17 * s); c.lineTo(x + 17, y - 17 * s); c.lineTo(x + 19, y - 11 * s); c.lineTo(x - 11, y + 19 * s); c.fill(); c.fillStyle = CORAL; c.beginPath(); c.moveTo(x - 17, y + 17 * s); c.lineTo(x + 17, y - 17 * s); c.lineTo(x + 11, y - 19 * s); c.lineTo(x - 19, y + 11 * s); c.fill(); });
      const lx = cx(lamp[0]), ly = cy(lamp[1]), g = c.createRadialGradient(lx, ly, 3, lx, ly, 44); if (hit) { g.addColorStop(0, 'rgba(255,214,120,.95)'); g.addColorStop(1, 'transparent'); rect(lx - 44, ly - 44, 88, 88, g); } rect(lx - 12, ly - 14, 24, 28, hit ? '#ffd278' : '#8a6a72', 9); for (const o of [-17, 13]) rect(lx - 8, ly + o, 16, 4, '#2a1a28');
      rect(0, 0, TW, 48, 'rgba(20,12,32,.7)'); txt('點亮 ' + lv, 14, 25, { color: '#fff', bold: 1, size: 17 }); txt(Math.max(0, Math.ceil((end - now) / 1000)) * !over + ' 秒', 306, 25, { color: SUN, align: 'right', bold: 1, size: 17 }); txt('點紙鏡轉向，把光線引到燈籠', 160, 446, { color: '#fff', align: 'center', size: 14 });
      if (over) { rect(30, 150, 260, 170, 'rgba(20,12,32,.93)', 14); txt('天亮了', 160, 188, { size: 25, color: '#fff', align: 'center', bold: 1 }); txt(`點亮 ${lv} 盞　最佳 ${st.best}`, 160, 224, { color: '#fff', align: 'center' }); button('再玩一次', 80, 254, 160, 46, init, { bg: CORAL, size: 17 }); }
    } };
  }

  // ---------- 原創小遊戲：雲上風箏 ----------
  function kite() {
    let x, tx, L, t0, last, alt, lamps, life, over, hurt, gap; const KY = 340, init = () => { x = tx = 160; L = []; t0 = last = now; alt = lamps = 0; life = 3; over = false; hurt = -1e4; gap = 0; };
    const lose = () => { over = true; if (score() > st.best) { st.best = score(); save('best', st.best); } }, score = () => (alt | 0) + lamps * 20;
    return {
      raw: true, enter: init, down(a) { tx = clamp(a, 20, 300); }, move(a) { tx = clamp(a, 20, 300); }, key(k) { if (k === 'left' || k === 'right') tx = clamp(tx + (k === 'left' ? -40 : 40), 20, 300); },
      draw() {
        const dt = Math.min(.05, (now - last) / 1000), v = 110 + Math.min(130, alt * .35), wind = Math.sin(now * .0006) * 26; last = now;
        if (!over) {
          alt += dt * 6; x = clamp(x + (tx - x) * Math.min(1, dt * 7) + wind * dt, 16, 304); if ((gap -= v * dt) < 0) { gap = 74 + Math.random() * 40; const lamp = Math.random() < .52; L.push({ lamp, x: 26 + Math.random() * 268, y: 20, s: lamp ? 0 : (Math.random() < .5 ? -1 : 1) * (22 + Math.random() * 40), p: Math.random() * 6 }); }
          for (const e of L) { e.y += v * dt; e.x += e.s * dt; if (e.s && (e.x < 18 || e.x > 302)) { e.s *= -1; e.x = clamp(e.x, 18, 302); } if (Math.abs(e.y - KY) < 26 && Math.abs(e.x - x) < 27) { if (e.lamp) { e.y = 999; lamps++; A.tone(740, .1, { type: 'triangle' }); A.tone(1110, .14, { type: 'triangle', at: .07 }); } else if (now - hurt > 1300) { hurt = now; life--; A.tone(150, .2, { type: 'triangle' }); if (life <= 0) lose(); } } } L = L.filter(e => e.y < TH + 30);
        }
        const q = Math.min(1, alt / 240); rect(0, 0, TW, TH, grad(0, TH, '#141b4a', '#4b4a94', '#e08a9c')); c.globalAlpha = q; rect(0, 0, TW, TH, grad(0, TH, '#070b24', '#172456', '#2a5f7f')); c.globalAlpha = 1; for (let i = 0; i < 30; i++) rect(i * 83 % TW, (i * 61 + alt * 14) % TH, 1.5, 1.5, 'rgba(255,255,255,.6)');
        c.fillStyle = 'rgba(255,255,255,.13)'; for (let i = 0; i < 5; i++) { const y = (i * 128 + alt * 26) % 620 - 70, cx = i * 117 % 300 + wind; c.beginPath(); c.ellipse(cx, y, 62, 15, 0, 0, 7); c.ellipse(cx - 16, y - 11, 30, 17, 0, 0, 7); c.ellipse(cx + 20, y - 8, 24, 13, 0, 0, 7); c.fill(); }
        for (const e of L) if (e.lamp) { const g = c.createRadialGradient(e.x, e.y, 2, e.x, e.y, 32); g.addColorStop(0, 'rgba(255,200,110,.75)'); g.addColorStop(1, 'transparent'); rect(e.x - 32, e.y - 32, 64, 64, g); rect(e.x - 9, e.y - 12, 18, 23, '#ffc070', 7); rect(e.x - 6, e.y - 15, 12, 3, '#8a4a34'); rect(e.x - 6, e.y + 11, 12, 3, '#8a4a34'); } else { const w = Math.sin(now * .012 + e.p) * 9; c.lineWidth = 4; c.lineCap = c.lineJoin = 'round'; c.strokeStyle = '#0a0f2b'; c.beginPath(); c.moveTo(e.x - 19, e.y - w); c.quadraticCurveTo(e.x - 8, e.y - 9, e.x, e.y); c.quadraticCurveTo(e.x + 8, e.y - 9, e.x + 19, e.y - w); c.stroke(); c.fillStyle = '#0a0f2b'; c.beginPath(); c.ellipse(e.x, e.y + 1, 5, 7, 0, 0, 7); c.fill(); }
        c.strokeStyle = 'rgba(255,255,255,.5)'; c.lineWidth = 1; c.beginPath(); c.moveTo(x, KY + 22); c.quadraticCurveTo(x + wind, 420, 160, TH); c.stroke(); if (now - hurt > 1300 || now % 200 < 120) { c.save(); c.translate(x, KY); c.rotate((tx - x) * .006 + wind * .006); [['#cf3f74', -20], ['#86e6c3', 20]].forEach(([f, w]) => { c.fillStyle = f; c.beginPath(); c.moveTo(0, -28); c.lineTo(w, -5); c.lineTo(0, 24); c.fill(); }); c.strokeStyle = '#fff'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(0, -28); c.lineTo(0, 24); c.moveTo(-20, -5); c.lineTo(20, -5); c.stroke(); c.strokeStyle = SUN; c.lineWidth = 3; c.beginPath(); c.moveTo(0, 24); for (let i = 1; i < 9; i++) c.lineTo(Math.sin(now * .007 - i * .8) * i * 1.1, 24 + i * 6); c.stroke(); c.restore(); }
        rect(0, 0, TW, 46, 'rgba(8,12,34,.6)'); txt('高度 ' + (alt | 0) + ' m', 14, 24, { color: '#fff', bold: 1, size: 17 }); txt('燈籠 ' + lamps, 160, 24, { color: '#ffc070', bold: 1, size: 17, align: 'center' }); for (let i = 0; i < 3; i++) glyph('kite', 306 - i * 24, 24, .75, i < life ? SUN : 'rgba(255,255,255,.25)'); if (!over && now - t0 < 5000) txt('左右拖曳，收集燈籠、閃開夜鳥', 160, 440, { color: '#fff', align: 'center', size: 14 });
        if (over) { rect(30, 150, 260, 170, 'rgba(8,12,34,.9)', 14); txt('風停了', 160, 188, { size: 25, color: '#fff', align: 'center', bold: 1 }); txt(`得分 ${score()}　最佳 ${st.best}`, 160, 224, { color: '#fff', align: 'center' }); button('再玩一次', 80, 254, 160, 46, init, { bg: CORAL, size: 17 }); }
      },
    };
  }

  // ---------- 原創小遊戲：引蜂（畫線帶蜜蜂採蜜，回蜂巢才算分） ----------
  function bees() {
    let bee, path, F, webs, load, score, end, over, last, gap, stun; const HY = TH - 62, KC = ['#e07a8c', '#e8a24f', '#9a7fd0', '#f0e3c8'], spot = () => { for (let i = 0; i < 40; i++) { const p = { x: 36 + Math.random() * 248, y: 92 + Math.random() * (TH - 270) }; if ([...F, ...webs].every(e => Math.hypot(e.x - p.x, e.y - p.y) > 62)) return p; } return null; };
    const init = () => { bee = { x: 160, y: HY - 40, a: -Math.PI / 2 }; path = []; F = []; webs = []; load = score = 0; end = now + 75000; over = false; last = now; gap = 0; stun = -1e4; for (let i = 0; i < 2; i++) webs.push(spot()); }, finish = () => { over = true; path = []; if (score > st.best) { st.best = score; save('best', score); } };
    return { raw: true, enter: init, down(x, y) { if (!over && y > 46) path = [[x, y]]; }, move(x, y) { const p = path[path.length - 1]; if (!over && p && P && path.length < 400 && Math.hypot(x - p[0], y - p[1]) > 6) path.push([x, clamp(y, 56, TH - 12)]); }, draw() {
      const dt = Math.min(.05, (now - last) / 1000); last = now; if (!over) {
        if (now - stun > 900) { let s = (175 - load * 14) * dt; while (path.length && s > 0) { const [x, y] = path[0], d = Math.hypot(x - bee.x, y - bee.y); if (d > 2) bee.a = Math.atan2(y - bee.y, x - bee.x); if (d <= s) { bee.x = x; bee.y = y; s -= d; path.shift(); } else { bee.x += (x - bee.x) / d * s; bee.y += (y - bee.y) / d * s; s = 0; } } }
        if ((gap -= dt) < 0 && F.length < 5) { gap = .9 + Math.random() * .7; const p = spot(); if (p) F.push({ ...p, t: now, life: 9000 + Math.random() * 4000, c: KC[Math.random() * 4 | 0] }); } F = F.filter(f => now - f.t < f.life);
        for (const f of F) if (load < 6 && Math.hypot(f.x - bee.x, f.y - bee.y) < 26) { f.t = -1e9; load++; A.tone(520 + load * 70, .1, { type: 'triangle' }); } for (const w of webs) if (now - stun > 1800 && Math.hypot(w.x - bee.x, w.y - bee.y) < 24) { const a = Math.atan2(bee.y - w.y, bee.x - w.x); bee.x = clamp(w.x + Math.cos(a) * 36, 16, 304); bee.y = Math.max(62, w.y + Math.sin(a) * 36); stun = now; load = 0; path = []; A.tone(150, .22, { type: 'triangle' }); }
        if (load && Math.hypot(160 - bee.x, HY - bee.y) < 36) { score += load * (load + 1) / 2 * 10; load = 0; A.tone(660, .1, { type: 'triangle' }); A.tone(990, .18, { type: 'triangle', at: .09 }); } if (now > end) finish();
      }
      rect(0, 0, TW, TH, grad(0, TH, '#2d6a55', '#4d8a62', '#8aa562')); for (let i = 0; i < 34; i++) blade(i * 83 % 330 - 5, 60 + i * 97 % (TH - 60), 20, -1.2 + i % 5 * .2, 4, 'rgba(15,60,42,.3)');
      if (path.length) { c.setLineDash([2, 8]); c.lineWidth = 3; c.lineCap = c.lineJoin = 'round'; c.strokeStyle = 'rgba(255,255,255,.8)'; c.beginPath(); c.moveTo(bee.x, bee.y); path.forEach(p => c.lineTo(p[0], p[1])); c.stroke(); c.setLineDash([]); }
      for (const f of F) { const q = (now - f.t) / f.life; c.globalAlpha = q > .75 ? 1 - (q - .75) * 3 : 1; flower(f.x, f.y, 25, Math.min(1, (now - f.t) / 500), f.c, 6); c.globalAlpha = 1; } for (const w of webs) { c.strokeStyle = 'rgba(255,255,255,.75)'; c.lineWidth = 1.2; for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; c.beginPath(); c.moveTo(w.x, w.y); c.lineTo(w.x + Math.cos(a) * 25, w.y + Math.sin(a) * 25); c.stroke(); } for (const r of [8, 15, 22]) { c.beginPath(); for (let i = 0; i <= 8; i++) c.lineTo(w.x + Math.cos(i * Math.PI / 4) * r, w.y + Math.sin(i * Math.PI / 4) * r); c.stroke(); } }
      for (let i = 0; i < 5; i++) { const w = [40, 58, 66, 58, 40][i]; rect(160 - w / 2, HY - 30 + i * 12, w, 13, i % 2 ? '#d79a3c' : '#e8b352', 6); } c.fillStyle = '#5a3a18'; c.beginPath(); c.arc(160, HY + 4, 8, 0, 7); c.fill();
      c.save(); c.translate(bee.x, bee.y); c.rotate(bee.a); const fl = Math.sin(now * .06) * .35; for (const s of [-1, 1]) { c.fillStyle = 'rgba(255,255,255,.75)'; c.beginPath(); c.ellipse(-1, s * 9, 5, 10, s * (.5 + fl), 0, 7); c.fill(); } c.fillStyle = SUN; c.beginPath(); c.ellipse(0, 0, 13, 8.5, 0, 0, 7); c.fill(); c.fillStyle = '#2b2118'; c.fillRect(-7, -7, 3.5, 14); c.fillRect(-.5, -8, 3.5, 16); c.beginPath(); c.arc(11, 0, 5, 0, 7); c.fill(); c.restore(); if (now - stun < 900) txt('被蜘蛛網黏住了', clamp(bee.x, 60, 260), bee.y - 26, { size: 13, color: '#fff', align: 'center', bold: 1 });
      rect(0, 0, TW, 46, 'rgba(14,36,27,.75)'); txt('蜂蜜 ' + score, 14, 24, { color: '#fff', bold: 1, size: 17 }); txt(`花蜜 ${load}/6`, 160, 24, { color: '#ffd9a0', bold: 1, size: 17, align: 'center' }); txt(Math.max(0, Math.ceil((end - now) / 1000)) * !over + ' 秒', 306, 24, { color: SUN, align: 'right', bold: 1, size: 17 }); if (!over && !score) { rect(24, 54, 272, 26, 'rgba(14,36,27,.6)', 13); txt('畫線帶蜜蜂採花，再帶回蜂巢', 160, 67.5, { color: '#fff', align: 'center', size: 14 }); }
      if (over) { rect(30, 170, 260, 170, 'rgba(14,36,27,.93)', 14); txt('太陽下山了', 160, 208, { size: 25, color: '#fff', align: 'center', bold: 1 }); txt(`蜂蜜 ${score}　最佳 ${st.best}`, 160, 244, { color: '#fff', align: 'center' }); button('再玩一次', 80, 274, 160, 46, init, { bg: CORAL, size: 17 }); }
    } };
  }

  // ---------- 原創小遊戲：連泡泡（一筆連起相鄰的同色泡泡） ----------
  function links() {
    const N = 6, M = 8, S = 50, X0 = 10, Y0 = 92, KC = ['#e8604c', '#f2b63d', '#3fae7c', '#4aa3df', '#a07be0']; let g, ch, score, end, over, pops;
    const rnd = () => ({ k: Math.random() * 5 | 0, y: 0 }), cell = (x, y) => { const i = Math.floor((x - X0) / S), j = Math.floor((y - Y0) / S); return i >= 0 && i < N && j >= 0 && j < M && Math.hypot(x - X0 - (i + .5) * S, y - Y0 - (j + .5) * S) < 22 ? [i, j] : null; };
    const near = (a, b) => Math.max(Math.abs(a[0] - b[0]), Math.abs(a[1] - b[1])) === 1, can = () => { for (let i = 0; i < N; i++) for (let j = 0; j < M; j++) { let n = 0; for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) if ((a || b) && g[i + a] && g[i + a][j + b] && g[i + a][j + b].k === g[i][j].k) n++; if (n > 1) return true; } return false; };
    const deal = () => { do g = Array.from({ length: N }, () => Array.from({ length: M }, rnd)); while (!can()); }, init = () => { deal(); ch = null; score = 0; pops = []; end = now + 60000; over = false; }, finish = () => { over = true; ch = null; if (score > st.best) { st.best = score; save('best', score); } };
    const mark = (k, x, y, r) => { c.fillStyle = 'rgba(255,255,255,.88)'; c.beginPath(); if (k === 0) c.arc(x, y, r, 0, 7); else { const n = [0, 10, 3, 4, 6][k], q = k === 1 ? .5 : 1; for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2 - Math.PI / 2, R = r * 1.25 * (i % 2 ? q : 1); c.lineTo(x + Math.cos(a) * R, y + Math.sin(a) * R); } } c.fill(); };
    return { raw: true, enter: init, get grid() { return g; }, get score() { return score; }, down(x, y) { const e = !over && cell(x, y); ch = e ? [e] : null; }, move(x, y) {
      const e = ch && cell(x, y); if (!e) return; const l = ch[ch.length - 1], p = ch[ch.length - 2]; if (p && p[0] === e[0] && p[1] === e[1]) { ch.pop(); return; } if (near(l, e) && g[e[0]][e[1]].k === g[l[0]][l[1]].k && !ch.some(q => q[0] === e[0] && q[1] === e[1])) { ch.push(e); A.tone(420 + ch.length * 50, .06, { type: 'triangle' }); }
    }, up() {
      const L = ch; ch = null; if (!L || L.length < 3 || over) return; score += L.length * (L.length - 1) * 5; A.tone(700, .1, { type: 'triangle' }); A.tone(1050, .16, { type: 'triangle', at: .08 });
      L.forEach(([i, j]) => pops.push({ x: X0 + (i + .5) * S, y: Y0 + (j + .5) * S, t: now, k: g[i][j].k })); for (let i = 0; i < N; i++) { const rest = g[i].map((o, j) => ({ ...o, y: o.y + j * S })).filter((_, j) => !L.some(q => q[0] === i && q[1] === j)), m = M - rest.length; g[i] = [...Array.from({ length: m }, (_, j) => ({ ...rnd(), y: (j - m) * S })), ...rest].map((o, j) => ({ k: o.k, y: o.y - j * S })); } if (!can()) { deal(); say('沒有可以連的，重新排過'); }
    }, draw() {
      if (!over && now > end) finish(); tank(); rect(0, 0, TW, TH, 'rgba(4,30,50,.35)'); rect(0, 0, TW, 46, 'rgba(6,28,46,.8)'); txt('分數 ' + score, 14, 24, { color: '#fff', bold: 1, size: 17 }); txt(Math.max(0, Math.ceil((end - now) / 1000)) * !over + ' 秒', 306, 24, { color: SUN, align: 'right', bold: 1, size: 17 });
      txt(ch && ch.length > 2 ? `放開得 ${ch.length * (ch.length - 1) * 5} 分` : '一筆連起 3 顆以上同色泡泡', 160, 68, { color: '#fff', align: 'center', size: 14.5, bold: 1 }); c.save(); c.beginPath(); c.rect(0, Y0 - 4, TW, M * S + 8); c.clip();
      if (ch && ch.length > 1) { c.strokeStyle = 'rgba(255,255,255,.75)'; c.lineWidth = 8; c.lineCap = c.lineJoin = 'round'; c.beginPath(); ch.forEach(([i, j]) => c.lineTo(X0 + (i + .5) * S, Y0 + (j + .5) * S)); c.stroke(); }
      for (let i = 0; i < N; i++) for (let j = 0; j < M; j++) { const o = g[i][j]; o.y *= .8; const x = X0 + (i + .5) * S, y = Y0 + (j + .5) * S + o.y, sel = ch && ch.some(q => q[0] === i && q[1] === j), r = sel ? 23 : 20; c.fillStyle = KC[o.k]; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); if (sel) { c.strokeStyle = '#fff'; c.lineWidth = 2.5; c.stroke(); } mark(o.k, x, y, 7.5); c.fillStyle = 'rgba(255,255,255,.55)'; c.beginPath(); c.arc(x - 9, y - 10, 3.2, 0, 7); c.fill(); }
      pops = pops.filter(p => now - p.t < 420); for (const p of pops) { const q = (now - p.t) / 420; for (let i = 0; i < 6; i++) { const a = i * 1.05; bubble(p.x + Math.cos(a) * 26 * q, p.y + Math.sin(a) * 26 * q - 14 * q, 5 * (1 - q) + 1, .9 * (1 - q)); } } c.restore();
      if (over) { rect(30, 190, 260, 170, 'rgba(6,28,46,.94)', 14); txt('時間到', 160, 228, { size: 25, color: '#fff', align: 'center', bold: 1 }); txt(`分數 ${score}　最佳 ${st.best}`, 160, 264, { color: '#fff', align: 'center' }); button('再玩一次', 80, 294, 160, 46, init, { bg: CORAL, size: 17 }); }
    } };
  }

  // ---------- 原創小遊戲：彈珠台（往下拉彈簧，放手把彈珠射進格子） ----------
  function pins() {
    const L = 14, W = 306, LX = 272, CY = 212, CR = 146, r = 7, FY = TH - 76, SL = [10, 30, 50, 100, 50, 20], S = (LX - L) / 6, KC = ['#5b6fa8', '#3f8f78', '#c9822e', '#d9433f', '#c9822e', '#3f8f78'], PG = []; for (let k = 0; k < 7; k++) for (let j = 0; j < (k % 2 ? 6 : 5); j++) PG.push([L + S * (j + (k % 2 ? .5 : 1)), 246 + k * 44]); for (const k of [0, 2, 4, 6]) PG.push([L + 1, 246 + k * 44], [LX - 3, 246 + k * 44]); PG.push([40, 146, 1], [82, 190], [238, 190], [160, 196]); // 第三個值 1：圓頂左側的彈性擋釘
    let b, pull, grab, left, score, over, last, tips; const Y0 = FY - 34, init = () => { b = null; pull = 0; grab = null; left = 8; score = 0; over = false; last = now; tips = []; };
    const done = () => { left--; b = null; if (!left) { over = true; if (score > st.best) { st.best = score; save('best', score); } } };
    const step = dt => {
      b.vy += 900 * dt; b.x += b.vx * dt; b.y += b.vy * dt; const dx = b.x - 160, dy = b.y - CY, d = Math.hypot(dx, dy); if (b.y < CY) { if (d > CR - r) { const nx = dx / d, ny = dy / d, v = b.vx * nx + b.vy * ny; b.x = 160 + nx * (CR - r); b.y = CY + ny * (CR - r); if (v > 0) { b.vx -= 1.2 * v * nx; b.vy -= 1.2 * v * ny; } } } else if (b.x < L + r) { b.x = L + r; b.vx = Math.abs(b.vx) * .5; } else if (b.x > W - r) { b.x = W - r; b.vx = -Math.abs(b.vx) * .4; }
      if (!b.in) { if (b.y < CY && b.x < LX - r - 2) b.in = true; else if (b.y > CY && b.x < LX + r) { b.x = LX + r; b.vx = Math.abs(b.vx) * .3; } if (b.y > Y0 && b.vy > 0) { b = null; return; } } else if (b.x > LX - r) { b.x = LX - r; b.vx = -Math.abs(b.vx) * .5; }
      for (const [x, y, sp] of PG) { const ax = b.x - x, ay = b.y - y, m = Math.hypot(ax, ay); if (m < r + 4.5 && m) { const nx = ax / m, ny = ay / m, v = b.vx * nx + b.vy * ny; b.x = x + nx * (r + 4.5); b.y = y + ny * (r + 4.5); if (v < 0) { const e = sp ? 1.45 + Math.random() * .4 : 1.55; b.vx -= e * v * nx; b.vy -= e * v * ny; if (v < -60) A.tone(900 + Math.random() * 500, .03, { type: 'triangle', g: .07 }); } b.vx += (Math.random() - .5) * 26; } }
      if (b.in && b.y > FY - 40) for (let i = 1; i < 6; i++) { const x = L + S * i, q = b.x - x; if (Math.abs(q) < r + 1.5) { b.x = x + (q < 0 ? -1 : 1) * (r + 1.5); b.vx = (q < 0 ? -1 : 1) * Math.abs(b.vx) * .4; } }
      if (b.in && b.y > FY - 6) { const i = clamp((b.x - L) / S | 0, 0, 5); score += SL[i]; tips.push({ x: L + S * (i + .5), t: now, s: '+' + SL[i] }); A.tone(500 + SL[i] * 5, .16, { type: 'triangle' }); done(); }
    };
    return { raw: true, enter: init, get score() { return score; }, get left() { return left; }, get ball() { return b; }, down(x, y) { grab = !over && !b && x > 200 && y > TH - 330 ? y : null; }, move(x, y) { if (grab != null) pull = clamp(y - grab, 0, 70); }, up() { if (grab != null && pull > 8) { b = { x: 289, y: Y0, vx: 0, vy: -(560 + pull / 70 * 700), t: now, in: false }; A.tone(200, .08, { type: 'triangle' }); } grab = null; pull = 0; }, draw() {
      const dt = Math.min(.05, (now - last) / 1000); last = now; if (b) { if (now - b.t > 14000) { b.t = now; b.vx += 160; b.vy -= 120; } for (let i = 0, n = Math.ceil(dt * 300); i < n && b; i++) step(dt / n); }
      rect(0, 0, TW, TH, grad(0, TH, '#1b1136', '#41203f')); rect(0, 0, TW, 46, 'rgba(12,6,28,.8)'); txt('分數 ' + score, 14, 24, { color: '#fff', bold: 1, size: 17 }); txt('剩 ' + left + ' 顆', 306, 24, { color: SUN, align: 'right', bold: 1, size: 17 });
      const dome = (g, f) => { c.fillStyle = f; c.beginPath(); c.moveTo(L - g, FY + g); c.lineTo(L - g, CY); c.arc(160, CY, CR + g, Math.PI, 0); c.lineTo(W + g, FY + g); c.fill(); }; dome(9, '#8a4b28'); dome(5, '#c98a4a'); dome(0, grad(66, FY, '#16505a', '#123a4c'));
      c.strokeStyle = 'rgba(255,220,150,.22)'; c.lineWidth = 2; for (const q of [120, 90, 60]) { c.beginPath(); c.arc(160, CY, q, Math.PI * 1.08, Math.PI * 1.92); c.stroke(); } txt('夜市彈珠台', 160, 142, { size: 24, color: '#ffe2a0', align: 'center', bold: 1 });
      SL.forEach((n, i) => { rect(L + S * i, FY - 40, S, 40, KC[i]); txt(n, L + S * (i + .5), FY - 19, { size: 16, color: '#fff', align: 'center', bold: 1 }); if (i) rect(L + S * i - 1.5, FY - 46, 3, 46, '#f0d9a8', 1.5); }); rect(LX - 2, CY, 4, FY - CY, '#c98a4a', 2);
      for (const [x, y, sp] of PG) { if (sp) { c.fillStyle = '#d9433f'; c.beginPath(); c.arc(x, y, 7.5, 0, 7); c.fill(); } c.fillStyle = 'rgba(0,0,0,.3)'; c.beginPath(); c.arc(x + 1.5, y + 3, 4.5, 0, 7); c.fill(); c.fillStyle = '#ffd778'; c.beginPath(); c.arc(x, y, 4.5, 0, 7); c.fill(); }
      const py = Y0 + 9 + pull * .32; c.strokeStyle = '#cfd4da'; c.lineWidth = 2; c.beginPath(); for (let i = 0; i <= 10; i++) c.lineTo(283 + i % 2 * 12, py + 5 + (FY - py - 5) * i / 10); c.stroke(); rect(279, py - 2, 20, 7, '#d9433f', 2); const q = b || (over ? null : { x: 289, y: Y0 + pull * .32 }); if (q) { const g = c.createRadialGradient(q.x - 2, q.y - 3, 1, q.x, q.y, r); g.addColorStop(0, '#fff'); g.addColorStop(1, '#8fb4c9'); c.fillStyle = g; c.beginPath(); c.arc(q.x, q.y, r, 0, 7); c.fill(); }
      tips = tips.filter(p => now - p.t < 900); for (const p of tips) { c.globalAlpha = 1 - (now - p.t) / 900; txt(p.s, p.x, FY - 56 - (now - p.t) * .03, { size: 20, color: SUN, align: 'center', bold: 1 }); } c.globalAlpha = 1; if (!over) txt(b ? '' : '按住右下角往下拉，放手發射', 160, FY + 32, { size: 15, color: '#fff', align: 'center', bold: 1 });
      if (over) { rect(30, 230, 260, 170, 'rgba(20,10,34,.94)', 14); txt('彈珠打完了', 160, 268, { size: 25, color: '#fff', align: 'center', bold: 1 }); txt(`分數 ${score}　最佳 ${st.best}`, 160, 304, { color: '#fff', align: 'center' }); button('再玩一次', 80, 334, 160, 46, init, { bg: CORAL, size: 17 }); }
    } };
  }

  // ---------- 原創小遊戲：調車場（切換轉轍器，把列車送到同色車站） ----------
  function yard() {
    const KC = ['#d9533b', '#e8ae2e', '#3a9a72', '#3f7fc0'], KN = ['紅', '黃', '綠', '藍'], SX = [46, 122, 198, 274], SY = TH - 108, J = [[160, 178], [84, 330], [236, 330]];
    const bez = (a, b) => Array.from({ length: 25 }, (_, i) => { const t = i / 24, u = 1 - t, m = (a[1] + b[1]) / 2; return [u ** 3 * a[0] + 3 * u * u * t * a[0] + 3 * u * t * t * b[0] + t ** 3 * b[0], u ** 3 * a[1] + 3 * u * u * t * m + 3 * u * t * t * m + t ** 3 * b[1]]; }), R = { a: bez([160, 20], J[0]) }; [0, 1].forEach(i => { R['a' + i] = bez(J[0], J[i + 1]); [0, 1].forEach(k => { R['a' + i + k] = bez(J[i + 1], [SX[i * 2 + k], SY]); }); });
    let sw, T, score, miss, over, last, gap, tips; const init = () => { sw = [0, 0, 1]; T = []; score = miss = 0; over = false; last = now; gap = 0; tips = []; }, finish = () => { over = true; if (score > st.best) { st.best = score; save('best', score); } };
    const at = (t, back) => { let d = back; const L = t.tr; for (let i = L.length - 1; i > 0; i--) { const s = Math.hypot(L[i][0] - L[i - 1][0], L[i][1] - L[i - 1][1]); if (s >= d) { const q = d / (s || 1); return [L[i][0] + (L[i - 1][0] - L[i][0]) * q, L[i][1] + (L[i - 1][1] - L[i][1]) * q, Math.atan2(L[i][1] - L[i - 1][1], L[i][0] - L[i - 1][0])]; } d -= s; } return null; };
    const line = (P, w, f) => { c.strokeStyle = f; c.lineWidth = w; c.beginPath(); P.forEach(p => c.lineTo(p[0], p[1])); c.stroke(); };
    return { raw: true, enter: init, get score() { return score; }, get miss() { return miss; }, get trains() { return T; }, get sw() { return sw; }, down(x, y) { if (over) return; const i = J.findIndex(p => Math.hypot(p[0] - x, p[1] - y) < 48); if (i >= 0) { sw[i] ^= 1; A.tone(320 + sw[i] * 90, .06, { type: 'square', g: .05 }); } }, draw() {
      const dt = Math.min(.05, (now - last) / 1000); last = now; if (!over) {
        if ((gap -= dt) < 0) { gap = Math.max(1.7, 3.4 - score / 150); T.push({ k: Math.random() * 4 | 0, seg: 'a', i: 0, tr: [[160, 20]] }); }
        for (const t of T) { let m = (70 + Math.min(60, score / 4)) * dt; while (m > 0 && !t.end) { const P = R[t.seg], [x, y] = t.tr[t.tr.length - 1], n = P[t.i + 1]; if (!n) { if (t.seg.length === 3) { t.end = now; const s = +t.seg[1] * 2 + +t.seg[2], good = s === t.k; if (good) { score += 10; A.tone(660, .1, { type: 'triangle' }); A.tone(880, .14, { type: 'triangle', at: .08 }); } else { miss++; A.tone(170, .25, { type: 'triangle' }); } tips.push({ x: SX[s], t: now, s: good ? '+10' : '送錯站', good }); if (miss >= 3) finish(); break; } t.seg += sw[t.seg.length === 1 ? 0 : +t.seg[1] + 1]; t.i = 0; continue; } const d = Math.hypot(n[0] - x, n[1] - y); if (d <= m) { t.tr.push(n); t.i++; m -= d; } else { t.tr.push([x + (n[0] - x) / d * m, y + (n[1] - y) / d * m]); m = 0; } } } T = T.filter(t => !t.end || now - t.end < 500);
      }
      const h = new Date().getHours(), night = h < 6 || h >= 18; rect(0, 0, TW, TH, night ? '#2b3d3a' : '#a9bf92'); for (let i = 0; i < 30; i++) { c.fillStyle = night ? 'rgba(20,40,34,.5)' : 'rgba(90,130,84,.4)'; c.beginPath(); c.arc(i * 97 % 320, 70 + i * 131 % (TH - 190), 6 + i % 4 * 3, 0, 7); c.fill(); } c.lineCap = 'butt';
      for (const k in R) { line(R[k], 22, night ? '#59544c' : '#b8a98f'); c.setLineDash([4, 7]); line(R[k], 17, '#6a5140'); c.setLineDash([]); line(R[k], 10, '#aeb4b8'); line(R[k], 6.5, night ? '#59544c' : '#b8a98f'); } const act = ['a', 'a' + sw[0], 'a0' + sw[1], 'a1' + sw[2]]; c.globalAlpha = .5; for (const k of act.slice(1)) line(R[k].slice(0, 12), 5, '#fff'); c.globalAlpha = 1;
      SX.forEach((x, i) => { rect(x - 34, SY - 6, 68, 62, KC[i], 9); rect(x - 28, SY + 22, 56, 28, '#fff', 5); txt(KN[i] + '站', x, SY + 36.5, { size: 16, color: INK, align: 'center', bold: 1 }); c.fillStyle = 'rgba(0,0,0,.2)'; c.beginPath(); c.moveTo(x - 38, SY - 4); c.lineTo(x, SY - 24); c.lineTo(x + 38, SY - 4); c.fill(); });
      for (const t of T) for (let k = 2; k >= 0; k--) { const p = at(t, k * 21 + .01); if (!p) continue; c.save(); c.translate(p[0], p[1]); c.rotate(p[2]); c.globalAlpha = t.end ? Math.max(0, 1 - (now - t.end) / 500) : 1; rect(-9.5, -8, 19, 16, 'rgba(0,0,0,.25)', 4); rect(-9.5, -9, 19, 16, KC[t.k], k ? 3 : 6); rect(-6, -5.5, 12, 9, 'rgba(255,255,255,.8)', 2); c.restore(); }
      J.forEach(([x, y], i) => { c.fillStyle = 'rgba(0,0,0,.25)'; c.beginPath(); c.arc(x, y + 2, 21, 0, 7); c.fill(); c.fillStyle = '#fff'; c.beginPath(); c.arc(x, y, 20, 0, 7); c.fill(); c.save(); c.translate(x, y); c.rotate(sw[i] ? -.62 : .62); c.strokeStyle = CORAL; c.lineWidth = 4.5; c.lineCap = c.lineJoin = 'round'; c.beginPath(); c.moveTo(0, -11); c.lineTo(0, 11); c.moveTo(-6, 4.5); c.lineTo(0, 11); c.lineTo(6, 4.5); c.stroke(); c.restore(); });
      rect(0, 0, TW, 46, 'rgba(18,32,44,.9)'); txt('分數 ' + score, 14, 30, { color: '#fff', bold: 1, size: 17 }); for (let i = 0; i < 3; i++) { c.fillStyle = i < miss ? '#5b666e' : '#ff7a5c'; c.beginPath(); c.arc(260 + i * 20, 29, 6.5, 0, 7); c.fill(); } if (!over && !score) { rect(34, 56, 252, 26, 'rgba(18,32,44,.75)', 13); txt('點圓鈕換軌道，把列車送到同色站', 160, 69.5, { color: '#fff', align: 'center', size: 14 }); }
      tips = tips.filter(p => now - p.t < 900); for (const p of tips) { c.globalAlpha = 1 - (now - p.t) / 900; txt(p.s, p.x, SY - 40 - (now - p.t) * .03, { size: 19, color: p.good ? '#fff' : '#ffd0c4', align: 'center', bold: 1 }); } c.globalAlpha = 1;
      if (over) { rect(30, 220, 260, 170, 'rgba(18,32,44,.95)', 14); txt('今天收班了', 160, 258, { size: 25, color: '#fff', align: 'center', bold: 1 }); txt(`分數 ${score}　最佳 ${st.best}`, 160, 294, { color: '#fff', align: 'center' }); button('再玩一次', 80, 324, 160, 46, init, { bg: CORAL, size: 17 }); }
    } };
  }

  // ---------- 動態島：平時是膠囊開孔，有事時展開 ----------
  const live = () => bg ? 'timer' : A.playing() >= 0 && !top().modal ? 'music' : torch ? 'torch' : null;
  function island() {
    const on = power === 'on', L = on ? live() : null, msg = !on ? null : toast ? toast.s : qi && now - qiAt < 3000 ? `磁吸充電中　${bat | 0}%` : null; let w = 102, h = 30; if (msg) { c.font = `600 15px ${FONT}`; w = Math.min(300, Math.max(150, c.measureText(msg).width + 44)); h = 62; } else if (L) w = 170; isw += (w - isw) * .22; ish += (h - ish) * .22; const y = 9 - SA; rect(160 - isw / 2, y, isw, ish, '#000', Math.min(ish / 2, 24));
    if (msg && ish > 48) { c.globalAlpha = clamp((ish - 48) / 10, 0, 1); txt(msg, 160, y + 44, { size: 15, color: toast ? '#fff' : '#7fe0b4', align: 'center', bold: 1, max: 280 }); c.globalAlpha = 1; } else if (L && !msg && isw > 150 && ish < 40) { const X = 160 - isw / 2 + 18, Z = 160 + isw / 2 - 19; if (L === 'timer') { glyph('timer', X, y + 15, .62, SUN, 3); txt(ms(Math.max(0, (bg.end - now) / 1000)), Z - 1, y + 15.5, { size: 11.5, color: SUN, align: 'center', bold: 1 }); } else if (L === 'music') { glyph('music', X, y + 15, .62, '#ff9f7a', 3); for (let i = 0; i < 4; i++) { const v = 4 + 5 * Math.abs(Math.sin(now * .006 + i * 1.7)); rect(Z - 9 + i * 5, y + 15 - v, 3, v * 2, '#ff9f7a', 1.5); } } else { c.fillStyle = SUN; c.beginPath(); c.arc(X, y + 15, 5, 0, 7); c.fill(); txt('燈', Z, y + 15.5, { size: 12, color: SUN, align: 'center', bold: 1 }); } }
  }
  const islandTap = () => { const L = live(); if (!L || top().lock || top().modal) return false; shadeTo = 0; peek = null; if (L === 'torch') lightSet(false); else push(L === 'timer' ? timer() : music()); A.click(); return true; };

  // ---------- 瀏海全螢幕：安全區、狀態列、底部橫條 ----------
  function edges() {
    const el = c.canvas, k = el.width / TW, w = el.width, a = Math.round(SA * k) + 1, b = Math.round((SA + TH) * k) - 2, on = power === 'on'; c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.drawImage(el, 0, a, w, 1, 0, 0, w, a); c.drawImage(el, 0, b, w, 1, 0, b + 1, w, el.height - b - 1); c.restore(); // 把內容的最上、最下一列延伸到安全區
    if (on && stat && (!spec.island || isw < 215)) { c.save(); if (spec.island) { c.translate(0, -2.5); c.globalAlpha = clamp((215 - isw) / 30, 0, 1); } const f = shade > .5 ? INK : '#fff'; if (shade < .3) txt(hm(new Date()), 43, 4.5, { size: 15, color: f, align: 'center', bold: 1 }); for (let i = 0; i < 4; i++) rect(250.5 + i * 4.5, 8 - i * 2.4, 3, 2.6 + i * 2.4, f, 1); if (qi) { c.fillStyle = f; bolt(278.5, 4.5, .75); } else txt('5G', 278.5, 5, { size: 10, color: f, align: 'center', bold: 1 }); c.strokeStyle = f; c.lineWidth = 1.2; c.beginPath(); c.roundRect(290, -.5, 20, 10.5, 3); c.stroke(); rect(292, 1.5, 16 * bat / 100, 6.5, qi ? '#5fd39a' : f, 1.5); rect(311, 3, 1.6, 4, f, 1); c.restore(); }
    if (on) { c.save(); c.globalCompositeOperation = 'difference'; rect(104, TH + SB - 10, 112, 4.5, '#e8e8e8', 2.2); c.globalCompositeOperation = 'saturation'; rect(104, TH + SB - 10, 112, 4.5, '#888', 2.2); c.restore(); }
    c.fillStyle = '#000'; c.beginPath(); c.rect(-1, -SA - 1, TW + 2, TH + SA + SB + 2); c.roundRect(0, -SA, TW, TH + SA + SB, spec.corner || 39); c.fill('evenodd'); if (spec.island) { island(); return; } const y = -SA; c.beginPath(); c.moveTo(66, y - 1); c.quadraticCurveTo(73, y, 73, y + 7); c.lineTo(73, y + 9); c.arc(91, y + 9, 18, Math.PI, Math.PI / 2, true); c.lineTo(229, y + 27); c.arc(229, y + 9, 18, Math.PI / 2, 0, true); c.lineTo(247, y + 7); c.quadraticCurveTo(247, y, 254, y - 1); c.fill();
  }

  // ---------- 無線充電 ----------
  function drawCharge() {
    const t = (now - qiAt) / 1000; if (spec.island || !qi || t > 2.8 || top().modal) return; const a = Math.min(1, t * 5, (2.8 - t) * 3), y = TH / 2 - 20; c.save(); c.globalAlpha = a; rect(0, 0, TW, TH, 'rgba(4,20,36,.78)'); for (let i = 0; i < 9; i++) { const q = (t * .6 + i / 9) % 1; const bx = 160 + Math.sin(i * 2.4 + q * 5) * 62, by = y + 190 - q * 330; if (TK) bubble(bx, by, 4 + i % 4 * 2, .6 * (1 - q)); else { c.fillStyle = `rgba(255,201,77,${.8 * (1 - q)})`; c.beginPath(); c.arc(bx, by, 2 + i % 3, 0, 7); c.fill(); } }
    c.lineWidth = 9; c.lineCap = 'round'; c.strokeStyle = 'rgba(255,255,255,.18)'; c.beginPath(); c.arc(160, y, 76, 0, 7); c.stroke(); c.strokeStyle = '#7fe0b4'; c.beginPath(); c.arc(160, y, 76, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * bat / 100 * Math.min(1, t * 1.6)); c.stroke();
    c.fillStyle = '#7fe0b4'; bolt(160, y - 30, 1.5); txt((bat | 0) + '%', 160, y + 16, { size: 40, color: '#fff', align: 'center' }); txt(spec.mag ? '磁吸充電中' : '無線充電中', 160, y + 112, { size: 17, color: '#fff', align: 'center', bold: 1 }); c.restore();
  }
  function bolt(x, y, k) { c.beginPath(); [[2, -10], [-6, 2], [-.5, 2], [-2, 10], [6, -2], [.5, -2]].forEach(([a, b]) => c.lineTo(x + a * k, y + b * k)); c.fill(); }

  // ---------- 捷徑選單 ----------
  function drawPeek() {
    if (P && spec.press && !peek && !P.moved && !P.held && shadeTo === 0 && now - P.t > 420) { const z = [...zones].reverse().find(z => P.x >= z.x && P.x < z.x + z.w && P.y >= z.y && P.y < z.y + z.h); if (z && z.hold) { P.held = true; peek = { L: z.hold(), z, t: now }; A.click(); } }
    if (!peek) return; zones = []; const q = Math.min(1, (now - peek.t) / 140), { L, z } = peek, h = L.length * 48, x = clamp(z.x + z.w / 2 - 100, 12, TW - 212), y = z.y + z.h + 8 + h > TH - 60 ? z.y - h - 8 : z.y + z.h + 8; rect(0, 0, TW, TH, `rgba(8,24,18,${.5 * q})`); zone(0, 0, TW, TH, () => { peek = null; });
    c.save(); c.globalAlpha = q; c.translate(0, (1 - q) * (y > z.y ? -12 : 12)); rect(x, y, 200, h, SAND, 14); L.forEach(([n, fn], i) => { if (zone(x, y + i * 48, 200, 48, () => { peek = null; fn(); })) rect(x + 4, y + i * 48 + 4, 192, 40, PALE, 10); txt(n, x + 18, y + i * 48 + 24.5, { size: 16, bold: 1 }); if (i) rect(x + 14, y + i * 48, 172, 1, PALE); }); c.restore();
  }

  // ---------- 下拉通知 ----------
  function drawShade() {
    shade += (shadeTo - shade) * .3; if (Math.abs(shade - shadeTo) < .004) shade = shadeTo; if (P && P.shade != null) shade = P.shade; if (shade <= 0) return; zones = []; const y0 = (shade - 1) * 372; rect(0, 0, TW, TH, `rgba(0,0,0,${.45 * shade})`); zone(0, 372, TW, TH - 372, () => { shadeTo = 0; });
    c.save(); c.translate(0, y0); rect(0, -20, TW, 392, SAND, 16); const z0 = zones.length; const d = new Date(); txt(hm(d), 18, 34, { size: 30 }); txt(`${d.getMonth() + 1} 月 ${d.getDate()} 日 週${WEEK[d.getDay()]}`, 302, 36, { size: 14, align: 'right', color: '#736d5e' });
    [['手電筒', torch, () => lightSet(!torch)], ['靜音', !A.vol.v, () => { A.vol.v = A.vol.v ? 0 : 5; }], ['高亮度', st.bright >= 1, () => { st.bright = st.bright >= 1 ? .5 : 1; }]].forEach(([n, on, fn], i) => button(n, 12 + i * 101, 64, 94, 46, fn, { bg: on ? SUN : PALE, color: INK }));
    let y = 126; const card = (id, a, b, fn) => { zone(12, y, 296, 58, fn); rect(12, y, 296, 58, CARD, 10); pebble(42, y + 29, 18, y, TEAL); glyph(id, 42, y + 29, .75); txt(a, 72, y + 20, { bold: 1, max: 220 }); txt(b, 72, y + 40, { size: 13, color: '#736d5e', max: 224 }); y += 66; };
    if (A.playing() >= 0) card('music', A.TUNES[A.playing()].name, '正在播放，點一下開啟', () => { shadeTo = 0; push(music()); }); chats.filter(q => q.n).slice(0, 3).forEach(q => card('chat', q.who, q.m[q.m.length - 1][1], () => { shadeTo = 0; openChat(q.who); })); if (y === 126) txt('沒有新通知', 160, 190, { align: 'center', color: '#7b7566' }); rect(135, 356, 50, 4, KEYD, 2); zones.slice(z0).forEach(z => { z.y += y0; }); c.restore();
  }

  // ---------- 觸控分派 ----------
  function touch(type, x, y) {
    y -= SA; if (type === 'down' && power === 'sleep' && spec.faceId) { wake(); P = null; return; } // 輕點喚醒
    if (power !== 'on') return; lastTouch = now; const s = top();
    if (type === 'down') { P = { sys: SB && y > TH - 10 && !s.lock && !s.modal && !peek, t: now, x, y, x0: x, y0: y, dx: 0, dy: 0, moved: false, axis: '', sy: s.sy || 0, pull: !peek && !s.lock && !s.modal && y < 26 && shadeTo === 0 }; if (!P.pull && !P.sys && shadeTo === 0) s.down && s.down(x, y); return; }
    if (!P) return;
    if (type === 'move') { P.x = x; P.y = y; P.dx = x - P.x0; P.dy = y - P.y0; if (!P.moved && Math.hypot(P.dx, P.dy) > 9) { P.moved = true; P.axis = Math.abs(P.dx) > Math.abs(P.dy) ? 'x' : 'y'; } if (P.sys || P.held || peek) return; if (P.pull) { P.shade = clamp(y / 372, 0, 1); return; } if (shadeTo) { if (P.moved && P.dy < 0) P.shade = clamp(1 + P.dy / 372, 0, 1); return; } if (s.move) s.move(x, y); if (s.scroll && P.moved) s.sy = clamp(P.sy - P.dy, 0, s.max || 0); return; }
    const q = P; P = null; if (spec.island && !q.moved && !q.held && q.y0 < 18 && Math.abs(q.x0 - 160) < 85 && islandTap()) return; if (q.sys && q.moved) { if (q.dy < -45) { if (shadeTo) shadeTo = 0; else { home(); page = 0; } } return; } if (q.held || (peek && q.moved)) return; if (q.pull) { if (q.moved) { shade = q.shade || 0; shadeTo = shade > .22 ? 1 : 0; } return; } if (shadeTo && q.moved) { if (q.shade != null) { shade = q.shade; shadeTo = shade > .75 ? 1 : 0; } return; }
    if (!shadeTo && !q.sys) { s.up && s.up(x, y); if (q.moved && s.swipe && q.axis === 'x') s.swipe(q.dx); }
    if (!q.moved || (s.raw && !shadeTo)) { const z = [...zones].reverse().find(z => q.x0 >= z.x && q.x0 < z.x + z.w && q.y0 >= z.y && q.y0 < z.y + z.h && x >= z.x && x < z.x + z.w && y >= z.y && y < z.y + z.h); if (z) { if (!s.raw || shadeTo) A.click(); z.fn(x, y); } }
  }
  function boot() { for (const s of stack) s.leave && s.leave(); stopCam(); A.stop(); lightSet(false); bg = null; stack = [lockScreen()]; locked = true; lockY = 0; shade = shadeTo = 0; power = 'boot'; bootAt = lastTouch = now; }
  const sleep = () => { while (stack.length > 1) { if (top().modal) return; pop(); } power = 'sleep'; shade = shadeTo = 0; P = null; }, wake = () => { power = 'on'; lastTouch = now; if (!top().modal) { stack = [lockScreen()]; locked = true; lockY = 0; } };
  boot();

  return {
    get power() { return power; }, get screen() { return top(); }, photos, touch, get zones() { return zones; }, get locked() { return locked; }, get shade() { return shadeTo; }, get peek() { return peek; },
    get charging() { return qi; }, get battery() { return bat; },
    charge(v) { qi = v; if (!v) { if (power === 'on') say(spec.mag ? '已取下充電器' : '已離開充電板'); return; } qiAt = now; lastTouch = now; A.tone(587, .12, { type: 'triangle' }); A.tone(880, .22, { type: 'triangle', at: .1 }); if (power === 'sleep') wake(); },
    lit: () => power === 'on' && now - lastTouch < 45000,
    incoming() { if (power === 'off' || power === 'boot' || stack.some(s => s.modal)) return; if (power === 'sleep') wake(); shadeTo = shade = 0; P = null; lastTouch = now; const e = contacts[Math.random() * 4 | 0]; call(e[1], true); },
    key(k) {
      if (k === 'power') { A.click(); if (power === 'on') { if (top().modal) top().hush(); else sleep(); } else if (power === 'sleep') wake(); else if (power === 'off') boot(); return; }
      if (k === 'home' && spec.haptic && navigator.vibrate) navigator.vibrate(12); // 固態主畫面鍵：不會下沉，改用震動回饋
      if (k === 'home' && power === 'sleep' && spec.softBack) wake(); // 只有 Home 鍵的機型可用它喚醒
      if (k === 'home' && power === 'on' && spec.touchId && top().lock) fp = now;
      if (k === 'action') { A.click(); if (power === 'sleep') wake(); if (power === 'on') say('按住：' + ACT[st.act][0]); return; }
      if (k === 'mute') { A.click(); A.vol.v = A.vol.v ? 0 : 5; if (power === 'on') say(A.vol.v ? '鈴聲開啟' : '靜音'); return; }
      if (power !== 'on') return; lastTouch = now; const s = top();
      if (k[0] === 'v') { if (s.vol) return s.vol(k === 'v+' ? 1 : -1); if (s.ringing) return s.hush(); A.vol.v = clamp(A.vol.v + (k === 'v+' ? 1 : -1), 0, 8); say('音量 ' + A.vol.v); return A.tone(700, .06); }
      if (['home', 'back', 'menu', 'search'].includes(k)) { A.tone(180, .03, { g: .2 }); if (k === 'home' && s.lock && s.open) s.open(); if (s.lock || s.modal) return; if (peek) { peek = null; return; } if (shadeTo) { shadeTo = 0; if (k !== 'home') return; } if (k === 'home') { home(); page = 0; } else if (k === 'back') pop(); else if (k === 'menu') s.menu ? s.menu() : push(settings()); else push(people()); return; }
      if (k === 'cam' && !s.lock && !s.modal && !s.vol) return push(camera()); s.key && s.key(k);
    },
    longKey(k) { if (k === 'action') { if (power !== 'on' || top().modal) return; const a = ACT[st.act]; if (a[2] && top().lock) say('請先解鎖'); else { toast = null; a[1](); } if (navigator.vibrate) navigator.vibrate(18); return; } if (k === 'power' && (power === 'on' || power === 'sleep')) { for (const s of stack) s.leave && s.leave(); stack = [lockScreen()]; lightSet(false); A.stop(); power = 'off'; } else if (k === 'home' && power === 'on' && spec.touchId && top().lock) unlock(); else if (k === 'home' && power === 'on' && !top().lock && !top().modal) push(drawer()); },
    frame(ctx, t) { if (!SA) return this.paint(ctx, t); stat = false; ctx.save(); ctx.translate(0, SA); this.paint(ctx, t); edges(); ctx.restore(); },
    paint(ctx, t) {
      c = ctx; if (qi) bat = Math.min(100, bat + clamp(t - now, 0, 1000) / 4000); now = t; if (bg && now >= bg.end && (power === 'on' || power === 'sleep') && !top().modal) { bg = null; if (power === 'sleep') wake(); A.play(st.ring, { loop: false }); say('計時結束'); } if (power === 'off' || power === 'sleep') { rect(0, 0, TW, TH, '#000'); if (spec.aod && power === 'sleep') { const d = new Date(); txt(hm(d), 160, 112, { size: 80, color: '#7d858b', align: 'center' }); txt(`${d.getMonth() + 1} 月 ${d.getDate()} 日　週${WEEK[d.getDay()]}`, 160, 172, { size: 18, color: '#6b7379', align: 'center', bold: 1 }); if (bg) txt('計時 ' + ms((bg.end - now) / 1000), 160, 214, { size: 17, color: '#8a6d33', align: 'center', bold: 1 }); } return; }
      if (power === 'boot') { const p = (now - bootAt) / 2600; rect(0, 0, TW, TH, '#0a1a1f'); const y = 300 - 90 * Math.min(1, p * 1.3), g = c.createRadialGradient(160, y, 6, 160, y, 130); g.addColorStop(0, AU ? 'rgba(120,235,190,.9)' : 'rgba(255,205,110,.9)'); g.addColorStop(1, 'transparent'); c.globalAlpha = Math.min(1, p * 3); rect(0, 0, TW, TH, g); c.fillStyle = SUN; c.beginPath(); c.arc(160, y, 26, 0, 7); c.fill(); rect(0, 262, TW, TH - 262, '#0a1a1f'); rect(60, 262, 200, 2, 'rgba(255,255,255,.5)'); txt(ST ? '小站' : NM ? '夜市' : TK ? '水族箱' : GD ? '溫室' : RN ? '雨窗' : PA ? '摺紙日和' : AU ? '極光口袋' : '拾光桌面', 160, 304, { size: 22, color: '#fff', align: 'center', bold: 1 }); c.globalAlpha = 1; if (p >= 1) { power = 'on'; lastTouch = now; } return; }
      zones = []; const s = top(), q = s === homeScreen || s.lock || !s.t0 ? 1 : Math.min(1, (now - s.t0) / 170), e = 1 - (1 - q) ** 3; if (e < 1) { rect(0, 0, TW, TH, '#0a1a1f'); c.save(); c.globalAlpha = e; c.translate(0, (1 - e) * 46); s.draw(); c.restore(); c.globalAlpha = 1; } else if (P && P.sys && P.moved && P.dy < 0 && s !== homeScreen && !shadeTo) { const g = Math.min(1, -P.dy / 320), k = 1 - .5 * g; backdrop(); c.save(); c.translate(160 + P.dx * .5 * g - 160 * k, TH / 2 - TH / 2 * k - 40 * g); c.scale(k, k); c.beginPath(); c.roundRect(0, 0, TW, TH, 34); c.clip(); s.draw(); c.restore(); } else s.draw(); if (!s.lock && !s.modal) drawShade(); if (s.lock || s.modal) peek = null; else drawPeek();
      drawCharge();
      if (toast) { if (now > toast.until) toast = null; else if (!spec.island) { c.font = `600 15px ${FONT}`; const w = c.measureText(toast.s).width + 36; rect(160 - w / 2, 366 + E, w, 38, 'rgba(8,26,32,.9)', 19); txt(toast.s, 160, 385.5 + E, { color: '#fff', align: 'center', bold: 1 }); } }
      const idle = now - lastTouch, dim = idle > 45000 && !s.modal && A.playing() < 0 ? .6 : (1 - st.bright) * .45; if (dim) rect(0, 0, TW, TH, `rgba(0,0,0,${dim})`);
    },
  };
}
