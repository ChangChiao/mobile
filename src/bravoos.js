// BB Call（數字型呼叫器）的系統：12 位段碼液晶。操作、字樣與容量依 Bravo Plus 說明書（6881012B23-D）；音效為合成
import * as A from './audio.js';
export const W = 380, H = 86, MAX = 16, CHARS = 160, LEN = 20; const DATA = 'bravo.data', DIG = 12, { min, max } = Math, pad = n => String(n).padStart(2, '0');
export const CODES = { 520: '我愛你', 530: '我想你', 1314: '一生一世', 5201314: '我愛你一生一世', 9420: '就是愛你', 1711: '一心一意', '0837': '你別生氣', 687: '對不起', 7456: '氣死我了', 596: '我走了', 886: '拜拜囉', 3166: '再見（日文諧音）' };
const MENU = ['SET TIME', 'ERASE ALL'], POS = ['關機', '靜音（震動）', '開機（鈴聲）'];
export function createBravo() {
  const now = () => performance.now(), fresh = { sw: 2, bat: true, off: 0, over: false, msgs: [] }; let D; try { D = JSON.parse(localStorage.getItem(DATA)); } catch { /* 忽略 */ } D = { ...fresh, ...D };
  const save = () => { try { localStorage.setItem(DATA, JSON.stringify(D)); } catch { /* 忽略 */ } };
  let mode = 'stand', i = 0, scr = 0, t0 = 0, only = false, menu = 0, field = 0, clk = 0, flash = null, alert = null, light = -9e9, held = false, last = -9e9, remind = 0, toast = '', toastT = -9e9, buf = '', mail = [];
  const on = () => D.sw > 0 && D.bat, say = s => { toast = s; toastT = now(); }, go = m => { mode = m; t0 = now(); }, show = (s, ms, then) => { flash = { s, end: now() + ms, then }; }, beep = (f, d, at = 0) => A.tone(f, d, { type: 'square', g: .04, at });
  const minute = () => { const d = new Date(); return (d.getHours() * 60 + d.getMinutes() + D.off + 2880) % 1440; }, time = m => `${(m / 60 | 0) % 12 || 12}:${pad(m % 60)}${m < 720 ? 'A' : 'P'}`, unread = () => D.msgs.filter(m => !m.read).length, total = () => D.msgs.reduce((s, m) => s + m.n.length, 0);
  const ring = (ms, full) => { alert = { t: now(), ms, full, k: -1 }; }, boot = () => { go('stand'); flash = null; if (on()) ring(4000, true); else alert = null; };
  // ---------- 收訊 ----------
  function deliver(n) {
    if (!on()) return say(D.bat ? '呼叫器沒開機，這則沒收到' : '呼叫器沒裝電池，這則沒收到');
    const same = D.msgs.find(m => m.n === n); if (same) Object.assign(same, { t: minute(), read: false, dup: true });
    else { while (D.msgs.length >= MAX || total() + n.length > CHARS) { let k = D.msgs.findIndex(m => m.read && !m.lock); if (k < 0) { k = D.msgs.findIndex(m => !m.lock); D.over = true; } D.msgs.splice(k, 1); } D.msgs.push({ n, t: minute(), read: false }); }
    go('stand'); flash = null; ring(8000); remind = now(); save();
  }
  const send = n => { n = n.replace(/[^\d-]/g, '').slice(0, LEN); if (!n) return false; mail.push({ n, at: now() + 2200 }); say(`已留言 ${n}，轉送中`); return true; };
  // ---------- 讀訊息 ----------
  const screens = m => Math.ceil(m.n.length / DIG) + 1, open = k => { i = k; scr = 0; go('read'); const m = D.msgs[i]; m.read = true; D.over = false; if (m.dup) { delete m.dup; show('DUPLICATE', 2000, () => { t0 = now(); }); } if (CODES[m.n]) say(`${m.n}：${CODES[m.n]}`); save(); };
  const next = auto => { if (scr + 1 < screens(D.msgs[i])) { scr++; t0 = now(); return; } const k = D.msgs.findIndex((m, j) => only ? !m.read : j > i); if (k < 0 || auto) go('stand'); else open(k); };
  function read() {
    if (mode === 'read') return next(); if (mode === 'menu') { if (menu) { D.msgs = D.msgs.filter(m => m.lock || !m.read); save(); go('stand'); } else { clk = minute(); field = 0; go('time'); } return; }
    if (mode === 'time') { const h = clk / 60 | 0, m = clk % 60; clk = field === 0 ? (h + 1) % 24 * 60 + m : field === 1 ? h * 60 + (m + 10) % 60 : h * 60 + (m / 10 | 0) * 10 + (m + 1) % 10; t0 = now(); return; }
    if (!D.msgs.length) return show('NO PAGES', 2000); only = unread() > 0; open(only ? D.msgs.findIndex(m => !m.read) : 0);
  }
  function menuKey() {
    if (mode === 'read') { const m = D.msgs[i]; if (!m.lock && D.msgs.filter(q => q.lock).length >= 5) return show('HOLD FULL', 2000); m.lock = !m.lock; t0 = now(); return save(); }
    if (mode === 'time') { t0 = now(); if (++field > 2) { const d = new Date(); D.off = clk - d.getHours() * 60 - d.getMinutes(); save(); go('stand'); } return; }
    if (mode !== 'menu') { menu = 0; return go('menu'); } if (++menu >= MENU.length) go('stand'); else t0 = now();
  }
  const slideTo = v => { if (v === D.sw) return false; D.sw = v; A.slide(); say(POS[v]); save(); boot(); return true; }, lamp = () => { A.click(); if (!on()) return; const T = now(); if (T - last < 500) { go('stand'); flash = alert = null; } last = T; light = T; };
  function dial(c) { if (c === '#') { if (!send(buf)) return say('先按數字，再按 # 送出'); buf = ''; A.dtmf('#'); } else if (c === 'c') buf = buf.slice(0, -1); else if (buf.length < LEN) { buf += c === '*' ? '-' : c; A.dtmf(c); } if (c !== '#') say(buf ? `留言 ${buf}` : '留言已清空'); }
  function text(T) {
    if (alert && alert.full) return '8'.repeat(DIG); if (flash) return flash.s; if (mode === 'read') { const m = D.msgs[i]; return scr < screens(m) - 1 ? m.n.slice(scr * DIG, scr * DIG + DIG) : `${pad(i + 1)} ${time(m.t).padStart(6)}`; } if (mode === 'menu') return MENU[menu];
    if (mode === 'time') { let s = time(clk).padStart(6); if (T % 700 > 420 && !held) s = field === 0 ? '  ' + s.slice(2) : field === 1 ? s.slice(0, 3) + ' ' + s.slice(4) : s.slice(0, 4) + ' ' + s.slice(5); return '  ' + s; }
    const u = unread(); return u ? D.over ? 'OVERFLOW' : ` ${u} PAGE${u > 1 ? 'S' : ''}` : D.msgs.length >= MAX || total() >= CHARS ? 'MEMORY FULL' : '  ' + time(minute()).padStart(6);
  }
  function tick(T) {
    for (const m of mail.filter(m => T >= m.at)) { mail = mail.filter(q => q !== m); deliver(m.n); } if (!on()) return; if (flash && T > flash.end) { const f = flash.then; flash = null; f && f(); }
    if (alert) { if (T - alert.t > alert.ms) alert = null; else { const k = (T - alert.t) / 1000 | 0; if (k !== alert.k) { alert.k = k; if (D.sw === 2) for (let q = 0; q < 4; q++) beep(2950, .07, q * .12); else A.tone(95, .7, { type: 'sawtooth', g: .07 }); } } }
    if (held) t0 = T; const dt = T - t0; if (!flash && mode === 'read' && dt > 4000) next(true); else if ((mode === 'menu' || mode === 'time') && dt > 15000) go('stand');
    if (unread() && !alert && T - remind > 120000) { remind = T; if (D.sw === 2) beep(2950, .09); else A.tone(95, .3, { type: 'sawtooth', g: .07 }); }
  }
  return {
    get D() { return D; }, get toast() { return now() - toastT < 2600 ? toast : ''; }, get buf() { return buf; }, get alert() { return on() ? alert : null; }, get light() { return on() && now() - light < 5000; }, get text() { return on() ? text(0) : ''; }, tick, send, dial, lit: on, busy: () => !!alert || mail.length > 0,
    key(id) {
      if (/^[0-9*#c]$/.test(id)) return dial(id); if (id === 'sw') return slideTo((D.sw + 1) % 3); if (id === 'sw+') return slideTo(min(2, D.sw + 1)) || lamp(); if (id === 'sw-') return slideTo(max(0, D.sw - 1)); if (id === 'light') return lamp();
      if (id === 'bat') { D.bat = !D.bat; A.click(); say(D.bat ? '裝回 AA 電池' : '取出 AA 電池'); save(); return boot(); } if (id === 'v+' || id === 'v-') { A.vol.v = max(0, min(8, A.vol.v + (id === 'v+' ? 1 : -1))); return say(`網頁音量 ${A.vol.v}/8`); }
      if (id !== 'read' && id !== 'menu') return; A.click(); if (!on()) return say(D.bat ? '還沒開機，先推右側開關' : '沒有電池'); if (alert) { const full = alert.full; alert = null; if (full || id === 'menu') return; } if (flash) { const f = flash.then; flash = null; f && f(); if (mode === 'stand') return; if (f) return; } held = id === 'read'; id === 'read' ? read() : menuKey();
    },
    longKey() {}, release() { held = false; }, touch() {}, charge() {}, coverOpened() {}, coverClosed() {}, incoming() { const k = [...Object.keys(CODES), '555-1212', '555-0168-530']; send(k[Math.random() * k.length | 0]); },
    frame(g) {
      const T = now(); tick(T); g.fillStyle = this.light ? '#a8e65c' : '#a3ad93'; g.fillRect(0, 0, W, H); const s = on() ? text(T) : '', m = mode === 'read' && !flash && !alert ? D.msgs[i] : null, full = alert && alert.full;
      const draw = (c, dx) => { g.fillStyle = c; for (let k = 0; k < min(DIG, s.length); k++) digit(g, s[k], 34 + k * 25.5 + dx, 20 + dx); if (on() && (full || D.sw === 2)) speaker(g, 10 + dx, 43 + dx); if (full || m && m.lock) lock(g, 358 + dx, 25 + dx); if (full || m && scr < screens(m) - 2) { g.beginPath(); g.moveTo(350 + dx, 46 + dx); g.lineTo(367 + dx, 56 + dx); g.lineTo(350 + dx, 66 + dx); g.fill(); } };
      g.fillStyle = 'rgba(20,30,20,.045)'; for (let k = 0; k < DIG; k++) digit(g, '8', 34 + k * 25.5, 20); if (on()) { draw('rgba(20,30,20,.2)', 1.8); draw('#10170f', 0); }
    },
  };
}
// ---------- 段碼：a–g 七段，h、i 為中央直線（T、I、M、W 用） ----------
const SEG = { 0: 'abcdef', 1: 'bc', 2: 'abged', 3: 'abgcd', 4: 'fgbc', 5: 'afgcd', 6: 'afgedc', 7: 'abc', 8: 'abcdefg', 9: 'abcdfg', '-': 'g', A: 'abcefg', P: 'abefg', G: 'abcdfg', E: 'adefg', S: 'afgcd', T: 'ahi', I: 'hi', M: 'abcefh', R: 'aef', L: 'def', O: 'abcdef', V: 'bcdef', U: 'bcdef', W: 'bcdefi', F: 'aefg', N: 'abcef', D: 'bcdeg', C: 'adef', H: 'bcefg', Y: 'fgbcd' };
function digit(g, c, x, y) { // 20 x 46，微斜
  g.save(); g.transform(1, 0, -.07, 1, x + 2, y); if (c === ':') { g.fillRect(8, 11, 5, 6); g.fillRect(8, 29, 5, 6); } else for (const s of SEG[c] || '') { const h = { a: [3, 0], g: [3, 20.5], d: [3, 41] }[s], v = { f: [0, 2], b: [15, 2], e: [0, 24.5], c: [15, 24.5], h: [7.5, 6], i: [7.5, 24.5] }[s]; g.beginPath(); if (h) { const [a, b] = h; [[0, 2.5], [2.5, 0], [11.5, 0], [14, 2.5], [11.5, 5], [2.5, 5]].forEach(p => g.lineTo(a + p[0], b + p[1])); } else { const [a, b] = v, l = s === 'h' ? 15.5 : s === 'i' ? 16 : 19.5; [[2.5, 0], [5, 2.5], [5, l - 2.5], [2.5, l], [0, l - 2.5], [0, 2.5]].forEach(p => g.lineTo(a + p[0], b + p[1])); } g.fill(); } g.restore();
}
function speaker(g, x, y) { g.fillRect(x, y - 5, 5, 10); g.beginPath(); g.moveTo(x + 6, y - 5); g.lineTo(x + 15, y - 13); g.lineTo(x + 15, y + 13); g.lineTo(x + 6, y + 5); g.fill(); }
function lock(g, x, y) { g.fillRect(x - 7, y, 14, 11); g.strokeStyle = g.fillStyle; g.lineWidth = 2.6; g.beginPath(); g.arc(x, y - 1, 4.5, Math.PI, 0); g.stroke(); }
